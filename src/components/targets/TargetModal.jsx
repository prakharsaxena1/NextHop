export default function TargetModal({
  editing,
  form,
  onChange,
  onAddCompany,
  onRemoveCompany,
  onUpdateCompany,
  onSubmit,
  onClose,
  saving,
  error,
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editing ? 'Edit Target' : 'Add Target'}</h3>
          <button type="button" className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body">
            {error && <div className="error-banner">{error}</div>}

            <div className="form-grid">
              <label className="field">
                <span>Title</span>
                <input
                  value={form.title}
                  onChange={onChange('title')}
                  required
                  placeholder="Next hop: 30L+ roles"
                />
              </label>

              <label className="field">
                <span>Target date</span>
                <input
                  type="date"
                  value={form.target_date}
                  onChange={onChange('target_date')}
                  required
                />
              </label>

              <label className="field">
                <span>Minimum acceptable CTC (INR)</span>
                <input
                  value={form.ctc_min}
                  onChange={onChange('ctc_min')}
                  required
                  placeholder="e.g. 2500000"
                />
              </label>

              <label className="field">
                <span>Maximum target CTC (INR, optional)</span>
                <input
                  value={form.ctc_max}
                  onChange={onChange('ctc_max')}
                  placeholder="e.g. 3500000"
                />
              </label>

              <label className="field">
                <span>Status</span>
                <select value={form.status} onChange={onChange('status')}>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                </select>
              </label>

              {form.status === 'completed' && (
                <>
                  <label className="field">
                    <span>Achieved date</span>
                    <input
                      type="date"
                      value={form.achieved_date}
                      onChange={onChange('achieved_date')}
                    />
                  </label>
                  <label className="field">
                    <span>Achieved company</span>
                    <input
                      value={form.achieved_company}
                      onChange={onChange('achieved_company')}
                      placeholder="e.g. Anko GCC"
                    />
                  </label>
                  <label className="field">
                    <span>Achieved CTC (INR)</span>
                    <input
                      value={form.achieved_ctc}
                      onChange={onChange('achieved_ctc')}
                      placeholder="e.g. 2800000"
                    />
                  </label>
                </>
              )}

              <label className="field field-wide">
                <span>Notes</span>
                <textarea
                  value={form.notes}
                  onChange={onChange('notes')}
                  rows={2}
                />
              </label>

              <div className="field field-wide">
                <div className="companies-header">
                  <span>Companies considered ({form.companies.length})</span>
                  <button
                    type="button"
                    className="btn small"
                    onClick={onAddCompany}
                  >
                    + Add Company
                  </button>
                </div>

                {form.companies.length === 0 && (
                  <p className="muted" style={{ margin: '0.25rem 0' }}>
                    No companies added yet. This can stay empty.
                  </p>
                )}

                {form.companies.map((c, idx) => (
                  <div className="company-row" key={c._id || idx}>
                    <div className="company-row-grid">
                      <label className="field">
                        <span>Company</span>
                        <input
                          value={c.company}
                          onChange={(e) =>
                            onUpdateCompany(idx, 'company', e.target.value)
                          }
                          placeholder="e.g. Google"
                        />
                      </label>
                      <label className="field">
                        <span>Role</span>
                        <input
                          value={c.role}
                          onChange={(e) =>
                            onUpdateCompany(idx, 'role', e.target.value)
                          }
                          placeholder="e.g. Senior Software Engineer"
                        />
                      </label>
                      <label className="field">
                        <span>Expected min (INR)</span>
                        <input
                          value={c.expected_ctc_min}
                          onChange={(e) =>
                            onUpdateCompany(
                              idx,
                              'expected_ctc_min',
                              e.target.value
                            )
                          }
                          placeholder="e.g. 3500000"
                        />
                      </label>
                      <label className="field">
                        <span>Expected max (INR)</span>
                        <input
                          value={c.expected_ctc_max}
                          onChange={(e) =>
                            onUpdateCompany(
                              idx,
                              'expected_ctc_max',
                              e.target.value
                            )
                          }
                          placeholder="e.g. 4500000"
                        />
                      </label>
                      <label className="field">
                        <span>Location</span>
                        <input
                          value={c.location}
                          onChange={(e) =>
                            onUpdateCompany(idx, 'location', e.target.value)
                          }
                        />
                      </label>
                      <label className="field">
                        <span>Work mode</span>
                        <select
                          value={c.work_mode}
                          onChange={(e) =>
                            onUpdateCompany(idx, 'work_mode', e.target.value)
                          }
                        >
                          <option value="">—</option>
                          <option value="onsite">Onsite</option>
                          <option value="hybrid">Hybrid</option>
                          <option value="remote">Remote</option>
                        </select>
                      </label>
                      <label className="field">
                        <span>Company URL</span>
                        <input
                          value={c.company_url}
                          onChange={(e) =>
                            onUpdateCompany(idx, 'company_url', e.target.value)
                          }
                          placeholder="https://..."
                        />
                      </label>
                      <label className="field">
                        <span>Job URL</span>
                        <input
                          value={c.job_url}
                          onChange={(e) =>
                            onUpdateCompany(idx, 'job_url', e.target.value)
                          }
                          placeholder="https://..."
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Notes</span>
                        <input
                          value={c.notes}
                          onChange={(e) =>
                            onUpdateCompany(idx, 'notes', e.target.value)
                          }
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      className="btn small danger company-remove"
                      onClick={() => onRemoveCompany(idx)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Update Target' : 'Create Target'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}