import { useQuery } from '@tanstack/react-query';
import { metricsApi } from '@/api/client';
import { useDateRange } from '@/hooks/useDateRange';
import Header from '@/components/layout/Header';
import { KPICard, KPIGrid } from '@/components/common/KPICard';
import { MetricAreaChart, MetricLineChart } from '@/components/common/MetricChart';
import { ChartSkeleton, CardSkeleton } from '@/components/common/LoadingSpinner';
import DemoModeBanner from '@/components/common/DemoModeBanner';
import ErrorBanner from '@/components/common/ErrorBanner';
import { BingWebmasterMetrics } from '@/types';
import { MousePointerClick, Eye, TrendingUp, Percent, Search } from 'lucide-react';

function fmt(n: number, style: 'decimal' | 'percent' = 'decimal', dec = 2): string {
  if (style === 'percent') return `${n.toFixed(dec)}%`;
  return n.toLocaleString('de-DE', { maximumFractionDigits: dec });
}

export default function BingWebmasterPage() {
  const { preset, dateRange, selectPreset } = useDateRange('30d');

  const { data, isLoading, error, refetch, isRefetching } = useQuery<BingWebmasterMetrics>({
    queryKey: ['bing_webmaster', 'demo', dateRange],
    queryFn: () => metricsApi.bingWebmaster('demo', dateRange),
  });

  return (
    <div className="min-h-screen">
      <Header
        title="Bing Webmaster Tools"
        subtitle="Organische Sichtbarkeit & SEO-Performance"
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
            <KPIGrid cols={4}>
              <KPICard label="Klicks" value={data.summary.totalClicks.toLocaleString('de-DE')} icon={<MousePointerClick size={18} className="text-teal-400" />} iconBg="bg-teal-900/30" />
              <KPICard label="Impressionen" value={data.summary.totalImpressions.toLocaleString('de-DE')} icon={<Eye size={18} className="text-blue-400" />} iconBg="bg-blue-900/30" />
              <KPICard label="Ø Position" value={fmt(data.summary.avgPosition, 'decimal', 1)} icon={<TrendingUp size={18} className="text-green-400" />} iconBg="bg-green-900/30" />
              <KPICard label="Ø CTR" value={fmt(data.summary.avgCTR, 'percent')} icon={<Percent size={18} className="text-orange-400" />} iconBg="bg-orange-900/30" />
            </KPIGrid>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card">
                <div className="card-header"><h2 className="text-base font-semibold text-white">Klicks & Impressionen</h2></div>
                <div className="card-body">
                  <MetricAreaChart
                    data={data.timeSeries}
                    series={[
                      { key: 'clicks', label: 'Klicks', color: '#008373' },
                      { key: 'impressions', label: 'Impressionen', color: '#00b8a0' },
                    ]}
                    height={250}
                  />
                </div>
              </div>
              <div className="card">
                <div className="card-header"><h2 className="text-base font-semibold text-white">Ø Position</h2></div>
                <div className="card-body">
                  <MetricLineChart
                    data={data.timeSeries}
                    series={[{ key: 'avgPosition', label: 'Ø Position', color: '#FBBC04' }]}
                    valueFormatter={(v) => v.toFixed(1)}
                    height={250}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Queries */}
              <div className="card">
                <div className="card-header">
                  <h2 className="text-base font-semibold text-white">Top Suchanfragen</h2>
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Suchanfrage</th>
                        <th className="text-right">Klicks</th>
                        <th className="text-right">Impressionen</th>
                        <th className="text-right">Ø Position</th>
                        <th className="text-right">CTR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topQueries.map((q, i) => (
                        <tr key={i}>
                          <td className="font-medium text-gray-200 flex items-center gap-2">
                            <Search size={12} className="text-gray-500 flex-shrink-0" />
                            {q.query}
                          </td>
                          <td className="text-right text-gray-200">{q.clicks.toLocaleString('de-DE')}</td>
                          <td className="text-right text-gray-400">{q.impressions.toLocaleString('de-DE')}</td>
                          <td className="text-right">
                            <span className={q.avgPosition <= 3 ? 'text-green-400 font-semibold' : q.avgPosition <= 10 ? 'text-yellow-400' : 'text-red-400'}>
                              {q.avgPosition.toFixed(1)}
                            </span>
                          </td>
                          <td className="text-right text-gray-400">{fmt(q.ctr, 'percent')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Top Pages */}
              <div className="card">
                <div className="card-header">
                  <h2 className="text-base font-semibold text-white">Top Seiten</h2>
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>URL</th>
                        <th className="text-right">Klicks</th>
                        <th className="text-right">Impressionen</th>
                        <th className="text-right">Ø Position</th>
                        <th className="text-right">CTR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topPages.map((p, i) => (
                        <tr key={i}>
                          <td className="font-mono text-sm text-teal-400">{p.url}</td>
                          <td className="text-right text-gray-200">{p.clicks.toLocaleString('de-DE')}</td>
                          <td className="text-right text-gray-400">{p.impressions.toLocaleString('de-DE')}</td>
                          <td className="text-right">
                            <span className={p.avgPosition <= 3 ? 'text-green-400 font-semibold' : p.avgPosition <= 10 ? 'text-yellow-400' : 'text-red-400'}>
                              {p.avgPosition.toFixed(1)}
                            </span>
                          </td>
                          <td className="text-right text-gray-400">{fmt(p.ctr, 'percent')}</td>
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
