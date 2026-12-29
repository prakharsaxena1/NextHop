import express from 'express';
import cors from 'cors';
import { connectDB } from './db.js';
import Job from './models/Job.js';
import Event from './models/Event.js';

const app = express();
app.use(cors());
app.use(express.json());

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
    res.json({ job });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- JOBS: DELETE ----------
app.delete('/api/jobs/:id', async (req, res) => {
  try {
    await connectDB();
    const job = await Job.findByIdAndDelete(req.params.id).lean();
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- EVENTS: LIST ----------
app.get('/api/events', async (req, res) => {
  try {
    await connectDB();
    const events = await Event.find().sort({ createdAt: -1 }).lean();
    res.json({ events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- EVENTS: CREATE ----------
app.post('/api/events', async (req, res) => {
  try {
    await connectDB();
    const event = await Event.create(req.body);
    res.status(201).json({ event });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---------- EVENTS: READ ONE ----------
app.get('/api/events/:id', async (req, res) => {
  try {
    await connectDB();
    const event = await Event.findById(req.params.id).lean();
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
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).lean();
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

// ---------- 404 fallback ----------
app.use((req, res) => {
  res.status(404).json({ error: 'Not found', path: req.originalUrl });
});

export default app;
