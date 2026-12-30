import express from 'express';
import cors from 'cors';
import { connectDB } from './db.js';
import Job from './models/Job.js';
import Event from './models/Event.js';
import Target from './models/Target.js';

const app = express();
app.use(cors());
app.use(express.json());

function getJobStartCtc(job) {
  if (!job) return null;
  const start = Number(job.salary_start?.ctc);
  if (Number.isFinite(start) && start > 0) return start;
  return null;
}

function getJobLastCtc(job) {
  if (!job) return null;
  const end = Number(job.salary_end?.ctc);
  if (Number.isFinite(end) && end > 0) return end;
  return getJobStartCtc(job);
}

// Parses DD-MM-YYYY or YYYY-MM-DD into ms for sorting; null if unparseable.
function parseDateMs(str) {
  if (!str) return null;
  const s = String(str).trim();
  if (!s) return null;

  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));

  m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (m) return Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]));

  return null;
}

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
          amount: getJobStartCtc(job),
        },
        $setOnInsert: { link: null },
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
          amount: getJobLastCtc(job),
        },
        $setOnInsert: { link: null },
      },
      { upsert: true, new: true, runValidators: true }
    );
  } else {
    await Event.deleteMany({ job: jobId, type: 'exit' });
  }
}

// ---------- Target payload helpers ----------

function sanitizeCompany(c) {
  if (!c || !String(c.company || '').trim()) return null;

  const out = { company: String(c.company).trim() };
  if (c._id) out._id = c._id;

  if (c.role !== undefined) out.role = String(c.role || '').trim();

  if (
    c.expected_ctc_min !== undefined &&
    c.expected_ctc_min !== null &&
    c.expected_ctc_min !== ''
  ) {
    const n = Number(c.expected_ctc_min);
    if (Number.isFinite(n) && n > 0) out.expected_ctc_min = n;
  }

  if (
    c.expected_ctc_max !== undefined &&
    c.expected_ctc_max !== null &&
    c.expected_ctc_max !== ''
  ) {
    const n = Number(c.expected_ctc_max);
    if (Number.isFinite(n) && n > 0) out.expected_ctc_max = n;
  }

  if (c.company_url !== undefined) out.company_url = String(c.company_url || '').trim();
  if (c.job_url !== undefined) out.job_url = String(c.job_url || '').trim();
  if (c.location !== undefined) out.location = String(c.location || '').trim();
  if (c.work_mode && ['onsite', 'hybrid', 'remote'].includes(c.work_mode)) {
    out.work_mode = c.work_mode;
  }
  if (c.notes !== undefined) out.notes = String(c.notes || '').trim();

  return out;
}

function buildTargetPayload(body) {
  const out = {};

  if (body.title !== undefined) out.title = String(body.title).trim();

  if (body.ctc_min !== undefined) {
    const n = Number(body.ctc_min);
    if (!Number.isFinite(n) || n <= 0) {
      throw new Error('ctc_min must be a positive number');
    }
    out.ctc_min = n;
  }

  if (body.ctc_max !== undefined) {
    if (body.ctc_max === '' || body.ctc_max === null) {
      out.ctc_max = null;
    } else {
      const n = Number(body.ctc_max);
      if (!Number.isFinite(n) || n <= 0) {
        throw new Error('ctc_max must be a positive number');
      }
      out.ctc_max = n;
    }
  }

  if (body.target_date !== undefined) {
    out.target_date = String(body.target_date).trim();
  }

  if (body.status !== undefined) out.status = body.status;

  if (body.achieved_date !== undefined) {
    out.achieved_date = body.achieved_date
      ? String(body.achieved_date).trim()
      : null;
  }
  if (body.achieved_company !== undefined) {
    out.achieved_company = String(body.achieved_company || '').trim();
  }
  if (body.achieved_ctc !== undefined) {
    if (body.achieved_ctc === '' || body.achieved_ctc === null) {
      out.achieved_ctc = null;
    } else {
      const n = Number(body.achieved_ctc);
      if (!Number.isFinite(n) || n <= 0) {
        throw new Error('achieved_ctc must be a positive number');
      }
      out.achieved_ctc = n;
    }
  }

  if (body.currency !== undefined) {
    out.currency = String(body.currency || 'INR').trim() || 'INR';
  }
  if (body.notes !== undefined) out.notes = String(body.notes || '').trim();

  if (Array.isArray(body.companies)) {
    out.companies = body.companies.map(sanitizeCompany).filter(Boolean);
  }

  return out;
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

// ---------- EVENTS: LIST (optional ?jobId=, sorted date desc) ----------
app.get('/api/events', async (req, res) => {
  try {
    await connectDB();
    const filter = {};
    if (req.query.jobId) filter.job = req.query.jobId;

    const events = await Event.find(filter)
      .sort({ createdAt: -1 })
      .populate('job', 'company designation joined_date exit_date')
      .lean();

    const sorted = [...events].sort((a, b) => {
      const ta = parseDateMs(a.date);
      const tb = parseDateMs(b.date);
      if (ta == null && tb == null) return 0;
      if (ta == null) return 1;
      if (tb == null) return -1;
      return tb - ta;
    });

    res.json({ events: sorted });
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

    const rawAmount = req.body.amount;
    let amount;
    if (rawAmount === undefined || rawAmount === null || rawAmount === '') {
      amount = getJobLastCtc(job);
    } else {
      const n = Number(rawAmount);
      amount = Number.isFinite(n) ? n : getJobLastCtc(job);
    }

    const event = await Event.create({
      job: jobId,
      title: req.body.title,
      type: req.body.type || 'custom',
      date: req.body.date,
      description: req.body.description,
      amount,
      link: req.body.link ?? null,
      currency: req.body.currency || 'INR',
      documents: Array.isArray(req.body.documents) ? req.body.documents : [],
      tags: Array.isArray(req.body.tags) ? req.body.tags : [],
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
    const existing = await Event.findById(req.params.id).lean();
    if (!existing) return res.status(404).json({ error: 'Event not found' });

    const updates = {};
    for (const key of [
      'title',
      'date',
      'description',
      'type',
      'link',
      'currency',
      'documents',
      'tags',
    ]) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (req.body.amount !== undefined) {
      if (req.body.amount === '' || req.body.amount === null) {
        const job = await Job.findById(existing.job).lean();
        updates.amount = getJobLastCtc(job);
      } else {
        const n = Number(req.body.amount);
        updates.amount = Number.isFinite(n) ? n : null;
      }
    }

    const event = await Event.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
      .populate('job', 'company designation')
      .lean();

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
    const payload = buildTargetPayload(req.body);
    if (payload.ctc_min == null) {
      return res.status(400).json({ error: 'ctc_min is required' });
    }
    if (payload.ctc_max != null && payload.ctc_max < payload.ctc_min) {
      return res
        .status(400)
        .json({ error: 'ctc_max must be greater than or equal to ctc_min' });
    }
    const target = await Target.create(payload);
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
    const existing = await Target.findById(req.params.id).lean();
    if (!existing) return res.status(404).json({ error: 'Target not found' });

    const updates = buildTargetPayload(req.body);

    const mergedMin =
      updates.ctc_min !== undefined ? updates.ctc_min : existing.ctc_min;
    const mergedMax =
      updates.ctc_max !== undefined ? updates.ctc_max : existing.ctc_max;

    if (mergedMin == null) {
      return res.status(400).json({ error: 'ctc_min is required' });
    }
    if (mergedMax != null && mergedMax < mergedMin) {
      return res
        .status(400)
        .json({ error: 'ctc_max must be greater than or equal to ctc_min' });
    }

    const target = await Target.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).lean();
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
