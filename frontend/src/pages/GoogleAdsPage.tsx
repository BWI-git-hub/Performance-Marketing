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
import { GoogleAdsMetrics } from '@/types';
import { Euro, Eye, MousePointerClick, Target, TrendingUp, Star, BarChart3, Percent } from 'lucide-react';

function fmt(n: number, style: 'currency' | 'decimal' | 'percent' = 'decimal', dec = 2): string {
  if (style === 'currency') return `${n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  if (style === 'percent') return `${n.toFixed(dec)}%`;
  return n.toLocaleString('de-DE', { maximumFractionDigits: dec });
}

const CAMPAIGN_TYPE_MAP: Record<string, string> = {
  SEARCH: 'Search',
  DISPLAY: 'Display',
  SHOPPING: 'Shopping',
  VIDEO: 'Video',
  PERFORMANCE_MAX: 'PMax',
  SMART: 'Smart',
};

export default function GoogleAdsPage() {
  const { preset, dateRange, selectPreset } = useDateRange('30d');

  const { data, isLoading, error, refetch, isRefetching } = useQuery<GoogleAdsMetrics>({
    queryKey: ['google_ads', 'demo', dateRange],
    queryFn: () => metricsApi.googleAds('demo', dateRange),
  });

  return (
    <div className="min-h-screen">
      <Header
        title="Google Ads"
        subtitle="Such-, Display- & Shopping-Kampagnen"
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
              <KPICard label="Ausgaben" value={fmt(data.account.totalSpend, 'currency')} icon={<Euro size={18} className="text-yellow-400" />} iconBg="bg-yellow-900/30" />
              <KPICard label="Impressionen" value={data.account.totalImpressions.toLocaleString('de-DE')} icon={<Eye size={18} className="text-red-400" />} iconBg="bg-red-900/30" />
              <KPICard label="Klicks" value={data.account.totalClicks.toLocaleString('de-DE')} icon={<MousePointerClick size={18} className="text-green-400" />} iconBg="bg-green-900/30" />
              <KPICard label="Conversions" value={data.account.totalConversions.toLocaleString('de-DE')} icon={<Target size={18} className="text-purple-400" />} iconBg="bg-purple-900/30" />
              <KPICard label="CTR" value={fmt(data.account.ctr, 'percent')} icon={<Percent size={18} className="text-orange-400" />} iconBg="bg-orange-900/30" />
              <KPICard label="CPC" value={fmt(data.account.cpc, 'currency')} icon={<MousePointerClick size={18} className="text-pink-400" />} iconBg="bg-pink-900/30" />
              <KPICard label="ROAS" value={`${data.account.roas.toFixed(2)}x`} icon={<TrendingUp size={18} className="text-cyan-400" />} iconBg="bg-cyan-900/30" />
              <KPICard label="Kampagnen" value={data.campaigns.length} icon={<BarChart3 size={18} className="text-indigo-400" />} iconBg="bg-indigo-900/30" />
            </KPIGrid>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card">
                <div className="card-header"><h2 className="text-base font-semibold text-white">Ausgaben im Zeitverlauf</h2></div>
                <div className="card-body">
                  <MetricAreaChart data={data.timeSeries} series={[{ key: 'spend', label: 'Ausgaben (€)', color: '#EA4335' }]} valueFormatter={(v) => `${v.toFixed(0)} €`} height={250} />
                </div>
              </div>
              <div className="card">
                <div className="card-header"><h2 className="text-base font-semibold text-white">Conversions im Zeitverlauf</h2></div>
                <div className="card-body">
                  <MetricBarChart data={data.timeSeries} series={[{ key: 'conversions', label: 'Conversions', color: '#34A853' }]} height={250} />
                </div>
              </div>
            </div>

            {/* Campaigns */}
            <div className="card">
              <div className="card-header">
                <h2 className="text-base font-semibold text-white">Kampagnen</h2>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Kampagne</th>
                      <th>Typ</th>
                      <th>Status</th>
                      <th className="text-right">Ausgaben</th>
                      <th className="text-right">Klicks</th>
                      <th className="text-right">CTR</th>
                      <th className="text-right">CPC</th>
                      <th className="text-right">Conv.</th>
                      <th className="text-right">ROAS</th>
                      <th className="text-right">QS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.campaigns.map((c) => (
                      <tr key={c.id}>
                        <td className="font-medium text-gray-200">{c.name}</td>
                        <td><span className="badge badge-gray">{CAMPAIGN_TYPE_MAP[c.type] || c.type}</span></td>
                        <td><StatusBadge status={c.status} /></td>
                        <td className="text-right text-gray-200">{fmt(c.spend, 'currency')}</td>
                        <td className="text-right text-gray-400">{c.clicks.toLocaleString('de-DE')}</td>
                        <td className="text-right text-gray-400">{fmt(c.ctr, 'percent')}</td>
                        <td className="text-right text-gray-400">{fmt(c.cpc, 'currency')}</td>
                        <td className="text-right text-gray-400">{c.conversions.toLocaleString('de-DE')}</td>
                        <td className="text-right">
                          <span className={c.roas >= 3 ? 'text-green-400 font-semibold' : c.roas >= 1.5 ? 'text-yellow-400' : 'text-red-400'}>
                            {c.roas.toFixed(2)}x
                          </span>
                        </td>
                        <td className="text-right">
                          {c.qualityScore ? (
                            <span className={`font-semibold ${c.qualityScore >= 8 ? 'text-green-400' : c.qualityScore >= 5 ? 'text-yellow-400' : 'text-red-400'}`}>
                              {c.qualityScore}/10
                            </span>
                          ) : <span className="text-gray-600">–</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Conversion Actions */}
            {data.conversionActions.length > 0 && (
              <div className="card">
                <div className="card-header">
                  <h2 className="text-base font-semibold text-white">Conversion-Aktionen</h2>
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Aktion</th>
                        <th className="text-right">Conversions</th>
                        <th className="text-right">Wert</th>
                        <th className="text-right">Conv.-Rate</th>
                        <th className="text-right">Alle Conv.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.conversionActions.map((ca, i) => (
                        <tr key={i}>
                          <td className="font-medium text-gray-200">{ca.name}</td>
                          <td className="text-right text-gray-200">{ca.conversions.toLocaleString('de-DE')}</td>
                          <td className="text-right text-gray-400">{fmt(ca.value, 'currency')}</td>
                          <td className="text-right text-gray-400">{fmt(ca.conversionRate, 'percent')}%</td>
                          <td className="text-right text-gray-400">{ca.allConversions.toLocaleString('de-DE')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
