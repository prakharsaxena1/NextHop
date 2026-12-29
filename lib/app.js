import express from 'express';
import cors from 'cors';
import { connectDB } from './db.js';
import Job from './models/Job.js';
import Event from './models/Event.js';
import Target from './models/Target.js';

const app = express();
app.use(cors());
app.use(express.json());

// Keep auto-generated "joined"/"exit" events in sync with a job.
async function syncJobEvents(job) {
  const jobId = job._id;
  const hasExit = job.exit_date && job.exit_date !== 'Currently Employed';

  if (job.joined_date) {
    await Event.findOneAndUpdate(
      { job: jobId, type: 'joined' },
      {
        $set: {
          title: `Joined ${job.company}`,
          date: job.joined_date,
          description: job.designation ? `Started as ${job.designation}` : '',
          auto: true,
          amount: null,
          link: null,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
  } else {
    await Event.deleteMany({ job: jobId, type: 'joined' });
  }

  if (hasExit) {
    await Event.findOneAndUpdate(
      { job: jobId, type: 'exit' },
      {
        $set: {
          title: `Exited ${job.company}`,
          date: job.exit_date,
          description: job.designation ? `Left role as ${job.designation}` : '',
          auto: true,
          amount: null,
          link: null,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
  } else {
    await Event.deleteMany({ job: jobId, type: 'exit' });
  }
}

// ---------- Health ----------
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// ---------- JOBS: LIST ----------
app.get('/api/jobs', async (req, res) => {
  try {
    await connectDB();
    const jobs = await Job.find().sort({ createdAt: -1 }).lean();
    res.json({ jobs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- JOBS: CREATE ----------
app.post('/api/jobs', async (req, res) => {
  try {
    await connectDB();
    const job = await Job.create(req.body);
    await syncJobEvents(job);
    res.status(201).json({ job });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- JOBS: READ ONE ----------
app.get('/api/jobs/:id', async (req, res) => {
  try {
    await connectDB();
    const job = await Job.findById(req.params.id).lean();
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- JOBS: UPDATE ----------
app.put('/api/jobs/:id', async (req, res) => {
  try {
    await connectDB();
    const job = await Job.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();
    if (!job) return res.status(404).json({ error: 'Job not found' });
    await syncJobEvents(job);
    res.json({ job });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- JOBS: DELETE (cascades to events) ----------
app.delete('/api/jobs/:id', async (req, res) => {
  try {
    await connectDB();
    const job = await Job.findById(req.params.id).lean();
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const eventsResult = await Event.deleteMany({ job: req.params.id });
    await Job.findByIdAndDelete(req.params.id);

    res.json({ ok: true, deletedEvents: eventsResult.deletedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- EVENTS: LIST (optional ?jobId=) ----------
app.get('/api/events', async (req, res) => {
  try {
    await connectDB();
    const filter = {};
    if (req.query.jobId) filter.job = req.query.jobId;

    const events = await Event.find(filter)
      .sort({ createdAt: -1 })
      .populate('job', 'company designation joined_date exit_date')
      .lean();

    res.json({ events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- EVENTS: CREATE (job required) ----------
app.post('/api/events', async (req, res) => {
  try {
    await connectDB();
    const { job: jobId } = req.body;
    if (!jobId) return res.status(400).json({ error: 'job is required' });

    const job = await Job.findById(jobId).lean();
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const event = await Event.create({
      job: jobId,
      title: req.body.title,
      type: req.body.type || 'custom',
      date: req.body.date,
      description: req.body.description,
      amount: req.body.amount ?? null,
      link: req.body.link ?? null,
      auto: false,
    });

    res.status(201).json({ event });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- EVENTS: READ ONE ----------
app.get('/api/events/:id', async (req, res) => {
  try {
    await connectDB();
    const event = await Event.findById(req.params.id)
      .populate('job', 'company designation')
      .lean();
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json({ event });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- EVENTS: UPDATE ----------
app.put('/api/events/:id', async (req, res) => {
  try {
    await connectDB();
    const updates = {};
    for (const key of ['title', 'date', 'description', 'type', 'amount', 'link']) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const event = await Event.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
      .populate('job', 'company designation')
      .lean();

    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json({ event });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- EVENTS: DELETE ----------
app.delete('/api/events/:id', async (req, res) => {
  try {
    await connectDB();
    const event = await Event.findByIdAndDelete(req.params.id).lean();
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- TARGETS: LIST ----------
app.get('/api/targets', async (req, res) => {
  try {
    await connectDB();
    const targets = await Target.find().sort({ createdAt: -1 }).lean();
    res.json({ targets });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- TARGETS: CREATE ----------
app.post('/api/targets', async (req, res) => {
  try {
    await connectDB();
    const target = await Target.create(req.body);
    res.status(201).json({ target });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- TARGETS: READ ONE ----------
app.get('/api/targets/:id', async (req, res) => {
  try {
    await connectDB();
    const target = await Target.findById(req.params.id).lean();
    if (!target) return res.status(404).json({ error: 'Target not found' });
    res.json({ target });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- TARGETS: UPDATE ----------
app.put('/api/targets/:id', async (req, res) => {
  try {
    await connectDB();
    const target = await Target.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();
    if (!target) return res.status(404).json({ error: 'Target not found' });
    res.json({ target });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- TARGETS: DELETE ----------
app.delete('/api/targets/:id', async (req, res) => {
  try {
    await connectDB();
    const target = await Target.findByIdAndDelete(req.params.id).lean();
    if (!target) return res.status(404).json({ error: 'Target not found' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- 404 fallback ----------
app.use((req, res) => {
  res.status(404).json({ error: 'Not found', path: req.originalUrl });
});

export default app;
