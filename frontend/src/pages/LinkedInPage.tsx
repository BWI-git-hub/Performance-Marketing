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
import { LinkedInMetrics } from '@/types';
import { Euro, Eye, MousePointerClick, Target, TrendingUp, Users, Percent, BarChart3 } from 'lucide-react';

function fmt(n: number, style: 'currency' | 'decimal' | 'percent' = 'decimal', dec = 2): string {
  if (style === 'currency') return `${n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  if (style === 'percent') return `${n.toFixed(dec)}%`;
  return n.toLocaleString('de-DE', { maximumFractionDigits: dec });
}

const CAMPAIGN_TYPE_MAP: Record<string, string> = {
  SPONSORED_CONTENT: 'Sponsored Content',
  SPONSORED_MESSAGING: 'Sponsored Messaging',
  TEXT_AD: 'Text Ad',
  DYNAMIC_AD: 'Dynamic Ad',
};

export default function LinkedInPage() {
  const { preset, dateRange, selectPreset } = useDateRange('30d');

  const { data, isLoading, error, refetch, isRefetching } = useQuery<LinkedInMetrics>({
    queryKey: ['linkedin', 'demo', dateRange],
    queryFn: () => metricsApi.linkedin('demo', dateRange),
  });

  return (
    <div className="min-h-screen">
      <Header
        title="LinkedIn Ads"
        subtitle="B2B Marketing & Lead Generation"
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
              <KPICard label="Impressionen" value={data.account.totalImpressions.toLocaleString('de-DE')} icon={<Eye size={18} className="text-blue-400" />} iconBg="bg-blue-900/30" />
              <KPICard label="Klicks" value={data.account.totalClicks.toLocaleString('de-DE')} icon={<MousePointerClick size={18} className="text-green-400" />} iconBg="bg-green-900/30" />
              <KPICard label="Leads" value={data.account.totalLeads.toLocaleString('de-DE')} icon={<Users size={18} className="text-purple-400" />} iconBg="bg-purple-900/30" />
              <KPICard label="CTR" value={fmt(data.account.ctr, 'percent')} icon={<Percent size={18} className="text-orange-400" />} iconBg="bg-orange-900/30" />
              <KPICard label="CPC" value={fmt(data.account.cpc, 'currency')} icon={<MousePointerClick size={18} className="text-pink-400" />} iconBg="bg-pink-900/30" />
              <KPICard label="CPL" value={fmt(data.account.cpl, 'currency')} icon={<Target size={18} className="text-cyan-400" />} iconBg="bg-cyan-900/30" subValue="Cost per Lead" />
              <KPICard label="Kampagnen" value={data.campaigns.length} icon={<BarChart3 size={18} className="text-indigo-400" />} iconBg="bg-indigo-900/30" />
            </KPIGrid>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card">
                <div className="card-header"><h2 className="text-base font-semibold text-white">Ausgaben im Zeitverlauf</h2></div>
                <div className="card-body">
                  <MetricAreaChart data={data.timeSeries} series={[{ key: 'spend', label: 'Ausgaben (€)', color: '#0A66C2' }]} valueFormatter={(v) => `${v.toFixed(0)} €`} height={250} />
                </div>
              </div>
              <div className="card">
                <div className="card-header"><h2 className="text-base font-semibold text-white">Klicks & Conversions</h2></div>
                <div className="card-body">
                  <MetricBarChart
                    data={data.timeSeries}
                    series={[
                      { key: 'clicks', label: 'Klicks', color: '#0A66C2' },
                      { key: 'conversions', label: 'Conversions', color: '#70b5f9' },
                    ]}
                    height={250}
                  />
                </div>
              </div>
            </div>

            {/* Campaigns */}
            <div className="card">
              <div className="card-header"><h2 className="text-base font-semibold text-white">Kampagnen</h2></div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Kampagne</th>
                      <th>Typ</th>
                      <th>Status</th>
                      <th className="text-right">Ausgaben</th>
                      <th className="text-right">Impressionen</th>
                      <th className="text-right">Klicks</th>
                      <th className="text-right">CTR</th>
                      <th className="text-right">CPC</th>
                      <th className="text-right">Leads</th>
                      <th className="text-right">CPL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.campaigns.map((c) => (
                      <tr key={c.id}>
                        <td className="font-medium text-gray-200">{c.name}</td>
                        <td><span className="badge badge-gray text-xs">{CAMPAIGN_TYPE_MAP[c.type] || c.type}</span></td>
                        <td><StatusBadge status={c.status} /></td>
                        <td className="text-right text-gray-200">{fmt(c.spend, 'currency')}</td>
                        <td className="text-right text-gray-400">{c.impressions.toLocaleString('de-DE')}</td>
                        <td className="text-right text-gray-400">{c.clicks.toLocaleString('de-DE')}</td>
                        <td className="text-right text-gray-400">{fmt(c.ctr, 'percent')}</td>
                        <td className="text-right text-gray-400">{fmt(c.cpc, 'currency')}</td>
                        <td className="text-right text-gray-400">{c.leads.toLocaleString('de-DE')}</td>
                        <td className="text-right text-gray-400">{fmt(c.cpl, 'currency')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Demographic Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {[
                { title: 'Jobtitel', data: data.demographicBreakdown.jobTitle },
                { title: 'Branche', data: data.demographicBreakdown.industry },
                { title: 'Seniority', data: data.demographicBreakdown.seniority },
              ].map(({ title, data: demoData }) => (
                <div key={title} className="card">
                  <div className="card-header">
                    <h2 className="text-base font-semibold text-white">{title}</h2>
                  </div>
                  <div className="card-body space-y-3">
                    {demoData.map((item, i) => {
                      const maxClicks = Math.max(...demoData.map((d) => d.clicks));
                      const pct = (item.clicks / Math.max(maxClicks, 1)) * 100;
                      return (
                        <div key={i}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-gray-300 truncate">{item.name}</span>
                            <span className="text-gray-400 ml-2 flex-shrink-0">{item.clicks.toLocaleString('de-DE')} Klicks</span>
                          </div>
                          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
