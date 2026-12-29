import { useEffect, useState } from 'react';
import {
  fetchJobs,
  createJob,
  updateJob,
  deleteJob,
} from '../api.js';

const emptyForm = {
  company: '',
  designation: '',
  work_mode: '',
  location: '',
  company_url: '',
  notes: '',
  reason_for_leaving: '',
  currency: 'INR',
  joined_date: '',
  exit_date: '',
  start_ctc: '',
  start_fixed: '',
  start_variable: '',
  end_ctc: '',
  end_fixed: '',
  end_variable: '',
};

function jobToForm(job) {
  return {
    company: job.company || '',
    designation: job.designation || '',
    work_mode: job.work_mode || '',
    location: job.location || '',
    company_url: job.company_url || '',
    notes: job.notes || '',
    reason_for_leaving: job.reason_for_leaving || '',
    currency: job.currency || 'INR',
    joined_date: job.joined_date || '',
    exit_date: job.exit_date || '',
    start_ctc: job.salary_start?.ctc ?? '',
    start_fixed: job.salary_start?.fixed ?? '',
    start_variable: job.salary_start?.variable ?? '',
    end_ctc: job.salary_end?.ctc ?? '',
    end_fixed: job.salary_end?.fixed ?? '',
    end_variable: job.salary_end?.variable ?? '',
  };
}

function toNum(v) {
  if (v === '' || v == null) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function formToPayload(f) {
  const payload = {
    company: f.company.trim(),
    designation: f.designation.trim(),
    location: f.location.trim(),
    company_url: f.company_url.trim(),
    notes: f.notes.trim(),
    reason_for_leaving: f.reason_for_leaving.trim(),
    currency: f.currency.trim() || 'INR',
    joined_date: f.joined_date.trim(),
    exit_date: f.exit_date.trim() || null,
    salary_start: {
      ctc: toNum(f.start_ctc),
      fixed: toNum(f.start_fixed),
      variable: toNum(f.start_variable),
    },
    salary_end: {
      ctc: toNum(f.end_ctc),
      fixed: toNum(f.end_fixed),
      variable: toNum(f.end_variable),
    },
  };
  if (f.work_mode) payload.work_mode = f.work_mode;
  return payload;
}

function fmt(v) {
  if (v === undefined || v === null || v === '') return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return String(v);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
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
      const data = await fetchJobs();
      setJobs(data.jobs || []);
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

  const openEdit = (job) => {
    setEditingId(job._id);
    setForm(jobToForm(job));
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
      const payload = formToPayload(form);
      if (editingId) await updateJob(editingId, payload);
      else await createJob(payload);
      closeForm();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this job and all its events?')) return;
    setError('');
    try {
      await deleteJob(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-scroll">
      <div className="page-header">
        <h2>Jobs</h2>
        <button type="button" className="btn primary" onClick={openCreate}>
          + Add Job
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {formOpen && (
        <form className="crud-form" onSubmit={onSubmit}>
          <div className="form-grid">
            <Field label="Company" value={form.company} onChange={onChange('company')} required />
            <Field label="Designation" value={form.designation} onChange={onChange('designation')} required />

            <label className="field">
              <span>Work mode</span>
              <select value={form.work_mode} onChange={onChange('work_mode')}>
                <option value="">—</option>
                <option value="onsite">Onsite</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
            </label>
            <Field label="Location" value={form.location} onChange={onChange('location')} />

            <Field
              label="Joined date (YYYY-MM-DD or DD-MM-YYYY)"
              value={form.joined_date}
              onChange={onChange('joined_date')}
            />
            <Field
              label="Exit date (YYYY-MM-DD or DD-MM-YYYY, blank = current)"
              value={form.exit_date}
              onChange={onChange('exit_date')}
            />

            <Field label="Start CTC" value={form.start_ctc} onChange={onChange('start_ctc')} />
            <Field label="Start Fixed" value={form.start_fixed} onChange={onChange('start_fixed')} />
            <Field label="Start Variable" value={form.start_variable} onChange={onChange('start_variable')} />
            <Field label="End CTC" value={form.end_ctc} onChange={onChange('end_ctc')} />
            <Field label="End Fixed" value={form.end_fixed} onChange={onChange('end_fixed')} />
            <Field label="End Variable" value={form.end_variable} onChange={onChange('end_variable')} />

            <Field label="Currency" value={form.currency} onChange={onChange('currency')} />
            <Field label="Company URL" value={form.company_url} onChange={onChange('company_url')} />
            <Field label="Reason for leaving" value={form.reason_for_leaving} onChange={onChange('reason_for_leaving')} />

            <label className="field field-wide">
              <span>Notes</span>
              <textarea value={form.notes} onChange={onChange('notes')} rows={2} />
            </label>
          </div>
          <div className="form-actions">
            <button type="button" className="btn" onClick={closeForm}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Update Job' : 'Create Job'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : (
        <div className="crud-list">
          {jobs.length === 0 && <p className="muted">No jobs yet.</p>}
          {jobs.map((job) => (
            <div className="crud-row" key={job._id}>
              <div className="crud-main">
                <h3>
                  {job.company}
                  <span className="pill">{job.designation}</span>
                  {job.work_mode && <span className="pill">{job.work_mode}</span>}
                  {job.location && <span className="pill">{job.location}</span>}
                </h3>
                <p className="crud-meta">
                  {job.joined_date || '—'} → {job.exit_date || 'Present'}
                </p>
                <p className="crud-meta">
                  Start CTC: {fmt(job.salary_start?.ctc)} · End CTC:{' '}
                  {fmt(job.salary_end?.ctc)}
                </p>
                {job.notes && <p className="crud-meta">{job.notes}</p>}
              </div>
              <div className="crud-actions">
                <button type="button" className="btn small" onClick={() => openEdit(job)}>
                  Edit
                </button>
                <button type="button" className="btn small danger" onClick={() => onDelete(job._id)}>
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

function Field({ label, value, onChange, required }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input value={value} onChange={onChange} required={required} />
    </label>
  );
}
