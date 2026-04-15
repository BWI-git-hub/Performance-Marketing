import { ReactNode } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface KPICardProps {
  label: string;
  value: string | number;
  subValue?: string;
  trend?: number; // percentage change
  icon?: ReactNode;
  iconBg?: string;
  color?: string;
  prefix?: string;
  suffix?: string;
}

export function KPICard({
  label,
  value,
  subValue,
  trend,
  icon,
  iconBg = 'bg-gray-800',
  color = 'text-white',
  prefix,
  suffix,
}: KPICardProps) {
  const trendPositive = trend !== undefined && trend > 0;
  const trendNegative = trend !== undefined && trend < 0;

  return (
    <div className="card p-5 hover:border-gray-700 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <p className="metric-label">{label}</p>
        {icon && (
          <div className={`w-9 h-9 ${iconBg} rounded-lg flex items-center justify-center flex-shrink-0`}>
            {icon}
          </div>
        )}
      </div>
      <div className="flex items-end gap-2">
        <p className={`text-2xl font-bold ${color}`}>
          {prefix}{typeof value === 'number' ? value.toLocaleString('de-DE') : value}{suffix}
        </p>
      </div>
      {(subValue || trend !== undefined) && (
        <div className="flex items-center gap-2 mt-2">
          {subValue && <span className="text-xs text-gray-500">{subValue}</span>}
          {trend !== undefined && (
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium ${
                trendPositive ? 'text-green-400' : trendNegative ? 'text-red-400' : 'text-gray-400'
              }`}
            >
              {trendPositive ? (
                <TrendingUp size={12} />
              ) : trendNegative ? (
                <TrendingDown size={12} />
              ) : (
                <Minus size={12} />
              )}
              {Math.abs(trend).toFixed(1)}%
            </span>
          )}
        </div>
      )}
    </div>
  );
}

interface KPIGridProps {
  children: ReactNode;
  cols?: 2 | 3 | 4 | 5;
}

export function KPIGrid({ children, cols = 4 }: KPIGridProps) {
  const gridCols = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
  };
  return <div className={`grid ${gridCols[cols]} gap-4`}>{children}</div>;
}
