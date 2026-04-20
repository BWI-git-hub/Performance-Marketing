export type Platform =
  | 'meta'
  | 'google_analytics'
  | 'google_ads'
  | 'microsoft_ads'
  | 'bing_webmaster'
  | 'linkedin'
  | 'google_conversion';

export interface DateRange {
  from: string;
  to: string;
}

export interface Account {
  id: number;
  platform: Platform;
  name: string;
  externalId: string;
  credentials: Record<string, string>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommonMetrics {
  date: string;
  impressions: number;
  clicks: number;
  spend?: number;
  conversions?: number;
  revenue?: number;
  ctr?: number;
  cpc?: number;
  roas?: number;
  [key: string]: string | number | undefined;
}

// --- Dashboard Overview ---
export interface DashboardOverview {
  totalSpend: number;
  totalImpressions: number;
  totalClicks: number;
  totalConversions: number;
  totalRevenue: number;
  avgCTR: number;
  avgCPC: number;
  avgROAS: number;
  dataMode: 'live' | 'mixed' | 'demo';
  webMetrics: {
    ga4Sessions: number;
    ga4Users: number;
    ga4PageViews: number;
    ga4GoalCompletions: number;
    bingOrganicClicks: number;
    bingOrganicImpressions: number;
    bingOrganicCTR: number;
  };
  sourceStatus: Array<{
    platform: Platform;
    label: string;
    mode: 'live' | 'mixed' | 'demo' | 'disconnected';
    connectedAccounts: number;
    liveAccounts: number;
    demoAccounts: number;
    lastSync: string;
    message: string;
  }>;
  platformBreakdown: Array<{
    platform: Platform;
    label: string;
    spend: number;
    impressions: number;
    clicks: number;
    conversions: number;
    revenue: number;
    color: string;
  }>;
  spendTimeSeries: Array<{
    date: string;
    meta?: number;
    google_ads?: number;
    microsoft_ads?: number;
    linkedin?: number;
  }>;
}

// --- Meta ---
export interface MetaCampaign {
  id: string;
  name: string;
  status: string;
  objective: string;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  ctr: number;
  cpc: number;
  roas: number;
  reach: number;
  frequency: number;
}

export interface MetaInsights {
  account: {
    name: string;
    currency: string;
    totalSpend: number;
    totalImpressions: number;
    totalClicks: number;
    totalConversions: number;
    ctr: number;
    cpc: number;
    roas: number;
  };
  campaigns: MetaCampaign[];
  timeSeries: CommonMetrics[];
}

// --- Google Analytics 4 ---
export interface GA4Metrics {
  property: { id: string; name: string; websiteUrl: string };
  summary: {
    sessions: number;
    users: number;
    newUsers: number;
    pageViews: number;
    bounceRate: number;
    avgSessionDuration: number;
    goalCompletions: number;
    goalConversionRate: number;
  };
  topPages: Array<{
    page: string;
    sessions: number;
    users: number;
    bounceRate: number;
    avgDuration: number;
  }>;
  trafficSources: Array<{
    source: string;
    medium: string;
    sessions: number;
    conversions: number;
  }>;
  timeSeries: Array<{
    date: string;
    sessions: number;
    users: number;
    pageViews: number;
    bounceRate: number;
  }>;
  devices: Array<{ device: string; sessions: number; percentage: number }>;
}

// --- Google Ads ---
export interface GoogleAdsCampaign {
  id: string;
  name: string;
  status: string;
  type: string;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  ctr: number;
  cpc: number;
  roas: number;
  qualityScore?: number;
}

export interface GoogleAdsMetrics {
  account: {
    name: string;
    currency: string;
    totalSpend: number;
    totalImpressions: number;
    totalClicks: number;
    totalConversions: number;
    ctr: number;
    cpc: number;
    roas: number;
  };
  campaigns: GoogleAdsCampaign[];
  conversionActions: Array<{
    name: string;
    conversions: number;
    value: number;
    conversionRate: number;
    allConversions: number;
  }>;
  timeSeries: CommonMetrics[];
}

// --- Microsoft Ads ---
export interface MicrosoftAdsCampaign {
  id: string;
  name: string;
  status: string;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  ctr: number;
  cpc: number;
  roas: number;
}

export interface MicrosoftAdsMetrics {
  account: {
    name: string;
    currency: string;
    totalSpend: number;
    totalImpressions: number;
    totalClicks: number;
    totalConversions: number;
    ctr: number;
    cpc: number;
    roas: number;
  };
  campaigns: MicrosoftAdsCampaign[];
  timeSeries: CommonMetrics[];
}

// --- LinkedIn ---
export interface LinkedInCampaign {
  id: string;
  name: string;
  status: string;
  type: string;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  leads: number;
  ctr: number;
  cpc: number;
  cpl: number;
}

export interface LinkedInMetrics {
  account: {
    name: string;
    currency: string;
    totalSpend: number;
    totalImpressions: number;
    totalClicks: number;
    totalConversions: number;
    totalLeads: number;
    ctr: number;
    cpc: number;
    cpl: number;
  };
  campaigns: LinkedInCampaign[];
  demographicBreakdown: {
    jobTitle: Array<{ name: string; clicks: number; impressions: number }>;
    industry: Array<{ name: string; clicks: number; impressions: number }>;
    seniority: Array<{ name: string; clicks: number; impressions: number }>;
  };
  timeSeries: CommonMetrics[];
}

// --- Bing Webmaster ---
export interface BingWebmasterMetrics {
  summary: {
    totalClicks: number;
    totalImpressions: number;
    avgPosition: number;
    avgCTR: number;
  };
  topPages: Array<{
    url: string;
    clicks: number;
    impressions: number;
    avgPosition: number;
    ctr: number;
  }>;
  topQueries: Array<{
    query: string;
    clicks: number;
    impressions: number;
    avgPosition: number;
    ctr: number;
  }>;
  timeSeries: Array<{
    date: string;
    clicks: number;
    impressions: number;
    avgPosition: number;
    ctr: number;
  }>;
}

// --- Google Conversion ---
export interface ConversionAction {
  id: string;
  name: string;
  category: string;
  type: string;
  value: number;
  conversions: number;
  conversionRate: number;
  allConversions: number;
  viewThroughConversions: number;
  status: string;
}

export interface GoogleConversionMetrics {
  summary: {
    totalConversions: number;
    totalValue: number;
    avgConversionValue: number;
    conversionRate: number;
  };
  conversionActions: ConversionAction[];
  timeSeries: Array<{
    date: string;
    conversions: number;
    value: number;
    conversionRate: number;
  }>;
  attributionModel: string;
}

// --- Platform config ---
export const PLATFORM_CONFIG: Record<Platform, {
  label: string;
  color: string;
  bgColor: string;
  textColor: string;
  icon: string;
}> = {
  meta: { label: 'Meta Ads', color: '#1877F2', bgColor: '#e8f0fe', textColor: '#1877F2', icon: 'Meta' },
  google_analytics: { label: 'Google Analytics', color: '#EA4335', bgColor: '#fce8e6', textColor: '#EA4335', icon: 'GA4' },
  google_ads: { label: 'Google Ads', color: '#FBBC04', bgColor: '#fef9e7', textColor: '#b45309', icon: 'Ads' },
  google_conversion: { label: 'Google Conversions', color: '#34A853', bgColor: '#e8f5e9', textColor: '#34A853', icon: 'Conv' },
  microsoft_ads: { label: 'Microsoft Ads', color: '#00A4EF', bgColor: '#e3f5ff', textColor: '#0078d4', icon: 'MSFT' },
  bing_webmaster: { label: 'Bing Webmaster', color: '#008373', bgColor: '#e0f5f3', textColor: '#005f52', icon: 'Bing' },
  linkedin: { label: 'LinkedIn Ads', color: '#0A66C2', bgColor: '#e7f0f9', textColor: '#0A66C2', icon: 'LI' },
};
