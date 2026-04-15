import { DateRange } from '@/types';
import { DatePreset } from '@/hooks/useDateRange';
import { Calendar } from 'lucide-react';

const PRESETS: { value: DatePreset; label: string }[] = [
  { value: '7d', label: '7 Tage' },
  { value: '14d', label: '14 Tage' },
  { value: '30d', label: '30 Tage' },
  { value: '90d', label: '90 Tage' },
];

interface Props {
  dateRange: DateRange;
  preset: DatePreset;
  onPresetChange: (preset: DatePreset) => void;
}

export default function DateRangePicker({ dateRange, preset, onPresetChange }: Props) {
  return (
    <div className="flex items-center gap-1 bg-gray-900 border border-gray-700 rounded-lg p-1">
      <Calendar size={14} className="text-gray-400 ml-2" />
      {PRESETS.map((p) => (
        <button
          key={p.value}
          onClick={() => onPresetChange(p.value)}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
            preset === p.value
              ? 'bg-blue-600 text-white'
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
