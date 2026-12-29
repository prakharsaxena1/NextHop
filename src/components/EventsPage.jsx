import { useEffect, useState } from 'react';
import {
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from '../api.js';

const emptyForm = {
  title: '',
  date: '',
  description: '',
};

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchEvents();
      setEvents(data.events || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (event) => {
    setEditingId(event._id);
    setForm({
      title: event.title || '',
      date: event.date || '',
      description: event.description || '',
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
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        date: form.date.trim(),
        description: form.description.trim(),
      };
      if (editingId) await updateEvent(editingId, payload);
      else await createEvent(payload);
      closeForm();
      await load();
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
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-scroll">
      <div className="page-header">
        <h2>Events</h2>
        <button type="button" className="btn primary" onClick={openCreate}>
          + Add Event
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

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
              <span>Date</span>
              <input
                value={form.date}
                onChange={onChange('date')}
                placeholder="DD-MM-YYYY"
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

      {loading ? (
        <p className="muted">Loading…</p>
      ) : (
        <div className="crud-list">
          {events.length === 0 && <p className="muted">No events yet.</p>}
          {events.map((event) => (
            <div className="crud-row" key={event._id}>
              <div className="crud-main">
                <h3>
                  {event.title}
                  {event.date && <span className="pill">{event.date}</span>}
                </h3>
                {event.description && (
                  <p className="crud-meta">{event.description}</p>
                )}
              </div>
              <div className="crud-actions">
                <button type="button" className="btn small" onClick={() => openEdit(event)}>
                  Edit
                </button>
                <button type="button" className="btn small danger" onClick={() => onDelete(event._id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
