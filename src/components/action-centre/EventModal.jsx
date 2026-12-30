import { fmtINR } from '../../utils/format.js';

export const eventTypeOptions = [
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

export default function EventModal({
  editing,
  form,
  onChange,
  onSubmit,
  onClose,
  saving,
  error,
  defaultAmount,
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{editing ? 'Edit Event' : 'Add Event'}</h3>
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
                />
              </label>

              <label className="field">
                <span>Type</span>
                <select value={form.type} onChange={onChange('type')}>
                  {eventTypeOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Date</span>
                <input
                  type="date"
                  value={form.date}
                  onChange={onChange('date')}
                />
              </label>

              <label className="field">
                <span>Amount (INR, optional)</span>
                <input
                  value={form.amount}
                  onChange={onChange('amount')}
                  placeholder="e.g. 50000"
                />
                {defaultAmount != null && (
                  <span className="field-hint">
                    Leave blank to default to job's last CTC:{' '}
                    {fmtINR(defaultAmount)}
                  </span>
                )}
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
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}