function Field({
  label,
  value,
  onChange,
  required,
  placeholder,
  type = 'text',
  hint,
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
      />
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export default function JobModal({
  editing,
  form,
  onChange,
  onSubmit,
  onClose,
  saving,
  error,
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editing ? 'Edit Job' : 'Add Job'}</h3>
          <button type="button" className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="modal-body">
            {error && <div className="error-banner">{error}</div>}

            <div className="form-grid">
              <Field
                label="Company"
                value={form.company}
                onChange={onChange('company')}
                required
              />
              <Field
                label="Designation"
                value={form.designation}
                onChange={onChange('designation')}
                required
              />

              <label className="field">
                <span>Work mode</span>
                <select
                  value={form.work_mode}
                  onChange={onChange('work_mode')}
                >
                  <option value="">—</option>
                  <option value="onsite">Onsite</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                </select>
              </label>

              <Field
                label="Location"
                value={form.location}
                onChange={onChange('location')}
              />

              <Field
                label="Joined date"
                type="date"
                value={form.joined_date}
                onChange={onChange('joined_date')}
              />
              <Field
                label="Exit date"
                type="date"
                value={form.exit_date}
                onChange={onChange('exit_date')}
                hint="Leave blank if currently employed."
              />

              <Field
                label="Start CTC"
                value={form.start_ctc}
                onChange={onChange('start_ctc')}
              />
              <Field
                label="Start Fixed"
                value={form.start_fixed}
                onChange={onChange('start_fixed')}
              />
              <Field
                label="Start Variable"
                value={form.start_variable}
                onChange={onChange('start_variable')}
              />
              <Field
                label="End CTC"
                value={form.end_ctc}
                onChange={onChange('end_ctc')}
              />
              <Field
                label="End Fixed"
                value={form.end_fixed}
                onChange={onChange('end_fixed')}
              />
              <Field
                label="End Variable"
                value={form.end_variable}
                onChange={onChange('end_variable')}
              />

              <Field
                label="Currency"
                value={form.currency}
                onChange={onChange('currency')}
              />
              <Field
                label="Company URL"
                value={form.company_url}
                onChange={onChange('company_url')}
              />
              <Field
                label="Reason for leaving"
                value={form.reason_for_leaving}
                onChange={onChange('reason_for_leaving')}
              />

              <label className="field field-wide">
                <span>Notes</span>
                <textarea
                  value={form.notes}
                  onChange={onChange('notes')}
                  rows={2}
                />
              </label>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Update Job' : 'Create Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}