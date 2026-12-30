import { displayExitDate, fmtINR } from '../../utils/format.js';

export default function JobDetails({ job }) {
  const metaItems = [
    { label: 'Company', value: job.company },
    { label: 'Designation', value: job.designation },
    job.work_mode ? { label: 'Work mode', value: job.work_mode } : null,
    job.location ? { label: 'Location', value: job.location } : null,
    { label: 'Joined', value: job.joined_date || '—' },
    { label: 'Exit', value: displayExitDate(job.exit_date) },
    { label: 'Currency', value: job.currency || 'INR' },
    job.company_url
      ? {
          label: 'Website',
          value: (
            <a href={job.company_url} target="_blank" rel="noreferrer">
              {job.company_url}
            </a>
          ),
        }
      : null,
  ].filter(Boolean);

  const start = job.salary_start || {};
  const end = job.salary_end || {};

  return (
    <div className="details-compact">
      <div className="details-meta-grid">
        {metaItems.map((item) => (
          <div className="detail-inline" key={item.label}>
            <span className="detail-label">{item.label}</span>
            <span
              className="detail-value"
              title={typeof item.value === 'string' ? item.value : undefined}
            >
              {item.value || '—'}
            </span>
          </div>
        ))}
      </div>

      <div className="salary-compare">
        <div className="salary-block">
          <div className="salary-block-title">Start compensation</div>
          <div className="salary-main">{fmtINR(start.ctc)}</div>
          <div className="salary-sub">
            <span>Fixed: {fmtINR(start.fixed)}</span>
            <span>Variable: {fmtINR(start.variable)}</span>
          </div>
        </div>

        <div className="salary-block">
          <div className="salary-block-title">End compensation</div>
          <div className="salary-main">{fmtINR(end.ctc)}</div>
          <div className="salary-sub">
            <span>Fixed: {fmtINR(end.fixed)}</span>
            <span>Variable: {fmtINR(end.variable)}</span>
          </div>
        </div>
      </div>

      {(job.reason_for_leaving?.trim() || job.notes?.trim()) && (
        <div className="details-extra">
          {job.reason_for_leaving?.trim() && (
            <div className="details-extra-row">
              <span className="detail-label">Reason for leaving:</span>{' '}
              <span>{job.reason_for_leaving}</span>
            </div>
          )}
          {job.notes?.trim() && (
            <div className="details-extra-row">
              <span className="detail-label">Notes:</span>{' '}
              <span>{job.notes}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}