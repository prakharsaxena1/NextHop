import { useEffect, useState } from 'react';
import {
  fetchTargets,
  createTarget,
  updateTarget,
  deleteTarget,
} from '../api.js';

const emptyForm = {
  title: '',
  target_ctc: '',
  target_date: '',
  notes: '',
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

export default function TargetsPage() {
  const [targets, setTargets] = useState([]);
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
      const data = await fetchTargets();
      setTargets(data.targets || []);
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

  const openEdit = (target) => {
    setEditingId(target._id);
    setForm({
      title: target.title || '',
      target_ctc: target.target_ctc ?? '',
      target_date: target.target_date || '',
      notes: target.notes || '',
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
    const ctc = Number(form.target_ctc);
    if (!Number.isFinite(ctc) || ctc <= 0) {
      setError('Target CTC must be a positive number (in INR).');
      return;
    }
    if (!form.target_date.trim()) {
      setError('Target date is required (YYYY-MM-DD).');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        target_ctc: ctc,
        target_date: form.target_date.trim(),
        notes: form.notes.trim(),
      };
      if (editingId) await updateTarget(editingId, payload);
      else await createTarget(payload);
      closeForm();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this target?')) return;
    setError('');
    try {
      await deleteTarget(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-scroll">
      <div className="page-header">
        <h2>Targets</h2>
        <button type="button" className="btn primary" onClick={openCreate}>
          + Add Target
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
                placeholder="Reach 30L CTC"
              />
            </label>
            <label className="field">
              <span>Target CTC (INR)</span>
              <input
                value={form.target_ctc}
                onChange={onChange('target_ctc')}
                required
                placeholder="3000000"
              />
            </label>
            <label className="field">
              <span>Target date (YYYY-MM-DD)</span>
              <input
                value={form.target_date}
                onChange={onChange('target_date')}
                required
                placeholder="2028-12-31"
              />
            </label>
            <label className="field field-wide">
              <span>Notes</span>
              <textarea
                value={form.notes}
                onChange={onChange('notes')}
                rows={2}
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="button" className="btn" onClick={closeForm}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Update Target' : 'Create Target'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : (
        <div className="crud-list">
          {targets.length === 0 && <p className="muted">No targets yet.</p>}
          {targets.map((t) => (
            <div className="crud-row" key={t._id}>
              <div className="crud-main">
                <h3>
                  {t.title}
                  {t.target_date && <span className="pill">{t.target_date}</span>}
                </h3>
                <p className="crud-meta">
                  Target CTC: ₹{(Number(t.target_ctc) / 100000).toFixed(2)}L (
                  {fmtINR(t.target_ctc)})
                </p>
                {t.notes && <p className="crud-meta">{t.notes}</p>}
              </div>
              <div className="crud-actions">
                <button
                  type="button"
                  className="btn small"
                  onClick={() => openEdit(t)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn small danger"
                  onClick={() => onDelete(t._id)}
                >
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
