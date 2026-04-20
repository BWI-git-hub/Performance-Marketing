import { Router } from 'express';
import { getAccounts, getAccount, getCachedMetrics, setCachedMetrics } from '../db/database';
import { fetchMetaInsights } from '../services/metaService';
import { fetchGA4Metrics, fetchGoogleAdsMetrics, fetchGoogleConversions } from '../services/googleService';
import { fetchMicrosoftAdsMetrics, fetchBingWebmasterMetrics } from '../services/microsoftService';
import { fetchLinkedInMetrics } from '../services/linkedinService';
import { generateDashboardMock, generateDateRange } from '../services/mockData';
import {
  AccountRow,
  DateRange,
  DashboardOverview,
  Platform,
  CommonMetrics,
} from '../types';

const router = Router();

function getDateRange(query: Record<string, unknown>): DateRange {
  const { from, to } = query;
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  return {
    from: typeof from === 'string' ? from : thirtyDaysAgo,
    to: typeof to === 'string' ? to : today,
  };
}

const SOURCE_LABELS: Record<Platform, string> = {
  meta: 'Meta Ads',
  google_analytics: 'Google Analytics 4',
  google_ads: 'Google Ads',
  microsoft_ads: 'Microsoft Ads',
  bing_webmaster: 'Bing Webmaster',
  linkedin: 'LinkedIn Ads',
  google_conversion: 'Google Conversion',
};

const SOURCE_CREDENTIAL_CHECKS: Partial<Record<Platform, string[]>> = {
  meta: ['accessToken', 'adAccountId'],
  google_analytics: ['refreshToken', 'propertyId'],
  google_ads: ['refreshToken', 'customerId'],
  microsoft_ads: ['refreshToken', 'accountId'],
  bing_webmaster: ['apiKey', 'siteUrl'],
  linkedin: ['accessToken', 'adAccountId'],
  google_conversion: ['refreshToken'],
};

const SOURCE_LIVE_READY: Partial<Record<Platform, boolean>> = {
  meta: true,
  google_analytics: true,
  google_ads: true,
  microsoft_ads: false,
  bing_webmaster: true,
  linkedin: false,
  google_conversion: false,
};

function parseCredentials(rawCredentials: string): Record<string, string> {
  try {
    return JSON.parse(rawCredentials || '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

function hasRequiredCredentials(platform: Platform, credentials: Record<string, string>): boolean {
  const requiredFields = SOURCE_CREDENTIAL_CHECKS[platform] || [];
  return requiredFields.every((field) => {
    const value = credentials[field];
    return typeof value === 'string' && value.trim().length > 0 && !value.includes('*');
  });
}

function addSpendSeries(
  spendByDate: Record<string, { meta: number; google_ads: number; microsoft_ads: number; linkedin: number }>,
  platform: 'meta' | 'google_ads' | 'microsoft_ads' | 'linkedin',
  timeSeries: CommonMetrics[]
) {
  for (const point of timeSeries) {
    if (!spendByDate[point.date]) continue;
    spendByDate[point.date][platform] += point.spend || 0;
  }
}

function asPlatform(platform: string): Platform | null {
  const all: Platform[] = [
    'meta',
    'google_analytics',
    'google_ads',
    'microsoft_ads',
    'bing_webmaster',
    'linkedin',
    'google_conversion',
  ];
  return all.includes(platform as Platform) ? (platform as Platform) : null;
}

async function getOrFetchAccountMetrics<T>(
  accountId: number,
  dateRange: DateRange,
  metricType: string,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = getCachedMetrics(accountId, dateRange.from, dateRange.to, metricType) as T | null;
  if (cached) return cached;
  const data = await fetcher();
  setCachedMetrics(accountId, dateRange.from, dateRange.to, metricType, data);
  return data;
}

// GET /api/metrics/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const dateRange = getDateRange(req.query as Record<string, unknown>);
    const accounts = (getAccounts() as AccountRow[]).filter((row) => row.is_active === 1);
    const sourcePlatforms: Platform[] = [
      'meta',
      'google_analytics',
      'google_ads',
      'microsoft_ads',
      'bing_webmaster',
    ];

    if (accounts.length === 0) {
      // Return demo dashboard
      return res.json(generateDashboardMock(dateRange));
    }

    const dates = generateDateRange(dateRange.from, dateRange.to);
    const spendByDate: Record<string, { meta: number; google_ads: number; microsoft_ads: number; linkedin: number }> = {};
    for (const date of dates) {
      spendByDate[date] = { meta: 0, google_ads: 0, microsoft_ads: 0, linkedin: 0 };
    }

    const platformBreakdownMap: Record<'meta' | 'google_ads' | 'microsoft_ads' | 'linkedin', {
      platform: 'meta' | 'google_ads' | 'microsoft_ads' | 'linkedin';
      label: string;
      spend: number;
      impressions: number;
      clicks: number;
      conversions: number;
      revenue: number;
      color: string;
    }> = {
      meta: {
        platform: 'meta',
        label: 'Meta Ads',
        spend: 0,
        impressions: 0,
        clicks: 0,
        conversions: 0,
        revenue: 0,
        color: '#1877F2',
      },
      google_ads: {
        platform: 'google_ads',
        label: 'Google Ads',
        spend: 0,
        impressions: 0,
        clicks: 0,
        conversions: 0,
        revenue: 0,
        color: '#EA4335',
      },
      microsoft_ads: {
        platform: 'microsoft_ads',
        label: 'Microsoft Ads',
        spend: 0,
        impressions: 0,
        clicks: 0,
        conversions: 0,
        revenue: 0,
        color: '#00A4EF',
      },
      linkedin: {
        platform: 'linkedin',
        label: 'LinkedIn Ads',
        spend: 0,
        impressions: 0,
        clicks: 0,
        conversions: 0,
        revenue: 0,
        color: '#0A66C2',
      },
    };

    const sourceCounters = new Map<Platform, { connected: number; live: number; demo: number; errors: number }>();
    for (const platform of sourcePlatforms) {
      sourceCounters.set(platform, { connected: 0, live: 0, demo: 0, errors: 0 });
    }

    const webMetrics = {
      ga4Sessions: 0,
      ga4Users: 0,
      ga4PageViews: 0,
      ga4GoalCompletions: 0,
      bingOrganicClicks: 0,
      bingOrganicImpressions: 0,
      bingOrganicCTR: 0,
    };

    for (const row of accounts) {
      const platform = asPlatform(row.platform);
      if (!platform) continue;

      const credentials = parseCredentials(row.credentials);
      const isCredentialComplete = hasRequiredCredentials(platform, credentials);
      const isLiveReady = SOURCE_LIVE_READY[platform] === true;
      const isLiveAccount = isCredentialComplete && isLiveReady;
      const sourceCounter = sourceCounters.get(platform);
      if (sourceCounter) {
        sourceCounter.connected += 1;
        if (isLiveAccount) sourceCounter.live += 1;
        else sourceCounter.demo += 1;
      }

      try {
        if (platform === 'meta') {
          const data = await getOrFetchAccountMetrics(row.id, dateRange, 'meta_insights', () =>
            fetchMetaInsights(credentials, dateRange, row.name)
          );
          platformBreakdownMap.meta.spend += data.account.totalSpend;
          platformBreakdownMap.meta.impressions += data.account.totalImpressions;
          platformBreakdownMap.meta.clicks += data.account.totalClicks;
          platformBreakdownMap.meta.conversions += data.account.totalConversions;
          platformBreakdownMap.meta.revenue += data.timeSeries.reduce((sum, point) => sum + (point.revenue || 0), 0);
          addSpendSeries(spendByDate, 'meta', data.timeSeries);
        } else if (platform === 'google_ads') {
          const data = await getOrFetchAccountMetrics(row.id, dateRange, 'google_ads_metrics', () =>
            fetchGoogleAdsMetrics(credentials, dateRange, row.name)
          );
          platformBreakdownMap.google_ads.spend += data.account.totalSpend;
          platformBreakdownMap.google_ads.impressions += data.account.totalImpressions;
          platformBreakdownMap.google_ads.clicks += data.account.totalClicks;
          platformBreakdownMap.google_ads.conversions += data.account.totalConversions;
          platformBreakdownMap.google_ads.revenue += data.campaigns.reduce((sum, campaign) => sum + campaign.revenue, 0);
          addSpendSeries(spendByDate, 'google_ads', data.timeSeries);
        } else if (platform === 'microsoft_ads') {
          const data = await getOrFetchAccountMetrics(row.id, dateRange, 'ms_ads_metrics', () =>
            fetchMicrosoftAdsMetrics(credentials, dateRange, row.name)
          );
          platformBreakdownMap.microsoft_ads.spend += data.account.totalSpend;
          platformBreakdownMap.microsoft_ads.impressions += data.account.totalImpressions;
          platformBreakdownMap.microsoft_ads.clicks += data.account.totalClicks;
          platformBreakdownMap.microsoft_ads.conversions += data.account.totalConversions;
          platformBreakdownMap.microsoft_ads.revenue += data.campaigns.reduce((sum, campaign) => sum + campaign.revenue, 0);
          addSpendSeries(spendByDate, 'microsoft_ads', data.timeSeries);
        } else if (platform === 'linkedin') {
          const data = await getOrFetchAccountMetrics(row.id, dateRange, 'linkedin_metrics', () =>
            fetchLinkedInMetrics(credentials, dateRange, row.name)
          );
          platformBreakdownMap.linkedin.spend += data.account.totalSpend;
          platformBreakdownMap.linkedin.impressions += data.account.totalImpressions;
          platformBreakdownMap.linkedin.clicks += data.account.totalClicks;
          platformBreakdownMap.linkedin.conversions += data.account.totalConversions;
          platformBreakdownMap.linkedin.revenue += data.timeSeries.reduce((sum, point) => sum + (point.revenue || 0), 0);
          addSpendSeries(spendByDate, 'linkedin', data.timeSeries);
        } else if (platform === 'google_analytics') {
          const data = await getOrFetchAccountMetrics(row.id, dateRange, 'ga4_metrics', () =>
            fetchGA4Metrics(credentials, dateRange, row.name)
          );
          webMetrics.ga4Sessions += data.summary.sessions;
          webMetrics.ga4Users += data.summary.users;
          webMetrics.ga4PageViews += data.summary.pageViews;
          webMetrics.ga4GoalCompletions += data.summary.goalCompletions;
        } else if (platform === 'bing_webmaster') {
          const data = await getOrFetchAccountMetrics(row.id, dateRange, 'bing_metrics', () =>
            fetchBingWebmasterMetrics(credentials, dateRange)
          );
          webMetrics.bingOrganicClicks += data.summary.totalClicks;
          webMetrics.bingOrganicImpressions += data.summary.totalImpressions;
        }
      } catch (error) {
        if (sourceCounter) sourceCounter.errors += 1;
        console.error(`[Dashboard aggregation] Failed for ${platform}:${row.id}`, error);
      }
    }

    webMetrics.bingOrganicCTR = webMetrics.bingOrganicImpressions > 0
      ? parseFloat(((webMetrics.bingOrganicClicks / webMetrics.bingOrganicImpressions) * 100).toFixed(2))
      : 0;

    const platformBreakdown = Object.values(platformBreakdownMap).filter((item) => item.spend > 0 || item.clicks > 0);
    const totalSpend = platformBreakdown.reduce((sum, p) => sum + p.spend, 0);
    const totalImpressions = platformBreakdown.reduce((sum, p) => sum + p.impressions, 0);
    const totalClicks = platformBreakdown.reduce((sum, p) => sum + p.clicks, 0);
    const totalConversions = platformBreakdown.reduce((sum, p) => sum + p.conversions, 0);
    const totalRevenue = platformBreakdown.reduce((sum, p) => sum + p.revenue, 0);

    const sourceStatus: DashboardOverview['sourceStatus'] = sourcePlatforms.map((platform) => {
      const counters = sourceCounters.get(platform) || { connected: 0, live: 0, demo: 0, errors: 0 };
      let mode: DashboardOverview['sourceStatus'][number]['mode'] = 'disconnected';
      if (counters.connected > 0) {
        if (counters.live === counters.connected) mode = 'live';
        else if (counters.live > 0) mode = 'mixed';
        else mode = 'demo';
      }

      let message = 'No account connected yet.';
      if (mode === 'live') {
        message = `${counters.live}/${counters.connected} account(s) using live API data`;
      } else if (mode === 'mixed') {
        message = `${counters.live} live / ${counters.demo} demo account(s)`;
      } else if (mode === 'demo') {
        message = SOURCE_LIVE_READY[platform] === false
          ? 'Connector currently uses demo fallback while live API integration is finalized.'
          : 'Credentials incomplete. Demo fallback is active.';
      }
      if (counters.errors > 0) {
        message = `${message} ${counters.errors} sync error(s) occurred.`;
      }

      return {
        platform,
        label: SOURCE_LABELS[platform],
        mode,
        connectedAccounts: counters.connected,
        liveAccounts: counters.live,
        demoAccounts: counters.demo,
        lastSync: new Date().toISOString(),
        message,
      };
    });

    const connectedStatuses = sourceStatus.filter((item) => item.connectedAccounts > 0);
    let dataMode: DashboardOverview['dataMode'] = 'demo';
    if (connectedStatuses.length > 0) {
      if (connectedStatuses.every((item) => item.mode === 'live')) dataMode = 'live';
      else if (connectedStatuses.some((item) => item.mode === 'live')) dataMode = 'mixed';
    }

    const data: DashboardOverview = {
      totalSpend: parseFloat(totalSpend.toFixed(2)),
      totalImpressions,
      totalClicks,
      totalConversions,
      totalRevenue: parseFloat(totalRevenue.toFixed(2)),
      avgCTR: totalImpressions > 0 ? parseFloat(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0,
      avgCPC: totalClicks > 0 ? parseFloat((totalSpend / totalClicks).toFixed(2)) : 0,
      avgROAS: totalSpend > 0 ? parseFloat((totalRevenue / totalSpend).toFixed(2)) : 0,
      dataMode,
      webMetrics,
      sourceStatus,
      platformBreakdown,
      spendTimeSeries: dates.map((date) => ({
        date,
        meta: parseFloat(spendByDate[date].meta.toFixed(2)),
        google_ads: parseFloat(spendByDate[date].google_ads.toFixed(2)),
        microsoft_ads: parseFloat(spendByDate[date].microsoft_ads.toFixed(2)),
        linkedin: parseFloat(spendByDate[date].linkedin.toFixed(2)),
      })),
    };

    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// GET /api/metrics/meta/:accountId
router.get('/meta/:accountId', async (req, res, next) => {
  try {
    const dateRange = getDateRange(req.query as Record<string, unknown>);
    const accountId = parseInt(req.params.accountId, 10);

    if (isNaN(accountId)) {
      // Return demo data for demo mode
      const { fetchMetaInsights: fi } = await import('../services/metaService');
      const data = await fi({}, dateRange, 'Demo Meta Account');
      return res.json(data);
    }

    const row = getAccount(accountId) as AccountRow | undefined;
    if (!row) return res.status(404).json({ error: 'Account not found' });

    const cached = getCachedMetrics(accountId, dateRange.from, dateRange.to, 'meta_insights');
    if (cached) return res.json(cached);

    const credentials = JSON.parse(row.credentials || '{}') as Record<string, string>;
    const data = await fetchMetaInsights(credentials, dateRange, row.name);
    setCachedMetrics(accountId, dateRange.from, dateRange.to, 'meta_insights', data);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// GET /api/metrics/google-analytics/:accountId
router.get('/google-analytics/:accountId', async (req, res, next) => {
  try {
    const dateRange = getDateRange(req.query as Record<string, unknown>);
    const accountId = parseInt(req.params.accountId, 10);

    if (isNaN(accountId)) {
      const data = await fetchGA4Metrics({}, dateRange, 'Demo Website');
      return res.json(data);
    }

    const row = getAccount(accountId) as AccountRow | undefined;
    if (!row) return res.status(404).json({ error: 'Account not found' });

    const cached = getCachedMetrics(accountId, dateRange.from, dateRange.to, 'ga4_metrics');
    if (cached) return res.json(cached);

    const credentials = JSON.parse(row.credentials || '{}') as Record<string, string>;
    const data = await fetchGA4Metrics(credentials, dateRange, row.name);
    setCachedMetrics(accountId, dateRange.from, dateRange.to, 'ga4_metrics', data);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// GET /api/metrics/google-ads/:accountId
router.get('/google-ads/:accountId', async (req, res, next) => {
  try {
    const dateRange = getDateRange(req.query as Record<string, unknown>);
    const accountId = parseInt(req.params.accountId, 10);

    if (isNaN(accountId)) {
      const data = await fetchGoogleAdsMetrics({}, dateRange, 'Demo Google Ads');
      return res.json(data);
    }

    const row = getAccount(accountId) as AccountRow | undefined;
    if (!row) return res.status(404).json({ error: 'Account not found' });

    const cached = getCachedMetrics(accountId, dateRange.from, dateRange.to, 'google_ads_metrics');
    if (cached) return res.json(cached);

    const credentials = JSON.parse(row.credentials || '{}') as Record<string, string>;
    const data = await fetchGoogleAdsMetrics(credentials, dateRange, row.name);
    setCachedMetrics(accountId, dateRange.from, dateRange.to, 'google_ads_metrics', data);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// GET /api/metrics/microsoft-ads/:accountId
router.get('/microsoft-ads/:accountId', async (req, res, next) => {
  try {
    const dateRange = getDateRange(req.query as Record<string, unknown>);
    const accountId = parseInt(req.params.accountId, 10);

    if (isNaN(accountId)) {
      const data = await fetchMicrosoftAdsMetrics({}, dateRange, 'Demo Microsoft Ads');
      return res.json(data);
    }

    const row = getAccount(accountId) as AccountRow | undefined;
    if (!row) return res.status(404).json({ error: 'Account not found' });

    const cached = getCachedMetrics(accountId, dateRange.from, dateRange.to, 'ms_ads_metrics');
    if (cached) return res.json(cached);

    const credentials = JSON.parse(row.credentials || '{}') as Record<string, string>;
    const data = await fetchMicrosoftAdsMetrics(credentials, dateRange, row.name);
    setCachedMetrics(accountId, dateRange.from, dateRange.to, 'ms_ads_metrics', data);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// GET /api/metrics/bing-webmaster/:accountId
router.get('/bing-webmaster/:accountId', async (req, res, next) => {
  try {
    const dateRange = getDateRange(req.query as Record<string, unknown>);
    const accountId = parseInt(req.params.accountId, 10);

    if (isNaN(accountId)) {
      const data = await fetchBingWebmasterMetrics({}, dateRange);
      return res.json(data);
    }

    const row = getAccount(accountId) as AccountRow | undefined;
    if (!row) return res.status(404).json({ error: 'Account not found' });

    const cached = getCachedMetrics(accountId, dateRange.from, dateRange.to, 'bing_metrics');
    if (cached) return res.json(cached);

    const credentials = JSON.parse(row.credentials || '{}') as Record<string, string>;
    const data = await fetchBingWebmasterMetrics(credentials, dateRange);
    setCachedMetrics(accountId, dateRange.from, dateRange.to, 'bing_metrics', data);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// GET /api/metrics/linkedin/:accountId
router.get('/linkedin/:accountId', async (req, res, next) => {
  try {
    const dateRange = getDateRange(req.query as Record<string, unknown>);
    const accountId = parseInt(req.params.accountId, 10);

    if (isNaN(accountId)) {
      const data = await fetchLinkedInMetrics({}, dateRange, 'Demo LinkedIn Account');
      return res.json(data);
    }

    const row = getAccount(accountId) as AccountRow | undefined;
    if (!row) return res.status(404).json({ error: 'Account not found' });

    const cached = getCachedMetrics(accountId, dateRange.from, dateRange.to, 'linkedin_metrics');
    if (cached) return res.json(cached);

    const credentials = JSON.parse(row.credentials || '{}') as Record<string, string>;
    const data = await fetchLinkedInMetrics(credentials, dateRange, row.name);
    setCachedMetrics(accountId, dateRange.from, dateRange.to, 'linkedin_metrics', data);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// GET /api/metrics/google-conversion/:accountId
router.get('/google-conversion/:accountId', async (req, res, next) => {
  try {
    const dateRange = getDateRange(req.query as Record<string, unknown>);
    const accountId = parseInt(req.params.accountId, 10);

    if (isNaN(accountId)) {
      const data = await fetchGoogleConversions({}, dateRange);
      return res.json(data);
    }

    const row = getAccount(accountId) as AccountRow | undefined;
    if (!row) return res.status(404).json({ error: 'Account not found' });

    const cached = getCachedMetrics(accountId, dateRange.from, dateRange.to, 'g_conversion_metrics');
    if (cached) return res.json(cached);

    const credentials = JSON.parse(row.credentials || '{}') as Record<string, string>;
    const data = await fetchGoogleConversions(credentials, dateRange);
    setCachedMetrics(accountId, dateRange.from, dateRange.to, 'g_conversion_metrics', data);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

export default router;
