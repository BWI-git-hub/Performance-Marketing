import { RefreshCw, Calendar } from 'lucide-react';
import DateRangePicker from '@/components/common/DateRangePicker';
import { useDateRange, DatePreset } from '@/hooks/useDateRange';
import { DateRange } from '@/types';

interface HeaderProps {
  title: string;
  subtitle?: string;
  dateRange: DateRange;
  preset: DatePreset;
  onPresetChange: (preset: DatePreset) => void;
  onCustomRange?: (range: DateRange) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function Header({
  title,
  subtitle,
  dateRange,
  preset,
  onPresetChange,
  onRefresh,
  isRefreshing = false,
}: HeaderProps) {
  return (
    <div className="flex items-center justify-between px-8 py-5 border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-10">
      <div>
        <h1 className="text-xl font-bold text-white">{title}</h1>
        {subtitle && <p className="text-sm text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        <DateRangePicker
          dateRange={dateRange}
          preset={preset}
          onPresetChange={onPresetChange}
        />
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="btn-secondary"
            title="Daten aktualisieren"
          >
            <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
          </button>
        )}
      </div>
    </div>
  );
}
