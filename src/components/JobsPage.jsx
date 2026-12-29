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

function formToPayload(f) {
  return {
    company: f.company.trim(),
    designation: f.designation.trim(),
    joined_date: f.joined_date.trim(),
    exit_date: f.exit_date.trim(),
    salary_start: {
      ctc: String(f.start_ctc),
      fixed: String(f.start_fixed),
      variable: String(f.start_variable),
    },
    salary_end: {
      ctc: String(f.end_ctc),
      fixed: String(f.end_fixed),
      variable: String(f.end_variable),
    },
  };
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
    if (!window.confirm('Delete this job?')) return;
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
            <Field label="Joined date (DD-MM-YYYY)" value={form.joined_date} onChange={onChange('joined_date')} />
            <Field label="Exit date (DD-MM-YYYY)" value={form.exit_date} onChange={onChange('exit_date')} />
            <Field label="Start CTC" value={form.start_ctc} onChange={onChange('start_ctc')} />
            <Field label="Start Fixed" value={form.start_fixed} onChange={onChange('start_fixed')} />
            <Field label="Start Variable" value={form.start_variable} onChange={onChange('start_variable')} />
            <Field label="End CTC" value={form.end_ctc} onChange={onChange('end_ctc')} />
            <Field label="End Fixed" value={form.end_fixed} onChange={onChange('end_fixed')} />
            <Field label="End Variable" value={form.end_variable} onChange={onChange('end_variable')} />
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
                </h3>
                <p className="crud-meta">
                  {job.joined_date || '—'} → {job.exit_date || 'Present'}
                </p>
                <p className="crud-meta">
                  Start CTC: {fmt(job.salary_start?.ctc)} · End CTC:{' '}
                  {fmt(job.salary_end?.ctc)}
                </p>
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
