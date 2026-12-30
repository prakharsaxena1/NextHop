import { useMemo, useState } from 'react';
import {
  useGetTargetsQuery,
  useCreateTargetMutation,
  useUpdateTargetMutation,
  useDeleteTargetMutation,
} from '../../store/api.js';
import {
  toDateInputValue,
  getErrorMessage,
} from '../../utils/format.js';
import TargetCard from './TargetCard.jsx';
import TargetModal from './TargetModal.jsx';
import '../../styles/targets.css';

const emptyCompanyRow = () => ({
  company: '',
  role: '',
  expected_ctc_min: '',
  expected_ctc_max: '',
  company_url: '',
  job_url: '',
  location: '',
  work_mode: '',
  notes: '',
});

const emptyForm = {
  title: '',
  ctc_min: '',
  ctc_max: '',
  target_date: '',
  status: 'pending',
  achieved_date: '',
  achieved_company: '',
  achieved_ctc: '',
  notes: '',
  companies: [],
};

function targetToForm(t) {
  return {
    title: t.title || '',
    ctc_min: t.ctc_min ?? '',
    ctc_max: t.ctc_max ?? '',
    target_date: toDateInputValue(t.target_date),
    status: t.status === 'completed' ? 'completed' : 'pending',
    achieved_date: toDateInputValue(t.achieved_date),
    achieved_company: t.achieved_company || '',
    achieved_ctc: t.achieved_ctc ?? '',
    notes: t.notes || '',
    companies: (t.companies || []).map((c) => ({
      _id: c._id,
      company: c.company || '',
      role: c.role || '',
      expected_ctc_min: c.expected_ctc_min ?? '',
      expected_ctc_max: c.expected_ctc_max ?? '',
      company_url: c.company_url || '',
      job_url: c.job_url || '',
      location: c.location || '',
      work_mode: c.work_mode || '',
      notes: c.notes || '',
    })),
  };
}

export default function TargetsPage() {
  const {
    data: targetsData,
    isLoading,
    isFetching,
    error: queryError,
  } = useGetTargetsQuery();

  const [createTarget, { isLoading: creating }] = useCreateTargetMutation();
  const [updateTarget, { isLoading: updating }] = useUpdateTargetMutation();
  const [deleteTarget] = useDeleteTargetMutation();

  const targets = targetsData?.targets || [];

  const [filter, setFilter] = useState('all');
  const [pageError, setPageError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');

  const saving = creating || updating;

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, companies: [] });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (target) => {
    setEditingId(target._id);
    setForm(targetToForm(target));
    setFormError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm({ ...emptyForm, companies: [] });
    setFormError('');
  };

  const onChange = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const addCompany = () =>
    setForm((f) => ({ ...f, companies: [...f.companies, emptyCompanyRow()] }));

  const removeCompany = (idx) =>
    setForm((f) => ({
      ...f,
      companies: f.companies.filter((_, i) => i !== idx),
    }));

  const updateCompany = (idx, field, value) =>
    setForm((f) => ({
      ...f,
      companies: f.companies.map((c, i) =>
        i === idx ? { ...c, [field]: value } : c
      ),
    }));

  const onSubmit = async (e) => {
    e.preventDefault();

    const minCtc = Number(form.ctc_min);
    if (!Number.isFinite(minCtc) || minCtc <= 0) {
      setFormError('Minimum acceptable CTC must be a positive number (in INR).');
      return;
    }

    let maxCtc = null;
    if (form.ctc_max !== '' && form.ctc_max != null) {
      maxCtc = Number(form.ctc_max);
      if (!Number.isFinite(maxCtc) || maxCtc <= 0) {
        setFormError('Maximum target CTC must be a positive number (in INR).');
        return;
      }
      if (maxCtc < minCtc) {
        setFormError(
          'Maximum target CTC cannot be less than the minimum acceptable CTC.'
        );
        return;
      }
    }

    if (!form.target_date.trim()) {
      setFormError('Target date is required.');
      return;
    }

    let achievedCtc = null;
    if (
      form.status === 'completed' &&
      form.achieved_ctc !== '' &&
      form.achieved_ctc != null
    ) {
      achievedCtc = Number(form.achieved_ctc);
      if (!Number.isFinite(achievedCtc) || achievedCtc <= 0) {
        setFormError('Achieved CTC must be a positive number (in INR).');
        return;
      }
    }

    const companies = [];
    for (const c of form.companies) {
      const name = c.company.trim();
      if (!name) continue;

      const cMin =
        c.expected_ctc_min === '' || c.expected_ctc_min == null
          ? null
          : Number(c.expected_ctc_min);
      const cMax =
        c.expected_ctc_max === '' || c.expected_ctc_max == null
          ? null
          : Number(c.expected_ctc_max);

      if (cMin != null && (!Number.isFinite(cMin) || cMin <= 0)) {
        setFormError(`Expected min for ${name} must be a positive number.`);
        return;
      }
      if (cMax != null && (!Number.isFinite(cMax) || cMax <= 0)) {
        setFormError(`Expected max for ${name} must be a positive number.`);
        return;
      }
      if (cMin != null && cMax != null && cMax < cMin) {
        setFormError(
          `Expected max for ${name} cannot be less than expected min.`
        );
        return;
      }

      const companyPayload = {
        company: name,
        role: c.role.trim(),
        company_url: c.company_url.trim(),
        job_url: c.job_url.trim(),
        location: c.location.trim(),
        notes: c.notes.trim(),
      };
      if (c._id) companyPayload._id = c._id;
      if (cMin != null) companyPayload.expected_ctc_min = cMin;
      if (cMax != null) companyPayload.expected_ctc_max = cMax;
      if (c.work_mode) companyPayload.work_mode = c.work_mode;

      companies.push(companyPayload);
    }

    setFormError('');
    try {
      const payload = {
        title: form.title.trim(),
        ctc_min: minCtc,
        ctc_max: maxCtc,
        target_date: form.target_date.trim(),
        status: form.status,
        achieved_date:
          form.status === 'completed'
            ? form.achieved_date.trim() || null
            : null,
        achieved_company:
          form.status === 'completed' ? form.achieved_company.trim() : '',
        achieved_ctc: form.status === 'completed' ? achievedCtc : null,
        notes: form.notes.trim(),
        companies,
      };

      if (editingId) {
        await updateTarget({ id: editingId, ...payload }).unwrap();
      } else {
        await createTarget(payload).unwrap();
      }
      closeForm();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to save target'));
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this target?')) return;
    setPageError('');
    try {
      await deleteTarget(id).unwrap();
    } catch (err) {
      setPageError(getErrorMessage(err, 'Failed to delete target'));
    }
  };

  const counts = useMemo(() => {
    const pending = targets.filter((t) => t.status !== 'completed').length;
    const completed = targets.filter((t) => t.status === 'completed').length;
    return { all: targets.length, pending, completed };
  }, [targets]);

  const sortedTargets = useMemo(() => {
    const list = [...targets];
    list.sort((a, b) => {
      const sa = a.status === 'completed' ? 1 : 0;
      const sb = b.status === 'completed' ? 1 : 0;
      if (sa !== sb) return sa - sb;

      if (sa === 0) {
        const da = toDateInputValue(a.target_date) || '9999-12-31';
        const db = toDateInputValue(b.target_date) || '9999-12-31';
        return da.localeCompare(db);
      }

      const da = toDateInputValue(a.achieved_date || a.target_date) || '';
      const db = toDateInputValue(b.achieved_date || b.target_date) || '';
      return db.localeCompare(da);
    });
    return list;
  }, [targets]);

  const filteredTargets = useMemo(() => {
    if (filter === 'pending') {
      return sortedTargets.filter((t) => t.status !== 'completed');
    }
    if (filter === 'completed') {
      return sortedTargets.filter((t) => t.status === 'completed');
    }
    return sortedTargets;
  }, [sortedTargets, filter]);

  const filterChips = [
    { key: 'all', label: 'All', count: counts.all },
    { key: 'pending', label: 'Pending', count: counts.pending },
    { key: 'completed', label: 'Completed', count: counts.completed },
  ];

  const error = pageError || getErrorMessage(queryError, '');

  return (
    <div className="page-scroll">
      <div className="page-header">
        <h2>Targets</h2>
        <button type="button" className="btn primary" onClick={openCreate}>
          + Add Target
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="filter-chips">
        {filterChips.map((c) => (
          <button
            key={c.key}
            type="button"
            className={`filter-chip ${filter === c.key ? 'active' : ''}`}
            onClick={() => setFilter(c.key)}
          >
            {c.label} ({c.count})
          </button>
        ))}
      </div>

      {isLoading && !targetsData ? (
        <p className="muted">Loading…</p>
      ) : (
        <div className="target-card-list">
          {filteredTargets.length === 0 && (
            <p className="muted">
              {filter === 'pending'
                ? 'No pending targets yet.'
                : filter === 'completed'
                  ? 'No completed targets yet.'
                  : 'No targets yet.'}
            </p>
          )}
          {filteredTargets.map((t) => (
            <TargetCard
              key={t._id}
              target={t}
              onEdit={openEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}

      {formOpen && (
        <TargetModal
          editing={Boolean(editingId)}
          form={form}
          onChange={onChange}
          onAddCompany={addCompany}
          onRemoveCompany={removeCompany}
          onUpdateCompany={updateCompany}
          onSubmit={onSubmit}
          onClose={closeForm}
          saving={saving}
          error={formError}
        />
      )}
    </div>
  );
}