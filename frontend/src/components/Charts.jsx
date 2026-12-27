import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const PALETTE = ['#818cf8', '#22d3ee', '#c084fc', '#34d399', '#fbbf24', '#fb7185', '#60a5fa', '#f472b6'];

const axisProps = {
  stroke: 'var(--muted)',
  fontSize: 10,
  tickLine: false,
  axisLine: false,
  tick: { fill: 'var(--muted)' },
};

function ChartTip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1226]/95 px-3 py-2 text-[11px] text-[#e2e8f0] shadow-2xl backdrop-blur">
      {label && <p className="mb-1 font-semibold text-white">{label}</p>}
      {payload.map((entry) => (
        <div key={entry.dataKey || entry.name} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: entry.color || entry.fill }} />
          <span className="text-[#94a3b8]">{entry.name}</span>
          <span className="ml-auto font-semibold text-white">
            {formatter ? formatter(entry.value) : Number(entry.value).toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

export function RevenueChart({ data = [], height = 260, formatter }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#818cf8" stopOpacity={0.42} />
              <stop offset="100%" stopColor="#818cf8" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="date"
            {...axisProps}
            tickFormatter={(value) => String(value).slice(5)}
            minTickGap={24}
          />
          <YAxis {...axisProps} width={52} tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : value)} />
          <Tooltip content={<ChartTip formatter={formatter} />} cursor={{ stroke: 'rgba(129,140,248,0.3)' }} />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke="#818cf8"
            strokeWidth={2.4}
            fill="url(#revenueFill)"
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TopProductsChart({ data = [], height = 250, formatter }) {
  const rows = data.map((item) => ({
    ...item,
    short: item.name.length > 18 ? `${item.name.slice(0, 17)}…` : item.name,
  }));
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" horizontal={false} />
          <XAxis type="number" {...axisProps} tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : value)} />
          <YAxis type="category" dataKey="short" {...axisProps} width={112} />
          <Tooltip content={<ChartTip formatter={formatter} />} cursor={{ fill: 'rgba(129,140,248,0.06)' }} />
          <Bar dataKey="revenue" name="Revenue" radius={[0, 6, 6, 0]} barSize={14}>
            {rows.map((entry, index) => (
              <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonut({ data = [], height = 230, formatter }) {
  const rows = data.map((item) => ({ ...item, name: item.category, value: Number(item.value) }));
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip content={<ChartTip formatter={formatter} />} />
          <Pie
            data={rows}
            dataKey="value"
            nameKey="name"
            innerRadius="58%"
            outerRadius="82%"
            paddingAngle={3}
            stroke="none"
          >
            {rows.map((entry, index) => (
              <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ForecastChart({ history = [], forecast = [], height = 240 }) {
  const actual = history.slice(-30).map((point) => ({ date: point.date, actual: point.value }));
  const predicted = forecast.map((point) => ({ date: point.date, predicted: point.value }));
  const merged = [...actual, ...predicted];

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={merged} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
          <XAxis dataKey="date" {...axisProps} tickFormatter={(value) => String(value).slice(5)} minTickGap={28} />
          <YAxis {...axisProps} width={46} />
          <Tooltip content={<ChartTip />} />
          <Line type="monotone" dataKey="actual" name="Actual" stroke="#22d3ee" strokeWidth={2.2} dot={false} connectNulls />
          <Line
            type="monotone"
            dataKey="predicted"
            name="Forecast"
            stroke="#c084fc"
            strokeWidth={2.2}
            strokeDasharray="5 5"
            dot={false}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
