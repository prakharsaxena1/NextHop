import {
  eventKindLabel,
  formatINRFromLakhs,
  targetHasRange,
  targetRangeLabel,
} from '../../utils/chart.js';

export function CustomTooltip({ active, payload, hidden }) {
  if (hidden || !active || !payload?.length) return null;
  const p = payload[0].payload;
  if (p._break || p.ctc == null) return null;
  const color = p.color || '#38bdf8';

  return (
    <div className="tooltip" style={{ borderLeft: `3px solid ${color}` }}>
      <div className="tooltip-title">{p.title || p.company}</div>
      <div className="tooltip-sub">
        {p.company}
        {p.designation ? ` · ${p.designation}` : ''}
      </div>
      <div className="tooltip-row">
        {eventKindLabel(p.kind)}: {p.date}
      </div>
      <div className="tooltip-row tooltip-ctc" style={{ color }}>
        ₹{p.ctc.toFixed(2)}L
      </div>
    </div>
  );
}

export function TargetTooltip({ target }) {
  if (!target) return null;

  return (
    <div
      className={`tooltip target-tooltip ${target.y < 90 ? 'below' : ''}`}
      style={{
        left: target.x,
        top: target.y,
        borderColor: target.color,
      }}
    >
      <div
        className="tooltip-title target-title"
        style={{ color: target.color }}
      >
        {target.status === 'completed' ? '✅ ' : '🎯 '}
        {target.title}
      </div>

      <div className="tooltip-sub">
        {target.status === 'completed' ? 'Completed target' : 'Target goal'}
      </div>

      <div className="tooltip-row">
        Target range: {targetRangeLabel(target)} (
        {targetHasRange(target)
          ? `${formatINRFromLakhs(target.minL)} – ${formatINRFromLakhs(
              target.maxL
            )}`
          : formatINRFromLakhs(target.minL)}
        )
      </div>

      <div className="tooltip-row">
        Minimum acceptable: ₹{target.minL.toFixed(2)}L (
        {formatINRFromLakhs(target.minL)})
      </div>

      <div className="tooltip-row">Target date: {target.date}</div>

      {target.status === 'completed' &&
        (target.achievedCompany ||
          target.achievedCtcL != null ||
          target.achievedDate) && (
          <div className="tooltip-row tooltip-achieved">
            Achieved:{' '}
            {target.achievedCompany ? `${target.achievedCompany} · ` : ''}
            {target.achievedCtcL != null
              ? `₹${target.achievedCtcL.toFixed(2)}L (${formatINRFromLakhs(
                  target.achievedCtcL
                )})`
              : ''}
            {target.achievedDate ? ` · ${target.achievedDate}` : ''}
          </div>
        )}

      {target.companies?.length > 0 && (
        <div className="tooltip-row tooltip-companies">
          <div className="tooltip-companies-title">
            Companies ({target.companies.length})
          </div>
          {target.companies.map((c, i) => (
            <div className="tooltip-company-row" key={i}>
              {c.company}
              {c.role ? ` — ${c.role}` : ''}
              {(c.expectedMinL != null || c.expectedMaxL != null) && (
                <span>
                  {' '}
                  · ₹
                  {c.expectedMinL != null ? c.expectedMinL.toFixed(1) : '?'}
                  {c.expectedMaxL != null &&
                  (c.expectedMinL == null ||
                    Math.abs(c.expectedMaxL - c.expectedMinL) > 0.001)
                    ? `–₹${c.expectedMaxL.toFixed(1)}`
                    : ''}
                  L
                </span>
              )}
              {c.location ? ` · ${c.location}` : ''}
            </div>
          ))}
        </div>
      )}

      {target.notes && (
        <div className="tooltip-row tooltip-notes">{target.notes}</div>
      )}
    </div>
  );
}