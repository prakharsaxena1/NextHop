import { useEffect, useState } from 'react';
import {
  fetchJobs,
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from '../api.js';

const emptyForm = {
  title: '',
  type: 'custom',
  date: '',
  description: '',
  amount: '',
  link: '',
};

function fmtINR(v) {
  if (v === undefined || v === null || v === '') return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

export default function EventsPage() {
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [events, setEvents] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingJobs(true);
    setError('');
    fetchJobs()
      .then((data) => {
        if (cancelled) return;
        const list = data.jobs || [];
        setJobs(list);
        if (list.length) setSelectedJobId(list[0]._id);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoadingJobs(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadEvents = async (jobId) => {
    if (!jobId) {
      setEvents([]);
      return;
    }
    setLoadingEvents(true);
    setError('');
    try {
      const data = await fetchEvents(jobId);
      setEvents(data.events || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    if (selectedJobId) loadEvents(selectedJobId);
    else setEvents([]);
  }, [selectedJobId]);

  const selectedJob = jobs.find((j) => j._id === selectedJobId);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (event) => {
    setEditingId(event._id);
    setForm({
      title: event.title || '',
      type: event.type || 'custom',
      date: event.date || '',
      description: event.description || '',
      amount: event.amount ?? '',
      link: event.link || '',
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const onChange = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!selectedJobId) return;

    const amount =
      form.amount === '' || form.amount == null ? null : Number(form.amount);
    if (amount !== null && !Number.isFinite(amount)) {
      setError('Amount must be a number.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        type: form.type || 'custom',
        date: form.date.trim(),
        description: form.description.trim(),
        amount,
        link: form.link.trim(),
      };
      if (editingId) await updateEvent(editingId, payload);
      else await createEvent({ ...payload, job: selectedJobId });
      closeForm();
      await loadEvents(selectedJobId);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this event?')) return;
    setError('');
    try {
      await deleteEvent(id);
      await loadEvents(selectedJobId);
    } catch (err) {
      setError(err.message);
    }
  };

  const typeOptions = [
    'custom',
    'appraisal',
    'promotion',
    'bonus',
    'project',
    'appreciation',
    'note',
    'joined',
    'exit',
  ];

  return (
    <div className="page-scroll">
      <div className="page-header">
        <h2>Events</h2>
        <button
          type="button"
          className="btn primary"
          onClick={openCreate}
          disabled={!selectedJobId}
        >
          + Add Event
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loadingJobs ? (
        <p className="muted">Loading jobs…</p>
      ) : jobs.length === 0 ? (
        <div className="wip-card">
          <h3>No jobs yet</h3>
          <p>Events belong to a job. Add a job first, then come back here.</p>
        </div>
      ) : (
        <>
          <div className="events-toolbar">
            <label className="field" style={{ minWidth: 260 }}>
              <span>Job</span>
              <select
                value={selectedJobId}
                onChange={(e) => {
                  setSelectedJobId(e.target.value);
                  closeForm();
                }}
              >
                {jobs.map((job) => (
                  <option key={job._id} value={job._id}>
                    {job.company} — {job.designation}
                  </option>
                ))}
              </select>
            </label>
            {selectedJob && (
              <p className="muted events-job-meta">
                {selectedJob.joined_date || '—'} → {selectedJob.exit_date || 'Present'}
              </p>
            )}
          </div>

          {formOpen && (
            <form className="crud-form" onSubmit={onSubmit}>
              <div className="form-grid">
                <label className="field">
                  <span>Title</span>
                  <input
                    value={form.title}
                    onChange={onChange('title')}
                    required
                  />
                </label>
                <label className="field">
                  <span>Type</span>
                  <select value={form.type} onChange={onChange('type')}>
                    {typeOptions.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Date (YYYY-MM-DD or DD-MM-YYYY)</span>
                  <input
                    value={form.date}
                    onChange={onChange('date')}
                    placeholder="YYYY-MM-DD"
                  />
                </label>
                <label className="field">
                  <span>Amount (INR, optional)</span>
                  <input
                    value={form.amount}
                    onChange={onChange('amount')}
                    placeholder="e.g. 50000"
                  />
                </label>
                <label className="field field-wide">
                  <span>Link (optional)</span>
                  <input
                    value={form.link}
                    onChange={onChange('link')}
                    placeholder="https://..."
                  />
                </label>
                <label className="field field-wide">
                  <span>Description</span>
                  <textarea
                    value={form.description}
                    onChange={onChange('description')}
                    rows={3}
                  />
                </label>
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={closeForm}>
                  Cancel
                </button>
                <button type="submit" className="btn primary" disabled={saving}>
                  {saving ? 'Saving…' : editingId ? 'Update Event' : 'Create Event'}
                </button>
              </div>
            </form>
          )}

          {loadingEvents ? (
            <p className="muted">Loading events…</p>
          ) : (
            <div className="crud-list">
              {events.length === 0 && (
                <p className="muted">No events for this job yet.</p>
              )}
              {events.map((event) => (
                <div className="crud-row" key={event._id}>
                  <div className="crud-main">
                    <h3>
                      {event.title}
                      {event.date && <span className="pill">{event.date}</span>}
                      {event.type && (
                        <span className={`pill type-${event.type}`}>
                          {event.type}
                        </span>
                      )}
                    </h3>
                    {event.description && (
                      <p className="crud-meta">{event.description}</p>
                    )}
                    {event.amount != null && (
                      <p className="crud-meta">Amount: {fmtINR(event.amount)}</p>
                    )}
                    {event.link && (
                      <p className="crud-meta">
                        <a href={event.link} target="_blank" rel="noreferrer">
                          Link
                        </a>
                      </p>
                    )}
                  </div>
                  <div className="crud-actions">
                    <button
                      type="button"
                      className="btn small"
                      onClick={() => openEdit(event)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn small danger"
                      onClick={() => onDelete(event._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
