import { useState, useCallback } from 'react';
import { DateRange } from '@/types';
import { subDays, format } from 'date-fns';

export type DatePreset = '7d' | '14d' | '30d' | '90d' | 'custom';

function formatDate(d: Date) {
  return format(d, 'yyyy-MM-dd');
}

function presetToRange(preset: DatePreset): DateRange {
  const today = new Date();
  switch (preset) {
    case '7d':
      return { from: formatDate(subDays(today, 7)), to: formatDate(today) };
    case '14d':
      return { from: formatDate(subDays(today, 14)), to: formatDate(today) };
    case '30d':
      return { from: formatDate(subDays(today, 30)), to: formatDate(today) };
    case '90d':
      return { from: formatDate(subDays(today, 90)), to: formatDate(today) };
    default:
      return { from: formatDate(subDays(today, 30)), to: formatDate(today) };
  }
}

export function useDateRange(defaultPreset: DatePreset = '30d') {
  const [preset, setPreset] = useState<DatePreset>(defaultPreset);
  const [dateRange, setDateRange] = useState<DateRange>(presetToRange(defaultPreset));

  const selectPreset = useCallback((p: DatePreset) => {
    setPreset(p);
    if (p !== 'custom') {
      setDateRange(presetToRange(p));
    }
  }, []);

  const setCustomRange = useCallback((range: DateRange) => {
    setPreset('custom');
    setDateRange(range);
  }, []);

  return { preset, dateRange, selectPreset, setCustomRange };
}
