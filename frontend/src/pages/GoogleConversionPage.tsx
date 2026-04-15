import { useQuery } from '@tanstack/react-query';
import { metricsApi } from '@/api/client';
import { useDateRange } from '@/hooks/useDateRange';
import Header from '@/components/layout/Header';
import { KPICard, KPIGrid } from '@/components/common/KPICard';
import { MetricAreaChart, MetricBarChart } from '@/components/common/MetricChart';
import { ChartSkeleton, CardSkeleton } from '@/components/common/LoadingSpinner';
import DemoModeBanner from '@/components/common/DemoModeBanner';
import ErrorBanner from '@/components/common/ErrorBanner';
import StatusBadge from '@/components/common/StatusBadge';
import { GoogleConversionMetrics } from '@/types';
import { Target, Euro, Percent, TrendingUp, RefreshCw, Eye } from 'lucide-react';

function fmt(n: number, style: 'currency' | 'decimal' | 'percent' = 'decimal', dec = 2): string {
  if (style === 'currency') return `${n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  if (style === 'percent') return `${n.toFixed(dec)}%`;
  return n.toLocaleString('de-DE', { maximumFractionDigits: dec });
}

const ATTRIBUTION_MODEL_MAP: Record<string, string> = {
  DATA_DRIVEN: 'Datengesteuert',
  LAST_CLICK: 'Letzter Klick',
  FIRST_CLICK: 'Erster Klick',
  LINEAR: 'Linear',
  TIME_DECAY: 'Zeitverlauf',
  POSITION_BASED: 'Positionsbasiert',
};

const CATEGORY_MAP: Record<string, string> = {
  PURCHASE: 'Kauf',
  LEAD: 'Lead',
  PHONE_CALL_LEAD: 'Anruf',
  DOWNLOAD: 'Download',
  SIGNUP: 'Anmeldung',
  SUBMIT_LEAD_FORM: 'Formular',
};

export default function GoogleConversionPage() {
  const { preset, dateRange, selectPreset } = useDateRange('30d');

  const { data, isLoading, error, refetch, isRefetching } = useQuery<GoogleConversionMetrics>({
    queryKey: ['google_conversion', 'demo', dateRange],
    queryFn: () => metricsApi.googleConversion('demo', dateRange),
  });

  return (
    <div className="min-h-screen">
      <Header
        title="Google Conversion Tracking"
        subtitle="Conversion-Aktionen & Attribution"
        dateRange={dateRange}
        preset={preset}
        onPresetChange={selectPreset}
        onRefresh={() => refetch()}
        isRefreshing={isRefetching}
      />

      <DemoModeBanner />

      <div className="px-8 py-6 space-y-6">
        {isLoading ? (
          <><KPIGrid cols={4}>{Array.from({length:4}).map((_,i)=><CardSkeleton key={i}/>)}</KPIGrid><ChartSkeleton/></>
        ) : error ? (
          <ErrorBanner onRetry={() => refetch()} />
        ) : data ? (
          <>
            {/* Attribution model badge */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">Attributionsmodell:</span>
              <span className="badge bg-green-900/40 text-green-400 border border-green-800">
                {ATTRIBUTION_MODEL_MAP[data.attributionModel] || data.attributionModel}
              </span>
            </div>

            <KPIGrid cols={4}>
              <KPICard label="Gesamt-Conversions" value={fmt(data.summary.totalConversions, 'decimal', 1)} icon={<Target size={18} className="text-green-400" />} iconBg="bg-green-900/30" />
              <KPICard label="Gesamt-Wert" value={fmt(data.summary.totalValue, 'currency')} icon={<Euro size={18} className="text-yellow-400" />} iconBg="bg-yellow-900/30" />
              <KPICard label="Ø Conversion-Wert" value={fmt(data.summary.avgConversionValue, 'currency')} icon={<TrendingUp size={18} className="text-blue-400" />} iconBg="bg-blue-900/30" />
              <KPICard label="Conversion-Rate" value={fmt(data.summary.conversionRate, 'percent')} icon={<Percent size={18} className="text-purple-400" />} iconBg="bg-purple-900/30" />
            </KPIGrid>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card">
                <div className="card-header"><h2 className="text-base font-semibold text-white">Conversions im Zeitverlauf</h2></div>
                <div className="card-body">
                  <MetricAreaChart data={data.timeSeries} series={[{ key: 'conversions', label: 'Conversions', color: '#34A853' }]} height={250} />
                </div>
              </div>
              <div className="card">
                <div className="card-header"><h2 className="text-base font-semibold text-white">Conversion-Wert</h2></div>
                <div className="card-body">
                  <MetricBarChart data={data.timeSeries} series={[{ key: 'value', label: 'Wert (€)', color: '#FBBC04' }]} valueFormatter={(v) => `${v.toFixed(0)} €`} height={250} />
                </div>
              </div>
            </div>

            {/* Conversion Actions table */}
            <div className="card">
              <div className="card-header">
                <h2 className="text-base font-semibold text-white">Conversion-Aktionen</h2>
                <p className="text-xs text-gray-400 mt-1">{data.conversionActions.length} aktive Aktionen</p>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Aktion</th>
                      <th>Kategorie</th>
                      <th>Status</th>
                      <th className="text-right">Conversions</th>
                      <th className="text-right">Wert</th>
                      <th className="text-right">Conv.-Rate</th>
                      <th className="text-right">Alle Conv.</th>
                      <th className="text-right">View-Through</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.conversionActions.map((ca) => (
                      <tr key={ca.id}>
                        <td className="font-medium text-gray-200">{ca.name}</td>
                        <td>
                          <span className="badge badge-gray">{CATEGORY_MAP[ca.category] || ca.category}</span>
                        </td>
                        <td><StatusBadge status={ca.status} /></td>
                        <td className="text-right text-gray-200 font-medium">{fmt(ca.conversions, 'decimal', 1)}</td>
                        <td className="text-right text-gray-400">{fmt(ca.value, 'currency')}</td>
                        <td className="text-right text-gray-400">{fmt(ca.conversionRate, 'percent')}%</td>
                        <td className="text-right text-gray-400">{fmt(ca.allConversions, 'decimal', 1)}</td>
                        <td className="text-right text-gray-400">{ca.viewThroughConversions.toLocaleString('de-DE')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
