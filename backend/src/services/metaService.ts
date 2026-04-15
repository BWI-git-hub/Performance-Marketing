import axios from 'axios';
import { DateRange, MetaInsights } from '../types';
import { generateMetaMock } from './mockData';

const META_API_BASE = 'https://graph.facebook.com/v19.0';

export async function fetchMetaInsights(
  credentials: Record<string, string>,
  dateRange: DateRange,
  accountName: string
): Promise<MetaInsights> {
  const { accessToken, adAccountId } = credentials;

  if (!accessToken || !adAccountId) {
    console.log('[Meta] No credentials - returning demo data');
    return generateMetaMock(dateRange, accountName);
  }

  try {
    const accountId = adAccountId.startsWith('act_') ? adAccountId : `act_${adAccountId}`;

    // Fetch account-level insights
    const insightsResponse = await axios.get(`${META_API_BASE}/${accountId}/insights`, {
      params: {
        access_token: accessToken,
        time_range: JSON.stringify({ since: dateRange.from, until: dateRange.to }),
        fields: 'impressions,clicks,spend,actions,action_values,reach,frequency',
        time_increment: 1,
        level: 'account',
      },
    });

    // Fetch campaigns
    const campaignsResponse = await axios.get(`${META_API_BASE}/${accountId}/campaigns`, {
      params: {
        access_token: accessToken,
        fields: 'id,name,status,objective,daily_budget,lifetime_budget',
        limit: 50,
      },
    });

    const dailyData = insightsResponse.data.data || [];
    const campaigns = campaignsResponse.data.data || [];

    // Get campaign insights
    const campaignInsightsPromises = campaigns.slice(0, 10).map(async (campaign: { id: string; name: string; status: string; objective: string }) => {
      try {
        const res = await axios.get(`${META_API_BASE}/${campaign.id}/insights`, {
          params: {
            access_token: accessToken,
            time_range: JSON.stringify({ since: dateRange.from, until: dateRange.to }),
            fields: 'impressions,clicks,spend,actions,action_values,reach,frequency',
          },
        });
        const data = res.data.data?.[0] || {};
        const conversions = (data.actions || []).find((a: { action_type: string }) => a.action_type === 'purchase')?.value || 0;
        const revenue = (data.action_values || []).find((a: { action_type: string }) => a.action_type === 'purchase')?.value || 0;
        const spend = parseFloat(data.spend || '0');
        const clicks = parseInt(data.clicks || '0', 10);
        const impressions = parseInt(data.impressions || '0', 10);
        return {
          id: campaign.id,
          name: campaign.name,
          status: campaign.status,
          objective: campaign.objective || 'UNKNOWN',
          budget: 0,
          spend,
          impressions,
          clicks,
          conversions: parseFloat(conversions),
          revenue: parseFloat(revenue),
          ctr: impressions > 0 ? parseFloat(((clicks / impressions) * 100).toFixed(2)) : 0,
          cpc: clicks > 0 ? parseFloat((spend / clicks).toFixed(2)) : 0,
          roas: spend > 0 ? parseFloat((parseFloat(revenue) / spend).toFixed(2)) : 0,
          reach: parseInt(data.reach || '0', 10),
          frequency: parseFloat(data.frequency || '0'),
        };
      } catch {
        return null;
      }
    });

    const campaignInsights = (await Promise.all(campaignInsightsPromises)).filter(Boolean) as MetaInsights['campaigns'];

    // Build time series
    const timeSeries = dailyData.map((d: Record<string, string>) => {
      const conversions = ((d.actions || []) as Array<{ action_type: string; value: string }>).find((a) => a.action_type === 'purchase')?.value || 0;
      const revenue = ((d.action_values || []) as Array<{ action_type: string; value: string }>).find((a) => a.action_type === 'purchase')?.value || 0;
      const spend = parseFloat(d.spend || '0');
      const clicks = parseInt(d.clicks || '0', 10);
      const impressions = parseInt(d.impressions || '0', 10);
      return {
        date: d.date_start,
        impressions,
        clicks,
        spend,
        conversions: parseFloat(String(conversions)),
        revenue: parseFloat(String(revenue)),
        ctr: impressions > 0 ? parseFloat(((clicks / impressions) * 100).toFixed(2)) : 0,
        cpc: clicks > 0 ? parseFloat((spend / clicks).toFixed(2)) : 0,
        roas: spend > 0 ? parseFloat((parseFloat(String(revenue)) / spend).toFixed(2)) : 0,
      };
    });

    const totals = timeSeries.reduce(
      (acc: { impressions: number; clicks: number; spend: number; conversions: number; revenue: number }, d: { impressions: number; clicks: number; spend: number; conversions: number; revenue: number }) => ({
        impressions: acc.impressions + d.impressions,
        clicks: acc.clicks + d.clicks,
        spend: acc.spend + d.spend,
        conversions: acc.conversions + d.conversions,
        revenue: acc.revenue + d.revenue,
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
      campaigns: campaignInsights,
      timeSeries,
    };
  } catch (error) {
    console.error('[Meta] API error, falling back to demo data:', error);
    return generateMetaMock(dateRange, accountName);
  }
}

export function getMetaAuthUrl(appId: string, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri,
    scope: 'ads_read,ads_management',
    response_type: 'code',
    state,
  });
  return `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`;
}

export async function exchangeMetaCode(
  appId: string,
  appSecret: string,
  code: string,
  redirectUri: string
): Promise<{ accessToken: string; expiresIn: number }> {
  const response = await axios.get(`${META_API_BASE}/oauth/access_token`, {
    params: {
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: redirectUri,
      code,
    },
  });
  return {
    accessToken: response.data.access_token,
    expiresIn: response.data.expires_in,
  };
}

export async function getMetaAdAccounts(accessToken: string): Promise<Array<{ id: string; name: string; currency: string }>> {
  const response = await axios.get(`${META_API_BASE}/me/adaccounts`, {
    params: {
      access_token: accessToken,
      fields: 'id,name,currency,account_status',
    },
  });
  return (response.data.data || []).map((a: { id: string; name: string; currency: string }) => ({
    id: a.id,
    name: a.name,
    currency: a.currency,
  }));
}
