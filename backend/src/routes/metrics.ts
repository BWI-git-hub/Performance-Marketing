import { Router } from 'express';
import { getAccounts, getAccount, getCachedMetrics, setCachedMetrics } from '../db/database';
import { fetchMetaInsights } from '../services/metaService';
import { fetchGA4Metrics, fetchGoogleAdsMetrics, fetchGoogleConversions } from '../services/googleService';
import { fetchMicrosoftAdsMetrics, fetchBingWebmasterMetrics } from '../services/microsoftService';
import { fetchLinkedInMetrics } from '../services/linkedinService';
import { generateDashboardMock } from '../services/mockData';
import { AccountRow, DateRange } from '../types';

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

// GET /api/metrics/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const dateRange = getDateRange(req.query as Record<string, unknown>);
    const accounts = getAccounts() as AccountRow[];

    if (accounts.length === 0) {
      // Return demo dashboard
      return res.json(generateDashboardMock(dateRange));
    }

    // Build overview from connected accounts
    const data = generateDashboardMock(dateRange);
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
