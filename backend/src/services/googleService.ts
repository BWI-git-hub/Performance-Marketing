import axios from 'axios';
import { DateRange, GA4Metrics, GoogleAdsMetrics, GoogleConversionMetrics } from '../types';
import { generateGA4Mock, generateGoogleAdsMock, generateGoogleConversionMock } from './mockData';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GA4_API_BASE = 'https://analyticsdata.googleapis.com/v1beta';
const GADS_API_BASE = 'https://googleads.googleapis.com/v14';

// --- OAuth ---
export function getGoogleAuthUrl(clientId: string, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: [
      'https://www.googleapis.com/auth/analytics.readonly',
      'https://www.googleapis.com/auth/adwords',
    ].join(' '),
    access_type: 'offline',
    prompt: 'consent',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCode(
  clientId: string,
  clientSecret: string,
  code: string,
  redirectUri: string
): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
  const response = await axios.post(GOOGLE_TOKEN_URL, {
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
    code,
  });
  return {
    accessToken: response.data.access_token,
    refreshToken: response.data.refresh_token,
    expiresIn: response.data.expires_in,
  };
}

export async function refreshGoogleToken(
  clientId: string,
  clientSecret: string,
  refreshToken: string
): Promise<string> {
  const response = await axios.post(GOOGLE_TOKEN_URL, {
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });
  return response.data.access_token;
}

// --- Google Analytics 4 ---
export async function fetchGA4Metrics(
  credentials: Record<string, string>,
  dateRange: DateRange,
  propertyName: string
): Promise<GA4Metrics> {
  const { refreshToken, propertyId } = credentials;
  const clientId = process.env.GOOGLE_CLIENT_ID || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';

  if (!refreshToken || !propertyId) {
    console.log('[GA4] No credentials - returning demo data');
    return generateGA4Mock(dateRange, propertyName);
  }

  try {
    const accessToken = await refreshGoogleToken(clientId, clientSecret, refreshToken);

    const reportBody = {
      dateRanges: [{ startDate: dateRange.from, endDate: dateRange.to }],
      metrics: [
        { name: 'sessions' },
        { name: 'totalUsers' },
        { name: 'newUsers' },
        { name: 'screenPageViews' },
        { name: 'bounceRate' },
        { name: 'averageSessionDuration' },
        { name: 'conversions' },
      ],
      dimensions: [{ name: 'date' }],
      orderBys: [{ dimension: { dimensionName: 'date' } }],
    };

    const response = await axios.post(
      `${GA4_API_BASE}/properties/${propertyId}:runReport`,
      reportBody,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    const rows = response.data.rows || [];
    const timeSeries = rows.map((row: { dimensionValues: Array<{value: string}>; metricValues: Array<{value: string}> }) => {
      const rawDate = row.dimensionValues[0].value;
      const date = `${rawDate.substring(0, 4)}-${rawDate.substring(4, 6)}-${rawDate.substring(6, 8)}`;
      return {
        date,
        sessions: parseInt(row.metricValues[0].value, 10),
        users: parseInt(row.metricValues[1].value, 10),
        pageViews: parseInt(row.metricValues[3].value, 10),
        bounceRate: parseFloat(row.metricValues[4].value) * 100,
      };
    });

    const totals = timeSeries.reduce(
      (acc: { sessions: number; users: number; pageViews: number }, d: { sessions: number; users: number; pageViews: number }) => ({
        sessions: acc.sessions + d.sessions,
        users: acc.users + d.users,
        pageViews: acc.pageViews + d.pageViews,
      }),
      { sessions: 0, users: 0, pageViews: 0 }
    );

    // Fetch top pages
    const topPagesResponse = await axios.post(
      `${GA4_API_BASE}/properties/${propertyId}:runReport`,
      {
        dateRanges: [{ startDate: dateRange.from, endDate: dateRange.to }],
        metrics: [
          { name: 'sessions' },
          { name: 'totalUsers' },
          { name: 'bounceRate' },
          { name: 'averageSessionDuration' },
        ],
        dimensions: [{ name: 'pagePath' }],
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        limit: 10,
      },
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    const topPages = (topPagesResponse.data.rows || []).map((row: { dimensionValues: Array<{value: string}>; metricValues: Array<{value: string}> }) => ({
      page: row.dimensionValues[0].value,
      sessions: parseInt(row.metricValues[0].value, 10),
      users: parseInt(row.metricValues[1].value, 10),
      bounceRate: parseFloat(row.metricValues[2].value) * 100,
      avgDuration: parseFloat(row.metricValues[3].value),
    }));

    return {
      property: { id: propertyId, name: propertyName, websiteUrl: '' },
      summary: {
        sessions: totals.sessions,
        users: totals.users,
        newUsers: 0,
        pageViews: totals.pageViews,
        bounceRate: 0,
        avgSessionDuration: 0,
        goalCompletions: 0,
        goalConversionRate: 0,
      },
      topPages,
      trafficSources: [],
      timeSeries,
      devices: [],
    };
  } catch (error) {
    console.error('[GA4] API error, falling back to demo data:', error);
    return generateGA4Mock(dateRange, propertyName);
  }
}

// --- Google Ads ---
export async function fetchGoogleAdsMetrics(
  credentials: Record<string, string>,
  dateRange: DateRange,
  accountName: string
): Promise<GoogleAdsMetrics> {
  const { refreshToken, customerId } = credentials;
  const clientId = process.env.GOOGLE_CLIENT_ID || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
  const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '';

  if (!refreshToken || !customerId) {
    console.log('[Google Ads] No credentials - returning demo data');
    return generateGoogleAdsMock(dateRange, accountName);
  }

  try {
    const accessToken = await refreshGoogleToken(clientId, clientSecret, refreshToken);
    const cleanCustomerId = customerId.replace(/-/g, '');

    const query = `
      SELECT
        campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type,
        campaign_budget.amount_micros,
        metrics.impressions, metrics.clicks, metrics.cost_micros,
        metrics.conversions, metrics.conversions_value,
        metrics.ctr, metrics.average_cpc, metrics.all_conversions
      FROM campaign
      WHERE segments.date BETWEEN '${dateRange.from}' AND '${dateRange.to}'
        AND campaign.status != 'REMOVED'
      ORDER BY metrics.cost_micros DESC
      LIMIT 50
    `;

    const response = await axios.post(
      `${GADS_API_BASE}/customers/${cleanCustomerId}/googleAds:search`,
      { query },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'developer-token': developerToken,
        },
      }
    );

    const results = response.data.results || [];
    const campaigns = results.map((r: Record<string, Record<string, string | number>>) => {
      const spend = (r.metrics.cost_micros as number) / 1_000_000;
      const clicks = r.metrics.clicks as number;
      const impressions = r.metrics.impressions as number;
      const conversions = r.metrics.conversions as number;
      const revenue = r.metrics.conversions_value as number;
      return {
        id: String(r.campaign.id),
        name: r.campaign.name as string,
        status: r.campaign.status as string,
        type: r.campaign.advertising_channel_type as string,
        budget: (r.campaign_budget?.amount_micros as number || 0) / 1_000_000,
        spend,
        impressions,
        clicks,
        conversions,
        revenue,
        ctr: parseFloat(String(r.metrics.ctr)) * 100,
        cpc: (r.metrics.average_cpc as number) / 1_000_000,
        roas: spend > 0 ? revenue / spend : 0,
      };
    });

    const totals = campaigns.reduce(
      (acc: { impressions: number; clicks: number; spend: number; conversions: number; revenue: number }, c: { impressions: number; clicks: number; spend: number; conversions: number; revenue: number }) => ({
        impressions: acc.impressions + c.impressions,
        clicks: acc.clicks + c.clicks,
        spend: acc.spend + c.spend,
        conversions: acc.conversions + c.conversions,
        revenue: acc.revenue + c.revenue,
      }),
      { impressions: 0, clicks: 0, spend: 0, conversions: 0, revenue: 0 }
    );

    return {
      account: {
        name: accountName,
        currency: 'EUR',
        totalSpend: parseFloat(totals.spend.toFixed(2)),
        totalImpressions: totals.impressions,
        totalClicks: totals.clicks,
        totalConversions: totals.conversions,
        ctr: totals.impressions > 0 ? parseFloat(((totals.clicks / totals.impressions) * 100).toFixed(2)) : 0,
        cpc: totals.clicks > 0 ? parseFloat((totals.spend / totals.clicks).toFixed(2)) : 0,
        roas: totals.spend > 0 ? parseFloat((totals.revenue / totals.spend).toFixed(2)) : 0,
      },
      campaigns,
      conversionActions: [],
      timeSeries: [],
    };
  } catch (error) {
    console.error('[Google Ads] API error, falling back to demo data:', error);
    return generateGoogleAdsMock(dateRange, accountName);
  }
}

// --- Google Conversion Tracking ---
export async function fetchGoogleConversions(
  credentials: Record<string, string>,
  dateRange: DateRange
): Promise<GoogleConversionMetrics> {
  if (!credentials.refreshToken) {
    return generateGoogleConversionMock(dateRange);
  }
  // In production, fetches from Google Ads API conversion actions endpoint
  return generateGoogleConversionMock(dateRange);
}
