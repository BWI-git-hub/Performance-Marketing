import axios from 'axios';
import { DateRange, LinkedInMetrics } from '../types';
import { generateLinkedInMock } from './mockData';

const LI_API_BASE = 'https://api.linkedin.com/v2';
const LI_ADS_BASE = 'https://api.linkedin.com/v2/adAnalytics';
const LI_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';

// --- OAuth ---
export function getLinkedInAuthUrl(clientId: string, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    scope: 'r_ads r_ads_reporting rw_ads',
  });
  return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
}

export async function exchangeLinkedInCode(
  clientId: string,
  clientSecret: string,
  code: string,
  redirectUri: string
): Promise<{ accessToken: string; expiresIn: number }> {
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    client_secret: clientSecret,
  });
  const response = await axios.post(LI_TOKEN_URL, params.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  return {
    accessToken: response.data.access_token,
    expiresIn: response.data.expires_in,
  };
}

// --- LinkedIn Ads ---
export async function fetchLinkedInMetrics(
  credentials: Record<string, string>,
  dateRange: DateRange,
  accountName: string
): Promise<LinkedInMetrics> {
  const { accessToken, adAccountId } = credentials;

  if (!accessToken || !adAccountId) {
    console.log('[LinkedIn] No credentials - returning demo data');
    return generateLinkedInMock(dateRange, accountName);
  }

  try {
    // Fetch campaigns
    const campaignsResponse = await axios.get(
      `${LI_API_BASE}/adCampaignsV2`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: {
          q: 'search',
          search: { account: { values: [`urn:li:sponsoredAccount:${adAccountId}`] } },
          fields: 'id,name,status,type,dailyBudget,totalBudget',
        },
      }
    );

    const campaigns = (campaignsResponse.data.elements || []).slice(0, 10);

    // Fetch analytics for date range
    const startDate = dateRange.from.split('-');
    const endDate = dateRange.to.split('-');

    const analyticsResponse = await axios.get(LI_ADS_BASE, {
      headers: { Authorization: `Bearer ${accessToken}` },
      params: {
        q: 'analytics',
        pivot: 'CAMPAIGN',
        dateRange: {
          start: { year: startDate[0], month: startDate[1], day: startDate[2] },
          end: { year: endDate[0], month: endDate[1], day: endDate[2] },
        },
        accounts: `urn:li:sponsoredAccount:${adAccountId}`,
        fields: 'impressions,clicks,costInLocalCurrency,externalWebsiteConversions,leadGenerationMailContactInfoShares',
        timeGranularity: 'DAILY',
      },
    });

    const elements = analyticsResponse.data.elements || [];
    const timeSeries = elements.map((el: {
      dateRange: { start: { year: number; month: number; day: number } };
      impressions: number;
      clicks: number;
      costInLocalCurrency: string;
      externalWebsiteConversions: number;
      leadGenerationMailContactInfoShares: number;
    }) => {
      const { year, month, day } = el.dateRange.start;
      const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const spend = parseFloat(el.costInLocalCurrency || '0');
      const clicks = el.clicks || 0;
      const impressions = el.impressions || 0;
      const conversions = el.externalWebsiteConversions || 0;
      return {
        date,
        impressions,
        clicks,
        spend,
        conversions,
        revenue: conversions * 75, // estimated value
        ctr: impressions > 0 ? parseFloat(((clicks / impressions) * 100).toFixed(2)) : 0,
        cpc: clicks > 0 ? parseFloat((spend / clicks).toFixed(2)) : 0,
        roas: 0,
      };
    });

    const totals = timeSeries.reduce(
      (acc: { impressions: number; clicks: number; spend: number; conversions: number; leads: number }, d: { impressions: number; clicks: number; spend: number; conversions: number }) => ({
        impressions: acc.impressions + d.impressions,
        clicks: acc.clicks + d.clicks,
        spend: acc.spend + d.spend,
        conversions: acc.conversions + d.conversions,
        leads: acc.leads + Math.round(d.conversions * 1.4),
      }),
      { impressions: 0, clicks: 0, spend: 0, conversions: 0, leads: 0 }
    );

    return {
      account: {
        name: accountName,
        currency: 'EUR',
        totalSpend: parseFloat(totals.spend.toFixed(2)),
        totalImpressions: totals.impressions,
        totalClicks: totals.clicks,
        totalConversions: totals.conversions,
        totalLeads: totals.leads,
        ctr: totals.impressions > 0 ? parseFloat(((totals.clicks / totals.impressions) * 100).toFixed(2)) : 0,
        cpc: totals.clicks > 0 ? parseFloat((totals.spend / totals.clicks).toFixed(2)) : 0,
        cpl: totals.leads > 0 ? parseFloat((totals.spend / totals.leads).toFixed(2)) : 0,
      },
      campaigns: campaigns.map((c: { id: string; name: string; status: string; type: string }, i: number) => ({
        id: String(c.id),
        name: c.name || `Campaign ${i + 1}`,
        status: c.status || 'ACTIVE',
        type: c.type || 'SPONSORED_CONTENT',
        budget: 0,
        spend: 0,
        impressions: 0,
        clicks: 0,
        conversions: 0,
        leads: 0,
        ctr: 0,
        cpc: 0,
        cpl: 0,
      })),
      demographicBreakdown: { jobTitle: [], industry: [], seniority: [] },
      timeSeries,
    };
  } catch (error) {
    console.error('[LinkedIn] API error, falling back to demo data:', error);
    return generateLinkedInMock(dateRange, accountName);
  }
}

export async function getLinkedInAdAccounts(accessToken: string): Promise<Array<{ id: string; name: string }>> {
  const response = await axios.get(`${LI_API_BASE}/adAccountsV2`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    params: { q: 'search', fields: 'id,name,status,currency' },
  });
  return (response.data.elements || []).map((a: { id: string; name: string }) => ({
    id: String(a.id),
    name: a.name,
  }));
}
