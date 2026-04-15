import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  TooltipProps,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

type ChartType = 'line' | 'bar' | 'area' | 'pie';

interface Series {
  key: string;
  label: string;
  color: string;
}

interface ChartProps {
  data: Record<string, number | string | undefined>[];
  series: Series[];
  type?: ChartType;
  height?: number;
  dateKey?: string;
  valueFormatter?: (val: number) => string;
  showLegend?: boolean;
}

function formatDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), 'd. MMM', { locale: de });
  } catch {
    return dateStr;
  }
}

function CustomTooltip({ active, payload, label, valueFormatter }: TooltipProps<number, string> & { valueFormatter?: (v: number) => string }) {
  if (!active || !payload || !payload.length) return null;

  const formatVal = valueFormatter || ((v: number) => v.toLocaleString('de-DE', { maximumFractionDigits: 2 }));

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl p-3 shadow-xl">
      <p className="text-xs text-gray-400 mb-2 font-medium">{formatDate(String(label))}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center gap-2 text-sm">
          <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color }} />
          <span className="text-gray-300">{entry.name}:</span>
          <span className="text-white font-semibold">{formatVal(entry.value as number)}</span>
        </div>
      ))}
    </div>
  );
}

export function MetricLineChart({
  data,
  series,
  height = 280,
  dateKey = 'date',
  valueFormatter,
  showLegend = true,
}: ChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgb(31,41,55)" />
        <XAxis
          dataKey={dateKey}
          tickFormatter={formatDate}
          tick={{ fill: 'rgb(107,114,128)', fontSize: 11 }}
          axisLine={{ stroke: 'rgb(31,41,55)' }}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: 'rgb(107,114,128)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => (valueFormatter ? valueFormatter(v) : v.toLocaleString('de-DE'))}
        />
        <Tooltip content={<CustomTooltip valueFormatter={valueFormatter} />} />
        {showLegend && (
          <Legend
            wrapperStyle={{ fontSize: '12px', paddingTop: '16px' }}
            formatter={(value) => <span style={{ color: 'rgb(156,163,175)' }}>{value}</span>}
          />
        )}
        {series.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function MetricAreaChart({
  data,
  series,
  height = 280,
  dateKey = 'date',
  valueFormatter,
  showLegend = true,
}: ChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`gradient_${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={s.color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={s.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgb(31,41,55)" />
        <XAxis
          dataKey={dateKey}
          tickFormatter={formatDate}
          tick={{ fill: 'rgb(107,114,128)', fontSize: 11 }}
          axisLine={{ stroke: 'rgb(31,41,55)' }}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: 'rgb(107,114,128)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => (valueFormatter ? valueFormatter(v) : v.toLocaleString('de-DE'))}
        />
        <Tooltip content={<CustomTooltip valueFormatter={valueFormatter} />} />
        {showLegend && (
          <Legend
            wrapperStyle={{ fontSize: '12px', paddingTop: '16px' }}
            formatter={(value) => <span style={{ color: 'rgb(156,163,175)' }}>{value}</span>}
          />
        )}
        {series.map((s) => (
          <Area
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.color}
            strokeWidth={2}
            fill={`url(#gradient_${s.key})`}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function MetricBarChart({
  data,
  series,
  height = 280,
  dateKey = 'date',
  valueFormatter,
  showLegend = true,
}: ChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }} barSize={data.length > 30 ? 4 : 10}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgb(31,41,55)" vertical={false} />
        <XAxis
          dataKey={dateKey}
          tickFormatter={formatDate}
          tick={{ fill: 'rgb(107,114,128)', fontSize: 11 }}
          axisLine={{ stroke: 'rgb(31,41,55)' }}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: 'rgb(107,114,128)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => (valueFormatter ? valueFormatter(v) : v.toLocaleString('de-DE'))}
        />
        <Tooltip content={<CustomTooltip valueFormatter={valueFormatter} />} />
        {showLegend && (
          <Legend
            wrapperStyle={{ fontSize: '12px', paddingTop: '16px' }}
            formatter={(value) => <span style={{ color: 'rgb(156,163,175)' }}>{value}</span>}
          />
        )}
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[3, 3, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

interface PieChartProps {
  data: Array<{ name: string; value: number; color: string }>;
  height?: number;
  valueFormatter?: (v: number) => string;
}

export function MetricPieChart({ data, height = 280, valueFormatter }: PieChartProps) {
  const formatVal = valueFormatter || ((v: number) => v.toLocaleString('de-DE'));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={index} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number, name: string) => [formatVal(value), name]}
          contentStyle={{
            backgroundColor: 'rgb(17,24,39)',
            border: '1px solid rgb(55,65,81)',
            borderRadius: '8px',
          }}
          labelStyle={{ color: 'rgb(156,163,175)' }}
          itemStyle={{ color: 'rgb(229,231,235)' }}
        />
        <Legend
          wrapperStyle={{ fontSize: '12px' }}
          formatter={(value) => <span style={{ color: 'rgb(156,163,175)' }}>{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
