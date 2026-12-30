import { fmtRange } from '../../utils/format.js';

export default function CompanyChip({ company: c }) {
  const range = fmtRange(c.expected_ctc_min, c.expected_ctc_max);

  return (
    <div className="target-company-chip">
      <div className="target-company-chip-top">
        <strong>{c.company}</strong>
        <div className="target-company-links">
          {c.company_url && (
            <a href={c.company_url} target="_blank" rel="noreferrer">
              Site
            </a>
          )}
          {c.job_url && (
            <a href={c.job_url} target="_blank" rel="noreferrer">
              Job
            </a>
          )}
        </div>
      </div>

      {c.role && <span className="target-company-role">{c.role}</span>}

      <div className="target-company-meta">
        {range && <span>Expected {range}</span>}
        {c.location && <span>{c.location}</span>}
        {c.work_mode && <span className="pill">{c.work_mode}</span>}
      </div>

      {c.notes && <span className="target-company-notes">{c.notes}</span>}
    </div>
  );
}