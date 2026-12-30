import { targetRangeLabel } from '../../utils/chart.js';

export default function ChartLegend({ jobList, targetPoints }) {
  if (!jobList.length && !targetPoints.length) return null;

  return (
    <div className="chart-legend">
      {jobList.map((j) => (
        <div className="legend-chip" key={j.jobKey}>
          <span
            className="legend-dot"
            style={{
              background: j.color,
              boxShadow: `0 0 8px ${j.color}`,
            }}
          />
          <span className="legend-name">{j.company}</span>
          {j.latestCtc != null && (
            <span className="legend-val">₹{j.latestCtc.toFixed(1)}L</span>
          )}
          {j.isCurrent && <span className="legend-now">Present</span>}
        </div>
      ))}

      {targetPoints.map((t) => (
        <div
          className={`legend-chip legend-target ${
            t.status === 'completed' ? 'completed' : ''
          }`}
          key={`lt-${t.id}`}
        >
          <span
            className="legend-dash"
            style={{
              borderTopColor: t.color,
              borderTopStyle: t.status === 'completed' ? 'solid' : 'dashed',
            }}
          />
          <span className="legend-name">{t.title}</span>
          <span className="legend-val">{targetRangeLabel(t)}</span>
          {t.status === 'completed' && (
            <span className="legend-done">Done</span>
          )}
        </div>
      ))}
    </div>
  );
}