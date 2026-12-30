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
  ReferenceArea,
} from 'recharts';
import {
  useGetJobsQuery,
  useGetEventsQuery,
  useGetTargetsQuery,
} from '../../store/api.js';
import {
  buildChartData,
  getTargetPoints,
  getNiceYScale,
  buildGradientStops,
  targetHasRange,
  targetRangeLabel,
} from '../../utils/chart.js';
import { getErrorMessage } from '../../utils/format.js';
import { JobDot, ActiveJobDot } from './ChartDots.jsx';
import { CustomTooltip, TargetTooltip } from './ChartTooltips.jsx';
import ChartLegend from './ChartLegend.jsx';
import '../../styles/dashboard.css';

export default function Dashboard() {
  const chartAreaRef = useRef(null);
  const [hoveredTarget, setHoveredTarget] = useState(null);

  const {
    data: jobsData,
    isLoading: jobsLoading,
    isFetching: jobsFetching,
    error: jobsError,
    refetch: refetchJobs,
  } = useGetJobsQuery();

  const {
    data: eventsData,
    isLoading: eventsLoading,
    isFetching: eventsFetching,
    error: eventsError,
    refetch: refetchEvents,
  } = useGetEventsQuery();

  const {
    data: targetsData,
    isLoading: targetsLoading,
    isFetching: targetsFetching,
    error: targetsError,
    refetch: refetchTargets,
  } = useGetTargetsQuery();

  const jobs = jobsData?.jobs || [];
  const events = eventsData?.events || [];
  const targets = targetsData?.targets || [];

  const initialLoading =
    (jobsLoading && !jobsData) ||
    (eventsLoading && !eventsData) ||
    (targetsLoading && !targetsData);
  const refreshing = jobsFetching || eventsFetching || targetsFetching;
  const error = getErrorMessage(jobsError || eventsError || targetsError, '');

  const handleRefresh = () => {
    refetchJobs();
    refetchEvents();
    refetchTargets();
  };

  const { data, jobList, validPoints, spanMin, spanMax } = buildChartData(
    jobs,
    events
  );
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
  const targetCtcs = targetPoints.map((t) => t.maxL);
  const maxY = Math.max(10, ...actualCtcs, ...targetCtcs);
  const { max: yDomainMax, ticks: yTicks } = getNiceYScale(maxY);

  const jobMinYear = pointYears.length
    ? Math.floor(Math.min(...pointYears))
    : minYear;

  const gradientStops = buildGradientStops(jobList, spanMin, spanMax);

  const hasJobs = jobList.length > 0;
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
      const yValue = target.maxL ?? target.minL ?? 0;
      const yRatio = 1 - yValue / yDomainMax;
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
        <button
          type="button"
          className="btn small"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {initialLoading && !hasJobs && !hasTargets ? (
        <div className="chart-state muted">Loading jobs…</div>
      ) : !initialLoading && !hasJobs && !hasTargets ? (
        <div className="chart-state">
          <div className="wip-card">
            <h3>No events or targets yet</h3>
            <p>Add events to a job or a target to see your CTC progression.</p>
          </div>
        </div>
      ) : (
        <>
          <ChartLegend jobList={jobList} targetPoints={targetPoints} />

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

                {/* Target range bands */}
                {targetPoints.map((t) => {
                  const lineStart = Math.min(jobMinYear, t.year);
                  const lineEnd = t.year;
                  if (lineEnd <= lineStart || !targetHasRange(t)) return null;

                  return (
                    <ReferenceArea
                      key={`target-band-${t.id}`}
                      x1={lineStart}
                      x2={lineEnd}
                      y1={t.minL}
                      y2={t.maxL}
                      fill={t.color}
                      fillOpacity={0.06}
                      stroke="none"
                      ifOverflow="extendDomain"
                      style={{ pointerEvents: 'none' }}
                    />
                  );
                })}

                {/* Target hit areas (invisible lines at min/max) */}
                {targetPoints.flatMap((t) => {
                  const lineStart = Math.min(jobMinYear, t.year);
                  const lineEnd = t.year;
                  if (lineEnd <= lineStart) return [];
                  const ys = targetHasRange(t) ? [t.minL, t.maxL] : [t.minL];

                  return ys.map((y, i) => (
                    <ReferenceLine
                      key={`target-line-hit-${t.id}-${i}`}
                      segment={[
                        { x: lineStart, y },
                        { x: lineEnd, y },
                      ]}
                      stroke="transparent"
                      strokeWidth={16}
                      ifOverflow="extendDomain"
                      style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
                      onMouseEnter={(e) => handleTargetMouse(t, e)}
                      onMouseMove={(e) => handleTargetMouse(t, e)}
                      onMouseLeave={clearTargetHover}
                    />
                  ));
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

                {/* Visible target lines */}
                {targetPoints.flatMap((t) => {
                  const lineStart = Math.min(jobMinYear, t.year);
                  const lineEnd = t.year;
                  if (lineEnd <= lineStart) return [];

                  const isHovered = hoveredTarget?.id === t.id;
                  const ys = targetHasRange(t) ? [t.minL, t.maxL] : [t.minL];
                  const dash = t.status === 'completed' ? undefined : '5 6';
                  const baseOpacity = t.status === 'completed' ? 0.85 : 0.65;

                  return ys.map((y, i) => (
                    <ReferenceLine
                      key={`target-line-${t.id}-${i}`}
                      segment={[
                        { x: lineStart, y },
                        { x: lineEnd, y },
                      ]}
                      stroke={t.color}
                      strokeOpacity={isHovered ? 0.95 : baseOpacity}
                      strokeDasharray={dash}
                      strokeWidth={isHovered ? 2.2 : 1.4}
                      ifOverflow="extendDomain"
                      style={{ pointerEvents: 'none' }}
                    />
                  ));
                })}

                {/* Target dot halo */}
                {targetPoints.map((t) => {
                  const isHovered = hoveredTarget?.id === t.id;
                  return (
                    <ReferenceDot
                      key={`target-dot-vis-${t.id}`}
                      x={t.year}
                      y={t.maxL}
                      r={isHovered ? 10 : 9}
                      fill={t.color}
                      fillOpacity={isHovered ? 0.3 : 0.18}
                      stroke="none"
                      ifOverflow="extendDomain"
                      style={{ pointerEvents: 'none' }}
                    />
                  );
                })}

                {/* Target dot core + label */}
                {targetPoints.map((t) => {
                  const isHovered = hoveredTarget?.id === t.id;
                  const labelText = `${t.title}${
                    t.status === 'completed' ? ' ✓' : ''
                  } · ${targetRangeLabel(t)}`;

                  return (
                    <ReferenceDot
                      key={`target-dot-core-${t.id}`}
                      x={t.year}
                      y={t.maxL}
                      r={isHovered ? 6 : 5}
                      fill={t.color}
                      stroke="#12151b"
                      strokeWidth={2}
                      ifOverflow="extendDomain"
                      style={{ pointerEvents: 'none' }}
                      label={{
                        value: labelText,
                        position: 'top',
                        offset: 10,
                        fill: t.color,
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                  );
                })}

                {/* Target dot hit area */}
                {targetPoints.map((t) => (
                  <ReferenceDot
                    key={`target-dot-hit-${t.id}`}
                    x={t.year}
                    y={t.maxL}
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

            <TargetTooltip target={hoveredTarget} />
          </div>
        </>
      )}
    </div>
  );
}