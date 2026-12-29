import { useRef, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceDot,
} from 'recharts';

const JOB_COLORS = [
  '#38bdf8', // sky
  '#34d399', // emerald
  '#a78bfa', // violet
  '#fb7185', // rose
  '#f97316', // orange
  '#22d3ee', // cyan
];

function parseYear(dateStr) {
  if (!dateStr) return null;
  const s = String(dateStr).trim();
  if (!s) return null;

  let y, m, d;
  let match = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) {
    y = Number(match[1]);
    m = Number(match[2]);
    d = Number(match[3]);
  } else {
    match = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (!match) return null;
    d = Number(match[1]);
    m = Number(match[2]);
    y = Number(match[3]);
  }

  if (!y || !m || !d) return null;
  return y + (m - 1) / 12 + (d - 1) / 365;
}

function toLakhs(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return n / 100000;
}

function formatINRFromLakhs(lakhs) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(lakhs * 100000);
}

function isValidExit(exitDate) {
  if (!exitDate) return false;
  const s = String(exitDate).trim().toLowerCase();
  if (!s || s.includes('current') || s.includes('present')) return false;
  return parseYear(s) != null;
}

function buildChartData(jobs) {
  const sortedJobs = [...jobs].sort((a, b) => {
    const ay = parseYear(a.joined_date) ?? Infinity;
    const by = parseYear(b.joined_date) ?? Infinity;
    return ay - by;
  });

  const jobMeta = new Map();
  const raw = [];

  sortedJobs.forEach((job, idx) => {
    const color = JOB_COLORS[idx % JOB_COLORS.length];
    const jobKey = job._id || `${job.company}-${job.joined_date}-${idx}`;
    const hasExit = isValidExit(job.exit_date);

    const startYear = parseYear(job.joined_date);
    const startCtc = toLakhs(job.salary_start?.ctc);
    const endYear = hasExit ? parseYear(job.exit_date) : null;
    const endCtc = toLakhs(job.salary_end?.ctc);

    const entry = {
      jobKey,
      company: job.company,
      designation: job.designation,
      color,
      startYear: startYear != null && startCtc != null ? startYear : null,
      startCtc,
      endYear: endYear != null && endCtc != null ? endYear : null,
      endCtc,
      isCurrent: !hasExit,
      latestCtc:
        endCtc != null && hasExit
          ? endCtc
          : startCtc != null
            ? startCtc
            : null,
      exitLabel: hasExit ? job.exit_date : 'Present',
    };
    jobMeta.set(jobKey, entry);

    if (startYear != null && startCtc != null) {
      raw.push({
        year: startYear,
        ctc: startCtc,
        jobKey,
        company: job.company,
        designation: job.designation,
        color,
        kind: 'joined',
        date: job.joined_date,
        isCurrent: !hasExit,
      });
    }

    if (endYear != null && endCtc != null) {
      raw.push({
        year: endYear,
        ctc: endCtc,
        jobKey,
        company: job.company,
        designation: job.designation,
        color,
        kind: 'exit',
        date: job.exit_date,
        isCurrent: false,
      });
    }
  });

  raw.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.kind !== b.kind) return a.kind === 'exit' ? -1 : 1;
    return 0;
  });

  const out = [];
  for (let i = 0; i < raw.length; i++) {
    if (i > 0 && raw[i].jobKey !== raw[i - 1].jobKey) {
      out.push({ year: raw[i].year, ctc: null, _break: true });
    }
    out.push(raw[i]);
  }

  const validPoints = out.filter((d) => d.ctc != null && !d._break);
  const spanMin = validPoints.length
    ? Math.min(...validPoints.map((d) => d.year))
    : 0;
  const spanMax = validPoints.length
    ? Math.max(...validPoints.map((d) => d.year))
    : 1;

  return {
    data: out,
    jobList: Array.from(jobMeta.values()),
    validPoints,
    spanMin,
    spanMax,
  };
}

function getTargetPoints(targets) {
  return (targets || [])
    .map((t, i) => {
      const year = parseYear(t.target_date);
      const ctcL = toLakhs(t.target_ctc);
      if (year == null || ctcL == null || ctcL <= 0) return null;
      return {
        id: t._id || `t-${i}`,
        title: t.title || 'Target',
        year,
        ctcL,
        date: t.target_date,
        notes: t.notes || '',
      };
    })
    .filter(Boolean);
}

function getNiceYScale(maxValue) {
  const target = Math.max(10, maxValue * 1.15);
  let step = 5;
  if (target <= 12) step = 2;
  else if (target <= 30) step = 5;
  else if (target <= 60) step = 10;
  else step = 20;

  const max = Math.ceil(target / step) * step;
  const ticks = [];
  for (let v = 0; v <= max; v += step) ticks.push(v);
  return { max, ticks };
}

function buildGradientStops(jobList, spanMin, spanMax) {
  const span = spanMax - spanMin;
  const stops = [];

  jobList.forEach((j) => {
    if (j.startYear == null || j.endYear == null) return;
    if (j.endYear <= j.startYear) return;

    const o1 =
      span > 0 ? Math.max(0, Math.min(1, (j.startYear - spanMin) / span)) : 0;
    const o2 =
      span > 0 ? Math.max(0, Math.min(1, (j.endYear - spanMin) / span)) : 1;

    stops.push({ offset: o1, color: j.color });
    stops.push({ offset: o2, color: j.color });
  });

  if (stops.length === 0 && jobList.length > 0) {
    return [
      { offset: 0, color: jobList[0].color },
      { offset: 1, color: jobList[0].color },
    ];
  }

  stops.sort((a, b) => a.offset - b.offset);

  if (stops.length && stops[0].offset > 0) {
    stops.unshift({ offset: 0, color: stops[0].color });
  }
  if (stops.length && stops[stops.length - 1].offset < 1) {
    stops.push({ offset: 1, color: stops[stops.length - 1].color });
  }

  return stops;
}

function JobDot({ cx, cy, payload }) {
  if (
    payload?.ctc == null ||
    payload?._break ||
    !Number.isFinite(cx) ||
    !Number.isFinite(cy)
  ) {
    return null;
  }

  const color = payload.color || '#38bdf8';

  if (payload.isCurrent) {
    return (
      <g>
        <circle
          className="pulse-ring"
          cx={cx}
          cy={cy}
          r={9}
          fill={color}
        />
        <circle cx={cx} cy={cy} r={8} fill={color} opacity={0.22} />
        <circle
          cx={cx}
          cy={cy}
          r={5}
          fill={color}
          stroke="#ffffff"
          strokeWidth={2}
        />
      </g>
    );
  }

  if (payload.kind === 'exit') {
    return (
      <g>
        <circle cx={cx} cy={cy} r={8} fill={color} opacity={0.18} />
        <circle
          cx={cx}
          cy={cy}
          r={4.5}
          fill="#12151b"
          stroke={color}
          strokeWidth={2.2}
        />
      </g>
    );
  }

  return (
    <g>
      <circle cx={cx} cy={cy} r={8} fill={color} opacity={0.18} />
      <circle
        cx={cx}
        cy={cy}
        r={4.5}
        fill={color}
        stroke="#12151b"
        strokeWidth={2}
      />
    </g>
  );
}

function ActiveJobDot({ cx, cy, payload }) {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || payload?.ctc == null) {
    return null;
  }
  const color = payload.color || '#38bdf8';
  return (
    <g>
      <circle cx={cx} cy={cy} r={12} fill={color} opacity={0.22} />
      <circle
        cx={cx}
        cy={cy}
        r={6}
        fill={color}
        stroke="#ffffff"
        strokeWidth={2}
      />
    </g>
  );
}

export default function Dashboard({
  jobs = [],
  targets = [],
  loading = false,
  error = '',
  onRefresh,
}) {
  const chartAreaRef = useRef(null);
  const [hoveredTarget, setHoveredTarget] = useState(null);

  const { data, jobList, validPoints, spanMin, spanMax } = buildChartData(jobs);
  const targetPoints = getTargetPoints(targets);

  const pointYears = validPoints.map((d) => d.year);
  const targetYears = targetPoints.map((t) => t.year);
  const allYears = [...pointYears, ...targetYears];

  const minYear = allYears.length
    ? Math.floor(Math.min(...allYears))
    : new Date().getFullYear();
  const maxYear = allYears.length
    ? Math.ceil(Math.max(...allYears))
    : new Date().getFullYear() + 1;

  const yearTicks = [];
  for (let y = minYear; y <= maxYear; y++) yearTicks.push(y);

  const domainMin = minYear - 0.25;
  const domainMax = maxYear + 0.25;

  const actualCtcs = validPoints.map((d) => d.ctc);
  const targetCtcs = targetPoints.map((t) => t.ctcL);
  const maxY = Math.max(10, ...actualCtcs, ...targetCtcs);
  const { max: yDomainMax, ticks: yTicks } = getNiceYScale(maxY);

  const jobMinYear = pointYears.length
    ? Math.floor(Math.min(...pointYears))
    : minYear;

  const gradientStops = buildGradientStops(jobList, spanMin, spanMax);

  const hasJobs = jobs.length > 0;
  const hasTargets = targetPoints.length > 0;

  const chartData = data.length ? data : [{ year: minYear, ctc: null }];

  const handleTargetMouse = (target, e) => {
    const el = chartAreaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    const native = e?.nativeEvent || e;
    let clientX = native?.clientX ?? e?.clientX;
    let clientY = native?.clientY ?? e?.clientY;

    if (
      (clientX == null || clientY == null) &&
      e?.currentTarget?.getBoundingClientRect
    ) {
      const targetRect = e.currentTarget.getBoundingClientRect();
      clientX = targetRect.left + targetRect.width / 2;
      clientY = targetRect.top + targetRect.height / 2;
    }

    if (clientX == null || clientY == null) {
      const xRatio = (target.year - domainMin) / (domainMax - domainMin);
      const yRatio = 1 - target.ctcL / yDomainMax;
      clientX = rect.left + xRatio * rect.width;
      clientY = rect.top + yRatio * rect.height;
    }

    const rawX = clientX - rect.left;
    const rawY = clientY - rect.top;

    const padX = Math.min(140, rect.width / 2);
    const x = Number.isFinite(rawX)
      ? Math.max(padX, Math.min(rect.width - padX, rawX))
      : rect.width - padX;
    const y = Number.isFinite(rawY)
      ? Math.max(80, Math.min(rect.height - 40, rawY))
      : 80;

    setHoveredTarget({ ...target, x, y });
  };

  const clearTargetHover = () => setHoveredTarget(null);

  return (
    <div className="chart-wrap">
      <div className="chart-header">
        <div>
          <h2 className="chart-title">CTC Progression</h2>
          <p className="chart-subtitle">
            Compensation across roles and personal targets
          </p>
        </div>
        {onRefresh && (
          <button
            type="button"
            className="btn small"
            onClick={onRefresh}
            disabled={loading}
          >
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        )}
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading && !hasJobs && !hasTargets ? (
        <div className="chart-state muted">Loading jobs…</div>
      ) : !loading && !hasJobs && !hasTargets ? (
        <div className="chart-state">
          <div className="wip-card">
            <h3>No jobs or targets yet</h3>
            <p>Add a job or target to see your CTC progression.</p>
          </div>
        </div>
      ) : (
        <>
          {(jobList.length > 0 || hasTargets) && (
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
                    <span className="legend-val">
                      ₹{j.latestCtc.toFixed(1)}L
                    </span>
                  )}
                  {j.isCurrent && <span className="legend-now">Present</span>}
                </div>
              ))}

              {targetPoints.map((t) => (
                <div className="legend-chip legend-target" key={`lt-${t.id}`}>
                  <span className="legend-dash" />
                  <span className="legend-name">{t.title}</span>
                  <span className="legend-val">₹{t.ctcL.toFixed(1)}L</span>
                </div>
              ))}
            </div>
          )}

          <div className="chart-area" ref={chartAreaRef}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 34, right: 44, left: 10, bottom: 30 }}
              >
                <defs>
                  <linearGradient
                    id="jobStrokeGradient"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="0"
                  >
                    {gradientStops.map((s, idx) => (
                      <stop
                        key={`sg-${idx}`}
                        offset={s.offset}
                        stopColor={s.color}
                        stopOpacity={1}
                      />
                    ))}
                  </linearGradient>

                  <linearGradient
                    id="jobAreaGradient"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="0"
                  >
                    {gradientStops.map((s, idx) => (
                      <stop
                        key={`ag-${idx}`}
                        offset={s.offset}
                        stopColor={s.color}
                        stopOpacity={0.22}
                      />
                    ))}
                  </linearGradient>

                  <filter
                    id="lineGlow"
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                  >
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <CartesianGrid
                  vertical={false}
                  stroke="#232834"
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="year"
                  type="number"
                  domain={[domainMin, domainMax]}
                  ticks={yearTicks}
                  interval={0}
                  allowDecimals={false}
                  stroke="#2a2f3a"
                  tickLine={false}
                  tickMargin={10}
                  tick={{ fill: '#8a93a6', fontSize: 12 }}
                  label={{
                    value: 'Year',
                    position: 'insideBottom',
                    offset: -8,
                    fill: '#8a93a6',
                    fontSize: 12,
                  }}
                />

                <YAxis
                  stroke="none"
                  tickLine={false}
                  tickMargin={8}
                  tick={{ fill: '#8a93a6', fontSize: 12 }}
                  tickFormatter={(v) => `${v}L`}
                  domain={[0, yDomainMax]}
                  ticks={yTicks}
                  width={52}
                  label={{
                    value: 'CTC (Lakhs)',
                    angle: -90,
                    position: 'insideLeft',
                    fill: '#8a93a6',
                    fontSize: 12,
                  }}
                />

                <Tooltip
                  content={<CustomTooltip hidden={Boolean(hoveredTarget)} />}
                  cursor={{ stroke: '#4f8cff', strokeOpacity: 0.25 }}
                />

                {targetPoints.map((t) => {
                  const lineStart = Math.min(jobMinYear, t.year);
                  const lineEnd = t.year;
                  const isHovered = hoveredTarget?.id === t.id;

                  return lineEnd > lineStart ? (
                    <ReferenceLine
                      key={`target-line-hit-${t.id}`}
                      segment={[
                        { x: lineStart, y: t.ctcL },
                        { x: lineEnd, y: t.ctcL },
                      ]}
                      stroke="transparent"
                      strokeWidth={16}
                      ifOverflow="extendDomain"
                      style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
                      onMouseEnter={(e) => handleTargetMouse(t, e)}
                      onMouseMove={(e) => handleTargetMouse(t, e)}
                      onMouseLeave={clearTargetHover}
                    />
                  ) : null;
                })}

                <Area
                  type="monotone"
                  dataKey="ctc"
                  stroke="url(#jobStrokeGradient)"
                  strokeWidth={2.8}
                  fill="url(#jobAreaGradient)"
                  fillOpacity={1}
                  connectNulls={false}
                  filter="url(#lineGlow)"
                  dot={<JobDot />}
                  activeDot={<ActiveJobDot />}
                  isAnimationActive={true}
                  animationDuration={600}
                />

                {targetPoints.map((t) => {
                  const lineStart = Math.min(jobMinYear, t.year);
                  const lineEnd = t.year;
                  const isHovered = hoveredTarget?.id === t.id;

                  return lineEnd > lineStart ? (
                    <ReferenceLine
                      key={`target-line-${t.id}`}
                      segment={[
                        { x: lineStart, y: t.ctcL },
                        { x: lineEnd, y: t.ctcL },
                      ]}
                      stroke="#fbbf24"
                      strokeOpacity={isHovered ? 0.95 : 0.65}
                      strokeDasharray="5 6"
                      strokeWidth={isHovered ? 2.2 : 1.4}
                      ifOverflow="extendDomain"
                      style={{ pointerEvents: 'none' }}
                    />
                  ) : null;
                })}

                {targetPoints.map((t) => {
                  const isHovered = hoveredTarget?.id === t.id;
                  return (
                    <ReferenceDot
                      key={`target-dot-vis-${t.id}`}
                      x={t.year}
                      y={t.ctcL}
                      r={isHovered ? 10 : 9}
                      fill="#fbbf24"
                      fillOpacity={isHovered ? 0.3 : 0.18}
                      stroke="none"
                      ifOverflow="extendDomain"
                      style={{ pointerEvents: 'none' }}
                    />
                  );
                })}

                {targetPoints.map((t) => {
                  const isHovered = hoveredTarget?.id === t.id;
                  return (
                    <ReferenceDot
                      key={`target-dot-core-${t.id}`}
                      x={t.year}
                      y={t.ctcL}
                      r={isHovered ? 6 : 5}
                      fill="#fbbf24"
                      stroke="#12151b"
                      strokeWidth={2}
                      ifOverflow="extendDomain"
                      style={{ pointerEvents: 'none' }}
                      label={{
                        value: `${t.title} · ₹${t.ctcL.toFixed(1)}L`,
                        position: 'top',
                        offset: 10,
                        fill: '#fbbf24',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                  );
                })}

                {targetPoints.map((t) => (
                  <ReferenceDot
                    key={`target-dot-hit-${t.id}`}
                    x={t.year}
                    y={t.ctcL}
                    r={16}
                    fill="transparent"
                    stroke="none"
                    ifOverflow="extendDomain"
                    style={{ cursor: 'pointer', pointerEvents: 'all' }}
                    onMouseEnter={(e) => handleTargetMouse(t, e)}
                    onMouseMove={(e) => handleTargetMouse(t, e)}
                    onMouseLeave={clearTargetHover}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>

            {hoveredTarget && (
              <div
                className={`tooltip target-tooltip ${
                  hoveredTarget.y < 90 ? 'below' : ''
                }`}
                style={{
                  left: hoveredTarget.x,
                  top: hoveredTarget.y,
                }}
              >
                <div className="tooltip-title target-title">
                  🎯 {hoveredTarget.title}
                </div>
                <div className="tooltip-sub">Target goal</div>
                <div className="tooltip-row">
                  Target CTC: ₹{hoveredTarget.ctcL.toFixed(2)}L (
                  {formatINRFromLakhs(hoveredTarget.ctcL)})
                </div>
                <div className="tooltip-row">
                  Target date: {hoveredTarget.date}
                </div>
                {hoveredTarget.notes && (
                  <div className="tooltip-row tooltip-notes">
                    {hoveredTarget.notes}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function CustomTooltip({ active, payload, hidden }) {
  if (hidden || !active || !payload?.length) return null;
  const p = payload[0].payload;
  if (p._break || p.ctc == null) return null;
  const color = p.color || '#38bdf8';

  return (
    <div
      className="tooltip"
      style={{ borderLeft: `3px solid ${color}` }}
    >
      <div className="tooltip-title">{p.company}</div>
      <div className="tooltip-sub">{p.designation}</div>
      <div className="tooltip-row">
        {p.kind === 'joined' ? 'Joined' : 'Exit'}: {p.date}
      </div>
      <div className="tooltip-row tooltip-ctc" style={{ color }}>
        ₹{p.ctc.toFixed(2)}L
      </div>
    </div>
  );
}
