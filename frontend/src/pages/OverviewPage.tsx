import { useQuery } from '@tanstack/react-query';
import { metricsApi } from '@/api/client';
import { useDateRange } from '@/hooks/useDateRange';
import Header from '@/components/layout/Header';
import { KPICard, KPIGrid } from '@/components/common/KPICard';
import { MetricAreaChart, MetricPieChart } from '@/components/common/MetricChart';
import { CardSkeleton, ChartSkeleton } from '@/components/common/LoadingSpinner';
import DemoModeBanner from '@/components/common/DemoModeBanner';
import ErrorBanner from '@/components/common/ErrorBanner';
import { DashboardOverview } from '@/types';
import {
  Euro,
  MousePointerClick,
  Eye,
  Target,
  TrendingUp,
  ShoppingCart,
  Percent,
  Activity,
  Users,
  Globe,
  Link2,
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

function sourceModeClasses(mode: DashboardOverview['sourceStatus'][number]['mode']): string {
  if (mode === 'live') return 'bg-green-900/20 border-green-700/60 text-green-300';
  if (mode === 'mixed') return 'bg-yellow-900/20 border-yellow-700/60 text-yellow-300';
  if (mode === 'demo') return 'bg-blue-900/20 border-blue-700/60 text-blue-300';
  return 'bg-gray-800/50 border-gray-700 text-gray-400';
}

function sourceModeLabel(mode: DashboardOverview['sourceStatus'][number]['mode']): string {
  if (mode === 'live') return 'Live';
  if (mode === 'mixed') return 'Mixed';
  if (mode === 'demo') return 'Demo';
  return 'Disconnected';
}

export default function OverviewPage() {
  const { preset, dateRange, selectPreset } = useDateRange('30d');

  const { data, isLoading, error, refetch, isRefetching } = useQuery<DashboardOverview>({
    queryKey: ['dashboard', dateRange],
    queryFn: () => metricsApi.dashboard(dateRange),
  });

  const connectedLiveSources = data
    ? data.sourceStatus.filter((source) => source.mode === 'live').length
    : 0;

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

      <DemoModeBanner mode={data?.dataMode} connectedSources={connectedLiveSources} />

      <div className="px-8 py-6 space-y-6">
        {isLoading ? (
          <>
            <KPIGrid cols={4}>
              {Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)}
            </KPIGrid>
            <ChartSkeleton />
          </>
        ) : error ? (
          <ErrorBanner onRetry={() => refetch()} />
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

            {/* Source health */}
            <div className="card">
              <div className="card-header">
                <h2 className="text-base font-semibold text-white">Live-Quellen Status</h2>
                <p className="text-xs text-gray-400 mt-1">Meta, Google Analytics, Google Ads, Microsoft Ads und Bing</p>
              </div>
              <div className="card-body">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {data.sourceStatus.map((source) => (
                    <div key={source.platform} className="border border-gray-800 rounded-xl p-3 bg-gray-900/50">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-gray-100">{source.label}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{source.message}</p>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-md border font-semibold ${sourceModeClasses(source.mode)}`}>
                          {sourceModeLabel(source.mode)}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 mt-3">
                        <div className="rounded-lg bg-gray-800/80 px-2 py-1.5">
                          <p className="text-[10px] text-gray-500 uppercase">Connected</p>
                          <p className="text-sm font-semibold text-gray-200">{source.connectedAccounts}</p>
                        </div>
                        <div className="rounded-lg bg-gray-800/80 px-2 py-1.5">
                          <p className="text-[10px] text-gray-500 uppercase">Live</p>
                          <p className="text-sm font-semibold text-green-300">{source.liveAccounts}</p>
                        </div>
                        <div className="rounded-lg bg-gray-800/80 px-2 py-1.5">
                          <p className="text-[10px] text-gray-500 uppercase">Demo</p>
                          <p className="text-sm font-semibold text-blue-300">{source.demoAccounts}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Web analytics and organic reach */}
            <div className="card">
              <div className="card-header">
                <h2 className="text-base font-semibold text-white">Web Performance (GA4 + Bing)</h2>
                <p className="text-xs text-gray-400 mt-1">Traffic- und Organic-Signale aus verbundenen Web-Quellen</p>
              </div>
              <div className="card-body">
                <KPIGrid cols={4}>
                  <KPICard
                    label="GA4 Sessions"
                    value={fmtK(data.webMetrics.ga4Sessions)}
                    icon={<Activity size={18} className="text-red-400" />}
                    iconBg="bg-red-900/30"
                  />
                  <KPICard
                    label="GA4 Users"
                    value={fmtK(data.webMetrics.ga4Users)}
                    icon={<Users size={18} className="text-blue-400" />}
                    iconBg="bg-blue-900/30"
                  />
                  <KPICard
                    label="Bing Organic Clicks"
                    value={fmtK(data.webMetrics.bingOrganicClicks)}
                    icon={<MousePointerClick size={18} className="text-teal-400" />}
                    iconBg="bg-teal-900/30"
                  />
                  <KPICard
                    label="Bing Organic CTR"
                    value={fmt(data.webMetrics.bingOrganicCTR, 'percent', 2)}
                    icon={<Globe size={18} className="text-cyan-400" />}
                    iconBg="bg-cyan-900/30"
                  />
                </KPIGrid>
              </div>
            </div>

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
                {data.platformBreakdown.length > 0 ? (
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
                ) : (
                  <div className="card-body text-sm text-gray-400 flex items-center gap-2">
                    <Link2 size={14} className="text-gray-500" />
                    Keine Paid-Plattformen mit Ausgaben verbunden.
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
