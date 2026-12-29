import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

// "07-10-2022" is DD-MM-YYYY. Return a fractional year so two jobs
// transitioning in the same year render as a proper jump on the chart.
function parseYear(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [d, m, y] = parts;
  return y + (m - 1) / 12 + (d - 1) / 365;
}

function toGraphData(jobs) {
  const raw = [];

  jobs.forEach((job) => {
    const startYear = parseYear(job.joined_date);
    const endYear = parseYear(job.exit_date);

    if (startYear != null && job.salary_start?.ctc != null) {
      raw.push({
        year: startYear,
        ctc: Number(job.salary_start.ctc) / 100000,
        company: job.company,
        designation: job.designation,
        kind: 'joined',
        date: job.joined_date,
      });
    }
    if (endYear != null && job.salary_end?.ctc != null) {
      raw.push({
        year: endYear,
        ctc: Number(job.salary_end.ctc) / 100000,
        company: job.company,
        designation: job.designation,
        kind: 'exit',
        date: job.exit_date,
      });
    }
  });

  raw.sort((a, b) => a.year - b.year);

  // Insert a null point whenever the company changes. With
  // connectNulls={false} on the <Line>, this breaks the line at the
  // job transition instead of drawing a segment between the two jobs.
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    if (i > 0 && raw[i].company !== raw[i - 1].company) {
      out.push({ year: raw[i].year, ctc: null, _break: true });
    }
    out.push(raw[i]);
  }
  return out;
}

function getYearTicks(data) {
  const years = data
    .filter((d) => d.year != null && !d._break)
    .map((d) => d.year);
  if (!years.length) return [];
  const min = Math.floor(Math.min(...years));
  const max = Math.ceil(Math.max(...years));
  const ticks = [];
  for (let y = min; y <= max; y++) ticks.push(y);
  return ticks;
}

export default function Dashboard({ jobs }) {
  const data = toGraphData(jobs);
  const yearTicks = getYearTicks(data);
  const domainMin = yearTicks.length ? yearTicks[0] : 'dataMin';
  const domainMax = yearTicks.length ? yearTicks[yearTicks.length - 1] : 'dataMax';

  return (
    <div className="chart-wrap">
      <h2 className="chart-title">CTC Progression</h2>
      <div className="chart-area">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 30, left: 10, bottom: 30 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2f3a" />
            <XAxis
              dataKey="year"
              type="number"
              domain={[domainMin, domainMax]}
              ticks={yearTicks}
              interval={0}
              allowDecimals={false}
              stroke="#8a93a6"
              tick={{ fill: '#8a93a6', fontSize: 12 }}
              label={{ value: 'Year', position: 'insideBottom', offset: -10, fill: '#8a93a6' }}
            />
            <YAxis
              stroke="#8a93a6"
              tick={{ fill: '#8a93a6', fontSize: 12 }}
              tickFormatter={(v) => `${v}L`}
              allowDecimals
              width={55}
              label={{ value: 'CTC (Lakhs)', angle: -90, position: 'insideLeft', fill: '#8a93a6' }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#4f8cff', strokeOpacity: 0.3 }} />
            <Line
              type="monotone"
              dataKey="ctc"
              stroke="#4f8cff"
              strokeWidth={2.5}
              connectNulls={false}
              dot={{ r: 5, fill: '#4f8cff', stroke: '#171a21', strokeWidth: 2 }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  if (p._break || p.ctc == null) return null;
  return (
    <div className="tooltip">
      <div className="tooltip-title">{p.company}</div>
      <div className="tooltip-sub">{p.designation}</div>
      <div className="tooltip-row">
        {p.kind === 'joined' ? 'Joined' : 'Exit'}: {p.date}
      </div>
      <div className="tooltip-row tooltip-ctc">₹{p.ctc.toFixed(2)}L</div>
    </div>
  );
}
