const JOB_COLORS = [
  '#38bdf8',
  '#34d399',
  '#a78bfa',
  '#fb7185',
  '#f97316',
  '#22d3ee',
];

export const PENDING_TARGET_COLOR = '#fbbf24';
export const COMPLETED_TARGET_COLOR = '#34d399';

// Event types that represent a CTC point on the graph.
export const GRAPH_EVENT_TYPES = new Set([
  'joined',
  'exit',
  'appraisal',
  'promotion',
  'custom',
]);

export function parseYear(dateStr) {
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

export function toLakhs(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return n / 100000;
}

export function formatINRFromLakhs(lakhs) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(lakhs * 100000);
}

export function isValidExit(exitDate) {
  if (!exitDate) return false;
  const s = String(exitDate).trim().toLowerCase();
  if (!s || s.includes('current') || s.includes('present')) return false;
  return parseYear(s) != null;
}

export function eventKindLabel(kind) {
  switch (kind) {
    case 'joined':
      return 'Joined';
    case 'exit':
      return 'Exit';
    case 'appraisal':
      return 'Appraisal';
    case 'promotion':
      return 'Promotion';
    case 'custom':
      return 'Event';
    default:
      return kind ? kind.charAt(0).toUpperCase() + kind.slice(1) : 'Event';
  }
}

function getJobLastCtcL(job) {
  const end = toLakhs(job.salary_end?.ctc);
  if (end != null && end > 0) return end;
  const start = toLakhs(job.salary_start?.ctc);
  if (start != null && start > 0) return start;
  return null;
}

function resolveEventCtcL(job, ev) {
  const amt = toLakhs(ev.amount);
  if (amt != null && amt > 0) return amt;

  if (ev.type === 'joined') {
    const s = toLakhs(job.salary_start?.ctc);
    if (s != null && s > 0) return s;
  }
  if (ev.type === 'exit') {
    return getJobLastCtcL(job);
  }
  return null;
}

export function buildChartData(jobs, events) {
  const eventsByJob = new Map();
  (events || []).forEach((ev) => {
    const jobId =
      typeof ev.job === 'object' && ev.job !== null ? ev.job._id : ev.job;
    if (!jobId) return;
    if (!eventsByJob.has(jobId)) eventsByJob.set(jobId, []);
    eventsByJob.get(jobId).push(ev);
  });

  const jobsWithPoints = [];
  (jobs || []).forEach((job) => {
    const list = eventsByJob.get(job._id) || [];
    const pts = [];

    list.forEach((ev) => {
      if (!GRAPH_EVENT_TYPES.has(ev.type)) return;
      const year = parseYear(ev.date);
      if (year == null) return;
      const ctc = resolveEventCtcL(job, ev);
      if (ctc == null) return;

      pts.push({
        year,
        ctc,
        kind: ev.type,
        date: ev.date,
        title: ev.title,
        eventId: ev._id,
      });
    });

    if (pts.length === 0) return;
    pts.sort((a, b) => a.year - b.year);
    jobsWithPoints.push({ job, points: pts });
  });

  jobsWithPoints.sort((a, b) => a.points[0].year - b.points[0].year);

  const jobMeta = new Map();
  const raw = [];

  jobsWithPoints.forEach(({ job, points }, idx) => {
    const color = JOB_COLORS[idx % JOB_COLORS.length];
    const jobKey = job._id || `${job.company}-${idx}`;
    const hasExit = isValidExit(job.exit_date);
    const lastPoint = points[points.length - 1];

    const entry = {
      jobKey,
      company: job.company,
      designation: job.designation,
      color,
      startYear: points[0].year,
      endYear: lastPoint.year,
      isCurrent: !hasExit,
      latestCtc: lastPoint.ctc,
      exitLabel: hasExit ? job.exit_date : 'Present',
    };
    jobMeta.set(jobKey, entry);

    points.forEach((p, pi) => {
      raw.push({
        year: p.year,
        ctc: p.ctc,
        jobKey,
        jobOrder: idx,
        pointOrder: pi,
        company: job.company,
        designation: job.designation,
        color,
        kind: p.kind,
        date: p.date,
        title: p.title,
        isCurrent: !hasExit && pi === points.length - 1,
      });
    });
  });

  raw.sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    if (a.jobOrder !== b.jobOrder) return a.jobOrder - b.jobOrder;
    return a.pointOrder - b.pointOrder;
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

export function getTargetPoints(targets) {
  return (targets || [])
    .map((t, i) => {
      const year = parseYear(t.target_date);
      if (year == null) return null;

      let minL = toLakhs(t.ctc_min);
      let maxL = toLakhs(t.ctc_max ?? t.ctc_min);

      if (minL == null && maxL == null) return null;
      if (minL == null) minL = maxL;
      if (maxL == null) maxL = minL;
      if (minL <= 0 && maxL <= 0) return null;
      if (minL <= 0) minL = maxL;
      if (maxL <= 0) maxL = minL;
      if (maxL < minL) {
        const tmp = minL;
        minL = maxL;
        maxL = tmp;
      }

      const status = t.status === 'completed' ? 'completed' : 'pending';
      const color =
        status === 'completed' ? COMPLETED_TARGET_COLOR : PENDING_TARGET_COLOR;

      const companies = (t.companies || [])
        .filter((c) => c && c.company)
        .map((c) => ({
          company: c.company,
          role: c.role || '',
          location: c.location || '',
          workMode: c.work_mode || '',
          expectedMinL: toLakhs(c.expected_ctc_min),
          expectedMaxL: toLakhs(c.expected_ctc_max),
        }));

      return {
        id: t._id || `t-${i}`,
        title: t.title || 'Target',
        year,
        minL,
        maxL,
        date: t.target_date,
        notes: t.notes || '',
        status,
        color,
        companies,
        achievedDate: t.achieved_date || '',
        achievedCompany: t.achieved_company || '',
        achievedCtcL: toLakhs(t.achieved_ctc),
      };
    })
    .filter(Boolean);
}

export function targetHasRange(t) {
  return t.maxL - t.minL > 0.001;
}

export function targetRangeLabel(t) {
  if (targetHasRange(t)) {
    return `₹${t.minL.toFixed(1)}–${t.maxL.toFixed(1)}L`;
  }
  return `₹${t.minL.toFixed(1)}L`;
}

export function getNiceYScale(maxValue) {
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

export function buildGradientStops(jobList, spanMin, spanMax) {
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