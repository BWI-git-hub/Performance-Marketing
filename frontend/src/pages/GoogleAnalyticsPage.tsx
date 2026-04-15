import { useQuery } from '@tanstack/react-query';
import { metricsApi } from '@/api/client';
import { useDateRange } from '@/hooks/useDateRange';
import Header from '@/components/layout/Header';
import { KPICard, KPIGrid } from '@/components/common/KPICard';
import { MetricAreaChart, MetricBarChart, MetricPieChart } from '@/components/common/MetricChart';
import { ChartSkeleton, CardSkeleton } from '@/components/common/LoadingSpinner';
import DemoModeBanner from '@/components/common/DemoModeBanner';
import ErrorBanner from '@/components/common/ErrorBanner';
import { GA4Metrics } from '@/types';
import { Users, MousePointerClick, Eye, Clock, Target, Globe, Percent, Monitor } from 'lucide-react';

function fmt(n: number, style: 'currency' | 'decimal' | 'percent' = 'decimal', dec = 2): string {
  if (style === 'percent') return `${n.toFixed(dec)}%`;
  return n.toLocaleString('de-DE', { maximumFractionDigits: dec });
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')} min`;
}

export default function GoogleAnalyticsPage() {
  const { preset, dateRange, selectPreset } = useDateRange('30d');

  const { data, isLoading, error, refetch, isRefetching } = useQuery<GA4Metrics>({
    queryKey: ['google_analytics', 'demo', dateRange],
    queryFn: () => metricsApi.googleAnalytics('demo', dateRange),
  });

  const deviceColors = ['#EA4335', '#34A853', '#FBBC04'];

  return (
    <div className="min-h-screen">
      <Header
        title="Google Analytics 4"
        subtitle="Website-Traffic & Nutzerverhalten"
        dateRange={dateRange}
        preset={preset}
        onPresetChange={selectPreset}
        onRefresh={() => refetch()}
        isRefreshing={isRefetching}
      />

      <DemoModeBanner />

      <div className="px-8 py-6 space-y-6">
        {isLoading ? (
          <><KPIGrid cols={4}>{Array.from({length:8}).map((_,i)=><CardSkeleton key={i}/>)}</KPIGrid><ChartSkeleton/></>
        ) : error ? (
          <ErrorBanner onRetry={() => refetch()} />
        ) : data ? (
          <>
            <KPIGrid cols={4}>
              <KPICard label="Sitzungen" value={data.summary.sessions.toLocaleString('de-DE')} icon={<Globe size={18} className="text-red-400" />} iconBg="bg-red-900/30" />
              <KPICard label="Nutzer" value={data.summary.users.toLocaleString('de-DE')} icon={<Users size={18} className="text-blue-400" />} iconBg="bg-blue-900/30" />
              <KPICard label="Neue Nutzer" value={data.summary.newUsers.toLocaleString('de-DE')} icon={<Users size={18} className="text-green-400" />} iconBg="bg-green-900/30" />
              <KPICard label="Seitenaufrufe" value={data.summary.pageViews.toLocaleString('de-DE')} icon={<Eye size={18} className="text-purple-400" />} iconBg="bg-purple-900/30" />
              <KPICard label="Absprungrate" value={fmt(data.summary.bounceRate, 'percent')} icon={<Percent size={18} className="text-orange-400" />} iconBg="bg-orange-900/30" />
              <KPICard label="Ø Sitzungsdauer" value={formatDuration(data.summary.avgSessionDuration)} icon={<Clock size={18} className="text-yellow-400" />} iconBg="bg-yellow-900/30" />
              <KPICard label="Zielabschlüsse" value={data.summary.goalCompletions.toLocaleString('de-DE')} icon={<Target size={18} className="text-cyan-400" />} iconBg="bg-cyan-900/30" />
              <KPICard label="Conversion-Rate" value={fmt(data.summary.goalConversionRate, 'percent')} icon={<Monitor size={18} className="text-indigo-400" />} iconBg="bg-indigo-900/30" />
            </KPIGrid>

            {/* Traffic Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card">
                <div className="card-header">
                  <h2 className="text-base font-semibold text-white">Sitzungen & Nutzer</h2>
                </div>
                <div className="card-body">
                  <MetricAreaChart
                    data={data.timeSeries}
                    series={[
                      { key: 'sessions', label: 'Sitzungen', color: '#EA4335' },
                      { key: 'users', label: 'Nutzer', color: '#4285F4' },
                    ]}
                    height={250}
                  />
                </div>
              </div>
              <div className="card">
                <div className="card-header">
                  <h2 className="text-base font-semibold text-white">Seitenaufrufe</h2>
                </div>
                <div className="card-body">
                  <MetricBarChart
                    data={data.timeSeries}
                    series={[{ key: 'pageViews', label: 'Seitenaufrufe', color: '#34A853' }]}
                    height={250}
                  />
                </div>
              </div>
            </div>

            {/* Top Pages & Sources & Devices */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Top Pages */}
              <div className="card lg:col-span-2">
                <div className="card-header">
                  <h2 className="text-base font-semibold text-white">Top-Seiten</h2>
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Seite</th>
                        <th className="text-right">Sitzungen</th>
                        <th className="text-right">Nutzer</th>
                        <th className="text-right">Absprungrate</th>
                        <th className="text-right">Ø Dauer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topPages.map((page, i) => (
                        <tr key={i}>
                          <td className="font-mono text-sm text-blue-400">{page.page}</td>
                          <td className="text-right text-gray-200">{page.sessions.toLocaleString('de-DE')}</td>
                          <td className="text-right text-gray-400">{page.users.toLocaleString('de-DE')}</td>
                          <td className="text-right text-gray-400">{fmt(page.bounceRate, 'percent')}</td>
                          <td className="text-right text-gray-400">{formatDuration(page.avgDuration)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Device breakdown */}
              <div className="card">
                <div className="card-header">
                  <h2 className="text-base font-semibold text-white">Geräte</h2>
                </div>
                <div className="card-body">
                  <MetricPieChart
                    data={data.devices.map((d, i) => ({
                      name: d.device,
                      value: d.sessions,
                      color: deviceColors[i] || '#6B7280',
                    }))}
                    height={200}
                  />
                </div>
              </div>
            </div>

            {/* Traffic Sources */}
            <div className="card">
              <div className="card-header">
                <h2 className="text-base font-semibold text-white">Traffic-Quellen</h2>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Quelle</th>
                      <th>Medium</th>
                      <th className="text-right">Sitzungen</th>
                      <th className="text-right">Conversions</th>
                      <th className="text-right">Conv.-Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.trafficSources.map((src, i) => (
                      <tr key={i}>
                        <td className="font-medium text-gray-200">{src.source}</td>
                        <td className="text-gray-400">{src.medium}</td>
                        <td className="text-right text-gray-200">{src.sessions.toLocaleString('de-DE')}</td>
                        <td className="text-right text-gray-400">{src.conversions.toLocaleString('de-DE')}</td>
                        <td className="text-right text-gray-400">
                          {fmt((src.conversions / Math.max(src.sessions, 1)) * 100, 'percent')}
                        </td>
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
