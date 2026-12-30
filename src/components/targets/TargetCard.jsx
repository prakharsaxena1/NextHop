import { fmtINR, fmtL } from '../../utils/format.js';
import CompanyChip from './CompanyChip.jsx';

export default function TargetCard({ target, onEdit, onDelete }) {
  const status = target.status === 'completed' ? 'completed' : 'pending';
  const min = target.ctc_min;
  const max = target.ctc_max ?? target.ctc_min;
  const hasRange = min != null && max != null && Number(min) !== Number(max);
  const companies = target.companies || [];

  const achievedParts = [];
  if (target.achieved_company) achievedParts.push(target.achieved_company);
  if (target.achieved_ctc != null) {
    achievedParts.push(
      `${fmtL(target.achieved_ctc)} (${fmtINR(target.achieved_ctc)})`
    );
  }
  if (target.achieved_date) achievedParts.push(target.achieved_date);
  const hasAchieved = achievedParts.length > 0;

  return (
    <div className={`target-card ${status}`}>
      <div className="target-card-header">
        <div className="target-card-title-row">
          <h3>{target.title}</h3>
          <span className={`pill status-${status}`}>{status}</span>
          {target.target_date && (
            <span className="pill">{target.target_date}</span>
          )}
        </div>
        <div className="crud-actions">
          <button
            type="button"
            className="btn small"
            onClick={() => onEdit(target)}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn small danger"
            onClick={() => onDelete(target._id)}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="target-card-metrics">
        <div className="target-metric">
          <span className="detail-label">
            {hasRange ? 'Target range' : 'Target CTC'}
          </span>
          <span className="target-range-main">
            {hasRange ? `${fmtL(min)} – ${fmtL(max)}` : fmtL(min)}
          </span>
          <span className="target-range-inr">
            {hasRange ? `${fmtINR(min)} – ${fmtINR(max)}` : fmtINR(min)}
          </span>
        </div>

        <div className="target-metric">
          <span className="detail-label">Minimum acceptable</span>
          <span className="target-range-main">{fmtL(min)}</span>
          <span className="target-range-inr">{fmtINR(min)}</span>
        </div>
      </div>

      {status === 'completed' && hasAchieved && (
        <div className="target-achieved-box">
          <span className="target-achieved-label">Achieved</span>
          <span>{achievedParts.join(' · ')}</span>
        </div>
      )}

      {companies.length > 0 && (
        <div className="target-card-companies">
          <span className="detail-label">Companies ({companies.length})</span>
          <div className="target-company-grid">
            {companies.map((c, i) => (
              <CompanyChip key={c._id || i} company={c} />
            ))}
          </div>
        </div>
      )}

      {target.notes && <p className="target-card-notes">{target.notes}</p>}
    </div>
  );
}