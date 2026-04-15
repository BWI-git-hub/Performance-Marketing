import { useQuery } from '@tanstack/react-query';
import { metricsApi } from '@/api/client';
import { useDateRange } from '@/hooks/useDateRange';
import Header from '@/components/layout/Header';
import { KPICard, KPIGrid } from '@/components/common/KPICard';
import { MetricAreaChart, MetricBarChart, MetricPieChart } from '@/components/common/MetricChart';
import LoadingSpinner, { CardSkeleton, ChartSkeleton } from '@/components/common/LoadingSpinner';
import DemoModeBanner from '@/components/common/DemoModeBanner';
import { DashboardOverview } from '@/types';
import {
  Euro,
  MousePointerClick,
  Eye,
  Target,
  TrendingUp,
  ShoppingCart,
  Percent,
} from 'lucide-react';

function fmt(n: number, style: 'currency' | 'decimal' | 'percent' = 'decimal', decimals = 0): string {
  if (style === 'currency') return `${n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  if (style === 'percent') return `${n.toFixed(decimals)}%`;
  return n.toLocaleString('de-DE', { maximumFractionDigits: decimals });
}

function fmtK(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

export default function OverviewPage() {
  const { preset, dateRange, selectPreset } = useDateRange('30d');

  const { data, isLoading, error, refetch, isRefetching } = useQuery<DashboardOverview>({
    queryKey: ['dashboard', dateRange],
    queryFn: () => metricsApi.dashboard(dateRange),
  });

  return (
    <div className="min-h-screen">
      <Header
        title="Gesamtübersicht"
        subtitle="Alle Plattformen auf einen Blick"
        dateRange={dateRange}
        preset={preset}
        onPresetChange={selectPreset}
        onRefresh={() => refetch()}
        isRefreshing={isRefetching}
      />

      <DemoModeBanner />

      <div className="px-8 py-6 space-y-6">
        {isLoading ? (
          <>
            <KPIGrid cols={4}>
              {Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)}
            </KPIGrid>
            <ChartSkeleton />
          </>
        ) : error ? (
          <div className="card p-8 text-center text-red-400">
            Fehler beim Laden der Daten. Bitte versuche es erneut.
          </div>
        ) : data ? (
          <>
            {/* KPI Row */}
            <KPIGrid cols={4}>
              <KPICard
                label="Gesamtausgaben"
                value={fmt(data.totalSpend, 'currency')}
                icon={<Euro size={18} className="text-yellow-400" />}
                iconBg="bg-yellow-900/30"
              />
              <KPICard
                label="Impressionen"
                value={fmtK(data.totalImpressions)}
                icon={<Eye size={18} className="text-blue-400" />}
                iconBg="bg-blue-900/30"
              />
              <KPICard
                label="Klicks"
                value={fmtK(data.totalClicks)}
                icon={<MousePointerClick size={18} className="text-green-400" />}
                iconBg="bg-green-900/30"
              />
              <KPICard
                label="Conversions"
                value={data.totalConversions.toLocaleString('de-DE')}
                icon={<Target size={18} className="text-purple-400" />}
                iconBg="bg-purple-900/30"
              />
              <KPICard
                label="Umsatz"
                value={fmt(data.totalRevenue, 'currency')}
                icon={<ShoppingCart size={18} className="text-emerald-400" />}
                iconBg="bg-emerald-900/30"
              />
              <KPICard
                label="Ø CTR"
                value={fmt(data.avgCTR, 'percent', 2)}
                icon={<Percent size={18} className="text-orange-400" />}
                iconBg="bg-orange-900/30"
              />
              <KPICard
                label="Ø CPC"
                value={fmt(data.avgCPC, 'currency')}
                icon={<MousePointerClick size={18} className="text-pink-400" />}
                iconBg="bg-pink-900/30"
              />
              <KPICard
                label="Ø ROAS"
                value={`${data.avgROAS.toFixed(2)}x`}
                icon={<TrendingUp size={18} className="text-cyan-400" />}
                iconBg="bg-cyan-900/30"
              />
            </KPIGrid>

            {/* Spend over time */}
            <div className="card">
              <div className="card-header">
                <h2 className="text-base font-semibold text-white">Ausgaben nach Plattform</h2>
                <p className="text-xs text-gray-400 mt-1">Tägliche Werbeausgaben je Plattform</p>
              </div>
              <div className="card-body">
                <MetricAreaChart
                  data={data.spendTimeSeries}
                  series={[
                    { key: 'meta', label: 'Meta Ads', color: '#1877F2' },
                    { key: 'google_ads', label: 'Google Ads', color: '#EA4335' },
                    { key: 'microsoft_ads', label: 'Microsoft Ads', color: '#00A4EF' },
                    { key: 'linkedin', label: 'LinkedIn', color: '#0A66C2' },
                  ]}
                  valueFormatter={(v) => `${v.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} €`}
                  height={300}
                />
              </div>
            </div>

            {/* Platform breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pie chart */}
              <div className="card">
                <div className="card-header">
                  <h2 className="text-base font-semibold text-white">Budget-Verteilung</h2>
                  <p className="text-xs text-gray-400 mt-1">Ausgaben nach Plattform</p>
                </div>
                <div className="card-body">
                  <MetricPieChart
                    data={data.platformBreakdown.map((p) => ({
                      name: p.label,
                      value: p.spend,
                      color: p.color,
                    }))}
                    valueFormatter={(v) => `${v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`}
                    height={260}
                  />
                </div>
              </div>

              {/* Platform table */}
              <div className="card">
                <div className="card-header">
                  <h2 className="text-base font-semibold text-white">Plattform-Vergleich</h2>
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Plattform</th>
                        <th className="text-right">Ausgaben</th>
                        <th className="text-right">Klicks</th>
                        <th className="text-right">Conv.</th>
                        <th className="text-right">ROAS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.platformBreakdown.map((p) => (
                        <tr key={p.platform}>
                          <td>
                            <div className="flex items-center gap-2">
                              <div
                                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                style={{ backgroundColor: p.color }}
                              />
                              <span className="text-gray-200 font-medium">{p.label}</span>
                            </div>
                          </td>
                          <td className="text-right text-gray-200 font-medium">
                            {fmt(p.spend, 'currency')}
                          </td>
                          <td className="text-right text-gray-400">
                            {p.clicks.toLocaleString('de-DE')}
                          </td>
                          <td className="text-right text-gray-400">
                            {p.conversions.toLocaleString('de-DE')}
                          </td>
                          <td className="text-right">
                            <span className={`font-semibold ${p.revenue / Math.max(p.spend, 1) >= 3 ? 'text-green-400' : p.revenue / Math.max(p.spend, 1) >= 1.5 ? 'text-yellow-400' : 'text-red-400'}`}>
                              {(p.revenue / Math.max(p.spend, 1)).toFixed(2)}x
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
