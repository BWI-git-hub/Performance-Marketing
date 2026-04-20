/**
 * Realistic mock data generator for demo mode.
 * Used when API credentials are not yet configured.
 */

import { DateRange } from '../types';

// Generate dates between two date strings
export function generateDateRange(from: string, to: string): string[] {
  const dates: string[] = [];
  const start = new Date(from);
  const end = new Date(to);
  const current = new Date(start);
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

// Deterministic random based on seed (so same date always gives same values)
function seededRand(seed: number): number {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

function randBetween(min: number, max: number, seed: number): number {
  return Math.round(min + seededRand(seed) * (max - min));
}

function randFloat(min: number, max: number, seed: number, decimals = 2): number {
  const val = min + seededRand(seed) * (max - min);
  return parseFloat(val.toFixed(decimals));
}

// Convert date string to numeric seed
function dateSeed(date: string, offset = 0): number {
  return date.split('-').join('').length > 0
    ? parseInt(date.replace(/-/g, ''), 10) + offset
    : offset;
}

// --- Meta Mock Data ---
export function generateMetaMock(dateRange: DateRange, accountName = 'Mein Meta Account') {
  const dates = generateDateRange(dateRange.from, dateRange.to);
  const days = dates.length;

  const timeSeries = dates.map((date, i) => {
    const seed = dateSeed(date, 1);
    const impressions = randBetween(8000, 25000, seed);
    const clicks = randBetween(200, 800, seed + 1);
    const spend = randFloat(150, 600, seed + 2);
    const conversions = randBetween(5, 40, seed + 3);
    const revenue = randFloat(conversions * 30, conversions * 80, seed + 4);
    return {
      date,
      impressions,
      clicks,
      spend,
      conversions,
      revenue,
      ctr: parseFloat(((clicks / impressions) * 100).toFixed(2)),
      cpc: parseFloat((spend / clicks).toFixed(2)),
      roas: parseFloat((revenue / spend).toFixed(2)),
    };
  });

  const totals = timeSeries.reduce(
    (acc, d) => ({
      impressions: acc.impressions + d.impressions,
      clicks: acc.clicks + d.clicks,
      spend: acc.spend + d.spend,
      conversions: acc.conversions + d.conversions,
      revenue: acc.revenue + d.revenue,
    }),
    { impressions: 0, clicks: 0, spend: 0, conversions: 0, revenue: 0 }
  );

  const campaigns = [
    { name: 'Brand Awareness Q1', objective: 'BRAND_AWARENESS', budget: days * 80 },
    { name: 'Retargeting - Warme Zielgruppe', objective: 'CONVERSIONS', budget: days * 120 },
    { name: 'Lookalike - DE AT CH', objective: 'CONVERSIONS', budget: days * 100 },
    { name: 'Lead Generation - B2B', objective: 'LEAD_GENERATION', budget: days * 60 },
    { name: 'Dynamic Product Ads', objective: 'PRODUCT_CATALOG_SALES', budget: days * 90 },
  ].map((c, i) => {
    const seed = i * 1000 + 42;
    const share = randFloat(0.1, 0.35, seed);
    const spend = parseFloat((totals.spend * share).toFixed(2));
    const impressions = Math.round(totals.impressions * share);
    const clicks = Math.round(totals.clicks * share);
    const conversions = Math.round(totals.conversions * share);
    const revenue = parseFloat((totals.revenue * share).toFixed(2));
    return {
      id: `campaign_${i + 1}`,
      name: c.name,
      status: i === 1 ? 'PAUSED' : 'ACTIVE',
      objective: c.objective,
      budget: c.budget,
      spend,
      impressions,
      clicks,
      conversions,
      revenue,
      ctr: parseFloat(((clicks / Math.max(impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((spend / Math.max(clicks, 1)).toFixed(2)),
      roas: parseFloat((revenue / Math.max(spend, 1)).toFixed(2)),
      reach: Math.round(impressions * 0.7),
      frequency: randFloat(1.2, 3.5, seed + 1),
    };
  });

  return {
    account: {
      name: accountName,
      currency: 'EUR',
      totalSpend: parseFloat(totals.spend.toFixed(2)),
      totalImpressions: totals.impressions,
      totalClicks: totals.clicks,
      totalConversions: totals.conversions,
      ctr: parseFloat(((totals.clicks / Math.max(totals.impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((totals.spend / Math.max(totals.clicks, 1)).toFixed(2)),
      roas: parseFloat((totals.revenue / Math.max(totals.spend, 1)).toFixed(2)),
    },
    campaigns,
    timeSeries,
  };
}

// --- Google Analytics 4 Mock Data ---
export function generateGA4Mock(dateRange: DateRange, propertyName = 'Website DE') {
  const dates = generateDateRange(dateRange.from, dateRange.to);

  const timeSeries = dates.map((date) => {
    const seed = dateSeed(date, 10);
    const sessions = randBetween(500, 3000, seed);
    const users = Math.round(sessions * randFloat(0.6, 0.9, seed + 1));
    const pageViews = Math.round(sessions * randFloat(1.8, 4.5, seed + 2));
    return {
      date,
      sessions,
      users,
      pageViews,
      bounceRate: randFloat(35, 65, seed + 3),
    };
  });

  const totals = timeSeries.reduce(
    (acc, d) => ({
      sessions: acc.sessions + d.sessions,
      users: acc.users + d.users,
      pageViews: acc.pageViews + d.pageViews,
    }),
    { sessions: 0, users: 0, pageViews: 0 }
  );

  return {
    property: {
      id: 'GA4-DEMO-001',
      name: propertyName,
      websiteUrl: 'https://beispiel.de',
    },
    summary: {
      sessions: totals.sessions,
      users: totals.users,
      newUsers: Math.round(totals.users * 0.65),
      pageViews: totals.pageViews,
      bounceRate: 48.3,
      avgSessionDuration: 187,
      goalCompletions: Math.round(totals.sessions * 0.032),
      goalConversionRate: 3.2,
    },
    topPages: [
      { page: '/startseite', sessions: Math.round(totals.sessions * 0.28), users: Math.round(totals.users * 0.3), bounceRate: 42.1, avgDuration: 95 },
      { page: '/produkte', sessions: Math.round(totals.sessions * 0.18), users: Math.round(totals.users * 0.19), bounceRate: 38.7, avgDuration: 215 },
      { page: '/ueber-uns', sessions: Math.round(totals.sessions * 0.09), users: Math.round(totals.users * 0.09), bounceRate: 55.2, avgDuration: 145 },
      { page: '/kontakt', sessions: Math.round(totals.sessions * 0.07), users: Math.round(totals.users * 0.07), bounceRate: 31.8, avgDuration: 120 },
      { page: '/blog', sessions: Math.round(totals.sessions * 0.12), users: Math.round(totals.users * 0.13), bounceRate: 62.4, avgDuration: 340 },
    ],
    trafficSources: [
      { source: 'google', medium: 'cpc', sessions: Math.round(totals.sessions * 0.32), conversions: Math.round(totals.sessions * 0.012) },
      { source: 'google', medium: 'organic', sessions: Math.round(totals.sessions * 0.28), conversions: Math.round(totals.sessions * 0.008) },
      { source: 'facebook', medium: 'cpc', sessions: Math.round(totals.sessions * 0.15), conversions: Math.round(totals.sessions * 0.009) },
      { source: 'direct', medium: '(none)', sessions: Math.round(totals.sessions * 0.12), conversions: Math.round(totals.sessions * 0.007) },
      { source: 'linkedin', medium: 'cpc', sessions: Math.round(totals.sessions * 0.08), conversions: Math.round(totals.sessions * 0.011) },
      { source: 'email', medium: 'newsletter', sessions: Math.round(totals.sessions * 0.05), conversions: Math.round(totals.sessions * 0.015) },
    ],
    timeSeries,
    devices: [
      { device: 'Mobile', sessions: Math.round(totals.sessions * 0.58), percentage: 58 },
      { device: 'Desktop', sessions: Math.round(totals.sessions * 0.34), percentage: 34 },
      { device: 'Tablet', sessions: Math.round(totals.sessions * 0.08), percentage: 8 },
    ],
  };
}

// --- Google Ads Mock Data ---
export function generateGoogleAdsMock(dateRange: DateRange, accountName = 'Google Ads Account') {
  const dates = generateDateRange(dateRange.from, dateRange.to);
  const days = dates.length;

  const timeSeries = dates.map((date) => {
    const seed = dateSeed(date, 20);
    const impressions = randBetween(5000, 18000, seed);
    const clicks = randBetween(150, 600, seed + 1);
    const spend = randFloat(120, 500, seed + 2);
    const conversions = randBetween(3, 30, seed + 3);
    const revenue = randFloat(conversions * 40, conversions * 90, seed + 4);
    return {
      date,
      impressions,
      clicks,
      spend,
      conversions,
      revenue,
      ctr: parseFloat(((clicks / Math.max(impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((spend / Math.max(clicks, 1)).toFixed(2)),
      roas: parseFloat((revenue / Math.max(spend, 1)).toFixed(2)),
    };
  });

  const totals = timeSeries.reduce(
    (acc, d) => ({
      impressions: acc.impressions + d.impressions,
      clicks: acc.clicks + d.clicks,
      spend: acc.spend + d.spend,
      conversions: acc.conversions + d.conversions,
      revenue: acc.revenue + d.revenue,
    }),
    { impressions: 0, clicks: 0, spend: 0, conversions: 0, revenue: 0 }
  );

  const campaigns = [
    { name: 'Search - Brand Keywords', type: 'SEARCH' },
    { name: 'Search - Generic Keywords', type: 'SEARCH' },
    { name: 'Performance Max - Alle Produkte', type: 'PERFORMANCE_MAX' },
    { name: 'Display - Remarketing', type: 'DISPLAY' },
    { name: 'Shopping - Hauptkatalog', type: 'SHOPPING' },
  ].map((c, i) => {
    const seed = i * 2000 + 99;
    const share = randFloat(0.08, 0.35, seed);
    const spend = parseFloat((totals.spend * share).toFixed(2));
    const impressions = Math.round(totals.impressions * share);
    const clicks = Math.round(totals.clicks * share);
    const conversions = Math.round(totals.conversions * share);
    const revenue = parseFloat((totals.revenue * share).toFixed(2));
    return {
      id: `g_campaign_${i + 1}`,
      name: c.name,
      status: i === 3 ? 'PAUSED' : 'ENABLED',
      type: c.type,
      budget: days * randBetween(50, 150, seed + 3),
      spend,
      impressions,
      clicks,
      conversions,
      revenue,
      ctr: parseFloat(((clicks / Math.max(impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((spend / Math.max(clicks, 1)).toFixed(2)),
      roas: parseFloat((revenue / Math.max(spend, 1)).toFixed(2)),
      qualityScore: randBetween(5, 10, seed + 4),
    };
  });

  return {
    account: {
      name: accountName,
      currency: 'EUR',
      totalSpend: parseFloat(totals.spend.toFixed(2)),
      totalImpressions: totals.impressions,
      totalClicks: totals.clicks,
      totalConversions: totals.conversions,
      ctr: parseFloat(((totals.clicks / Math.max(totals.impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((totals.spend / Math.max(totals.clicks, 1)).toFixed(2)),
      roas: parseFloat((totals.revenue / Math.max(totals.spend, 1)).toFixed(2)),
    },
    campaigns,
    conversionActions: [
      { name: 'Kauf abgeschlossen', conversions: Math.round(totals.conversions * 0.6), value: parseFloat((totals.revenue * 0.6).toFixed(2)), conversionRate: 2.8, allConversions: Math.round(totals.conversions * 0.65) },
      { name: 'Kontaktformular', conversions: Math.round(totals.conversions * 0.25), value: parseFloat((totals.revenue * 0.2).toFixed(2)), conversionRate: 1.2, allConversions: Math.round(totals.conversions * 0.28) },
      { name: 'Newsletter Anmeldung', conversions: Math.round(totals.conversions * 0.15), value: parseFloat((totals.revenue * 0.1).toFixed(2)), conversionRate: 0.8, allConversions: Math.round(totals.conversions * 0.18) },
    ],
    timeSeries,
  };
}

// --- Microsoft Ads Mock Data ---
export function generateMicrosoftAdsMock(dateRange: DateRange, accountName = 'Microsoft Ads Account') {
  const dates = generateDateRange(dateRange.from, dateRange.to);
  const days = dates.length;

  const timeSeries = dates.map((date) => {
    const seed = dateSeed(date, 30);
    const impressions = randBetween(2000, 8000, seed);
    const clicks = randBetween(60, 250, seed + 1);
    const spend = randFloat(50, 200, seed + 2);
    const conversions = randBetween(1, 15, seed + 3);
    const revenue = randFloat(conversions * 35, conversions * 85, seed + 4);
    return {
      date,
      impressions,
      clicks,
      spend,
      conversions,
      revenue,
      ctr: parseFloat(((clicks / Math.max(impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((spend / Math.max(clicks, 1)).toFixed(2)),
      roas: parseFloat((revenue / Math.max(spend, 1)).toFixed(2)),
    };
  });

  const totals = timeSeries.reduce(
    (acc, d) => ({
      impressions: acc.impressions + d.impressions,
      clicks: acc.clicks + d.clicks,
      spend: acc.spend + d.spend,
      conversions: acc.conversions + d.conversions,
      revenue: acc.revenue + d.revenue,
    }),
    { impressions: 0, clicks: 0, spend: 0, conversions: 0, revenue: 0 }
  );

  const campaigns = [
    { name: 'Bing - Brand', status: 'ACTIVE' },
    { name: 'Bing - Generisch', status: 'ACTIVE' },
    { name: 'Bing - Remarketing', status: 'ACTIVE' },
    { name: 'Bing - Competitor', status: 'PAUSED' },
  ].map((c, i) => {
    const seed = i * 3000 + 77;
    const share = randFloat(0.15, 0.4, seed);
    const spend = parseFloat((totals.spend * share).toFixed(2));
    const impressions = Math.round(totals.impressions * share);
    const clicks = Math.round(totals.clicks * share);
    const conversions = Math.round(totals.conversions * share);
    const revenue = parseFloat((totals.revenue * share).toFixed(2));
    return {
      id: `ms_campaign_${i + 1}`,
      name: c.name,
      status: c.status,
      budget: days * randBetween(20, 80, seed + 3),
      spend,
      impressions,
      clicks,
      conversions,
      revenue,
      ctr: parseFloat(((clicks / Math.max(impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((spend / Math.max(clicks, 1)).toFixed(2)),
      roas: parseFloat((revenue / Math.max(spend, 1)).toFixed(2)),
    };
  });

  return {
    account: {
      name: accountName,
      currency: 'EUR',
      totalSpend: parseFloat(totals.spend.toFixed(2)),
      totalImpressions: totals.impressions,
      totalClicks: totals.clicks,
      totalConversions: totals.conversions,
      ctr: parseFloat(((totals.clicks / Math.max(totals.impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((totals.spend / Math.max(totals.clicks, 1)).toFixed(2)),
      roas: parseFloat((totals.revenue / Math.max(totals.spend, 1)).toFixed(2)),
    },
    campaigns,
    timeSeries,
  };
}

// --- LinkedIn Ads Mock Data ---
export function generateLinkedInMock(dateRange: DateRange, accountName = 'LinkedIn Ad Account') {
  const dates = generateDateRange(dateRange.from, dateRange.to);
  const days = dates.length;

  const timeSeries = dates.map((date) => {
    const seed = dateSeed(date, 40);
    const impressions = randBetween(1500, 6000, seed);
    const clicks = randBetween(30, 150, seed + 1);
    const spend = randFloat(80, 300, seed + 2);
    const conversions = randBetween(1, 10, seed + 3);
    const revenue = randFloat(conversions * 50, conversions * 120, seed + 4);
    return {
      date,
      impressions,
      clicks,
      spend,
      conversions,
      revenue,
      ctr: parseFloat(((clicks / Math.max(impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((spend / Math.max(clicks, 1)).toFixed(2)),
      roas: parseFloat((revenue / Math.max(spend, 1)).toFixed(2)),
    };
  });

  const totals = timeSeries.reduce(
    (acc, d) => ({
      impressions: acc.impressions + d.impressions,
      clicks: acc.clicks + d.clicks,
      spend: acc.spend + d.spend,
      conversions: acc.conversions + d.conversions,
      revenue: acc.revenue + d.revenue,
      leads: 0,
    }),
    { impressions: 0, clicks: 0, spend: 0, conversions: 0, revenue: 0, leads: 0 }
  );
  totals.leads = Math.round(totals.conversions * 1.4);

  const campaigns = [
    { name: 'Lead Gen - C-Level', type: 'SPONSORED_MESSAGING' },
    { name: 'Brand - Thought Leadership', type: 'SPONSORED_CONTENT' },
    { name: 'Retargeting - Website Besucher', type: 'SPONSORED_CONTENT' },
    { name: 'Product Launch - Q1', type: 'SPONSORED_CONTENT' },
  ].map((c, i) => {
    const seed = i * 4000 + 55;
    const share = randFloat(0.15, 0.4, seed);
    const spend = parseFloat((totals.spend * share).toFixed(2));
    const impressions = Math.round(totals.impressions * share);
    const clicks = Math.round(totals.clicks * share);
    const conversions = Math.round(totals.conversions * share);
    const leads = Math.round(totals.leads * share);
    return {
      id: `li_campaign_${i + 1}`,
      name: c.name,
      status: i === 1 ? 'PAUSED' : 'ACTIVE',
      type: c.type,
      budget: days * randBetween(30, 100, seed + 3),
      spend,
      impressions,
      clicks,
      conversions,
      leads,
      ctr: parseFloat(((clicks / Math.max(impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((spend / Math.max(clicks, 1)).toFixed(2)),
      cpl: parseFloat((spend / Math.max(leads, 1)).toFixed(2)),
    };
  });

  return {
    account: {
      name: accountName,
      currency: 'EUR',
      totalSpend: parseFloat(totals.spend.toFixed(2)),
      totalImpressions: totals.impressions,
      totalClicks: totals.clicks,
      totalConversions: totals.conversions,
      totalLeads: totals.leads,
      ctr: parseFloat(((totals.clicks / Math.max(totals.impressions, 1)) * 100).toFixed(2)),
      cpc: parseFloat((totals.spend / Math.max(totals.clicks, 1)).toFixed(2)),
      cpl: parseFloat((totals.spend / Math.max(totals.leads, 1)).toFixed(2)),
    },
    campaigns,
    demographicBreakdown: {
      jobTitle: [
        { name: 'Marketing Manager', clicks: Math.round(totals.clicks * 0.18), impressions: Math.round(totals.impressions * 0.15) },
        { name: 'CEO / Geschäftsführer', clicks: Math.round(totals.clicks * 0.14), impressions: Math.round(totals.impressions * 0.12) },
        { name: 'IT-Leiter', clicks: Math.round(totals.clicks * 0.11), impressions: Math.round(totals.impressions * 0.1) },
        { name: 'Vertriebsleiter', clicks: Math.round(totals.clicks * 0.09), impressions: Math.round(totals.impressions * 0.08) },
        { name: 'HR Manager', clicks: Math.round(totals.clicks * 0.07), impressions: Math.round(totals.impressions * 0.07) },
      ],
      industry: [
        { name: 'Technologie', clicks: Math.round(totals.clicks * 0.28), impressions: Math.round(totals.impressions * 0.25) },
        { name: 'Finanzdienstleistungen', clicks: Math.round(totals.clicks * 0.18), impressions: Math.round(totals.impressions * 0.16) },
        { name: 'Gesundheitswesen', clicks: Math.round(totals.clicks * 0.12), impressions: Math.round(totals.impressions * 0.11) },
        { name: 'Beratung', clicks: Math.round(totals.clicks * 0.1), impressions: Math.round(totals.impressions * 0.1) },
        { name: 'Handel & Logistik', clicks: Math.round(totals.clicks * 0.08), impressions: Math.round(totals.impressions * 0.09) },
      ],
      seniority: [
        { name: 'Senior', clicks: Math.round(totals.clicks * 0.32), impressions: Math.round(totals.impressions * 0.3) },
        { name: 'Manager', clicks: Math.round(totals.clicks * 0.28), impressions: Math.round(totals.impressions * 0.27) },
        { name: 'Director', clicks: Math.round(totals.clicks * 0.18), impressions: Math.round(totals.impressions * 0.17) },
        { name: 'VP', clicks: Math.round(totals.clicks * 0.12), impressions: Math.round(totals.impressions * 0.11) },
        { name: 'C-Level', clicks: Math.round(totals.clicks * 0.1), impressions: Math.round(totals.impressions * 0.09) },
      ],
    },
    timeSeries,
  };
}

// --- Bing Webmaster Mock Data ---
export function generateBingWebmasterMock(dateRange: DateRange) {
  const dates = generateDateRange(dateRange.from, dateRange.to);

  const timeSeries = dates.map((date) => {
    const seed = dateSeed(date, 50);
    const clicks = randBetween(80, 400, seed);
    const impressions = randBetween(clicks * 8, clicks * 20, seed + 1);
    const avgPosition = randFloat(2.5, 12.0, seed + 2, 1);
    return {
      date,
      clicks,
      impressions,
      avgPosition,
      ctr: parseFloat(((clicks / Math.max(impressions, 1)) * 100).toFixed(2)),
    };
  });

  const totals = timeSeries.reduce(
    (acc, d) => ({ clicks: acc.clicks + d.clicks, impressions: acc.impressions + d.impressions }),
    { clicks: 0, impressions: 0 }
  );

  return {
    summary: {
      totalClicks: totals.clicks,
      totalImpressions: totals.impressions,
      avgPosition: 6.3,
      avgCTR: parseFloat(((totals.clicks / Math.max(totals.impressions, 1)) * 100).toFixed(2)),
    },
    topPages: [
      { url: '/startseite', clicks: Math.round(totals.clicks * 0.22), impressions: Math.round(totals.impressions * 0.18), avgPosition: 3.2, ctr: 4.1 },
      { url: '/produkte/kategorie-a', clicks: Math.round(totals.clicks * 0.15), impressions: Math.round(totals.impressions * 0.14), avgPosition: 5.1, ctr: 3.6 },
      { url: '/blog/artikel-1', clicks: Math.round(totals.clicks * 0.12), impressions: Math.round(totals.impressions * 0.16), avgPosition: 7.8, ctr: 2.5 },
      { url: '/kontakt', clicks: Math.round(totals.clicks * 0.1), impressions: Math.round(totals.impressions * 0.08), avgPosition: 2.8, ctr: 4.2 },
      { url: '/ueber-uns', clicks: Math.round(totals.clicks * 0.08), impressions: Math.round(totals.impressions * 0.07), avgPosition: 4.5, ctr: 3.8 },
    ],
    topQueries: [
      { query: 'beispiel produkt kaufen', clicks: Math.round(totals.clicks * 0.08), impressions: Math.round(totals.impressions * 0.06), avgPosition: 2.1, ctr: 4.5 },
      { query: 'beispiel firma', clicks: Math.round(totals.clicks * 0.07), impressions: Math.round(totals.impressions * 0.04), avgPosition: 1.2, ctr: 6.2 },
      { query: 'produkt vergleich', clicks: Math.round(totals.clicks * 0.05), impressions: Math.round(totals.impressions * 0.08), avgPosition: 8.5, ctr: 2.1 },
      { query: 'günstig online kaufen', clicks: Math.round(totals.clicks * 0.04), impressions: Math.round(totals.impressions * 0.09), avgPosition: 11.2, ctr: 1.5 },
      { query: 'beispiel dienstleistung', clicks: Math.round(totals.clicks * 0.04), impressions: Math.round(totals.impressions * 0.05), avgPosition: 3.8, ctr: 2.8 },
    ],
    timeSeries,
  };
}

// --- Google Conversion Tracking Mock Data ---
export function generateGoogleConversionMock(dateRange: DateRange) {
  const dates = generateDateRange(dateRange.from, dateRange.to);

  const timeSeries = dates.map((date) => {
    const seed = dateSeed(date, 60);
    const conversions = randFloat(3, 25, seed, 1);
    const value = parseFloat((conversions * randFloat(40, 100, seed + 1)).toFixed(2));
    return {
      date,
      conversions,
      value,
      conversionRate: randFloat(1.5, 5.5, seed + 2),
    };
  });

  const totals = timeSeries.reduce(
    (acc, d) => ({ conversions: acc.conversions + d.conversions, value: acc.value + d.value }),
    { conversions: 0, value: 0 }
  );

  return {
    summary: {
      totalConversions: parseFloat(totals.conversions.toFixed(1)),
      totalValue: parseFloat(totals.value.toFixed(2)),
      avgConversionValue: parseFloat((totals.value / Math.max(totals.conversions, 1)).toFixed(2)),
      conversionRate: 3.2,
    },
    conversionActions: [
      { id: 'ca_1', name: 'Kauf', category: 'PURCHASE', type: 'WEBSITE', value: parseFloat((totals.value * 0.65).toFixed(2)), conversions: parseFloat((totals.conversions * 0.55).toFixed(1)), conversionRate: 2.8, allConversions: parseFloat((totals.conversions * 0.58).toFixed(1)), viewThroughConversions: Math.round(totals.conversions * 0.03), status: 'ACTIVE' },
      { id: 'ca_2', name: 'Lead (Formular)', category: 'LEAD', type: 'WEBSITE', value: parseFloat((totals.value * 0.2).toFixed(2)), conversions: parseFloat((totals.conversions * 0.28).toFixed(1)), conversionRate: 1.5, allConversions: parseFloat((totals.conversions * 0.3).toFixed(1)), viewThroughConversions: Math.round(totals.conversions * 0.01), status: 'ACTIVE' },
      { id: 'ca_3', name: 'Anruf', category: 'PHONE_CALL_LEAD', type: 'PHONE_CALL', value: parseFloat((totals.value * 0.08).toFixed(2)), conversions: parseFloat((totals.conversions * 0.1).toFixed(1)), conversionRate: 0.6, allConversions: parseFloat((totals.conversions * 0.11).toFixed(1)), viewThroughConversions: 0, status: 'ACTIVE' },
      { id: 'ca_4', name: 'App Download', category: 'DOWNLOAD', type: 'WEBSITE', value: parseFloat((totals.value * 0.07).toFixed(2)), conversions: parseFloat((totals.conversions * 0.07).toFixed(1)), conversionRate: 0.4, allConversions: parseFloat((totals.conversions * 0.08).toFixed(1)), viewThroughConversions: 0, status: 'PAUSED' },
    ],
    timeSeries,
    attributionModel: 'DATA_DRIVEN',
  };
}

// --- Dashboard Overview Mock Data ---
export function generateDashboardMock(dateRange: DateRange) {
  const meta = generateMetaMock(dateRange);
  const googleAds = generateGoogleAdsMock(dateRange);
  const microsoftAds = generateMicrosoftAdsMock(dateRange);
  const linkedin = generateLinkedInMock(dateRange);

  const totalSpend = meta.account.totalSpend + googleAds.account.totalSpend + microsoftAds.account.totalSpend + linkedin.account.totalSpend;
  const totalImpressions = meta.account.totalImpressions + googleAds.account.totalImpressions + microsoftAds.account.totalImpressions + linkedin.account.totalImpressions;
  const totalClicks = meta.account.totalClicks + googleAds.account.totalClicks + microsoftAds.account.totalClicks + linkedin.account.totalClicks;
  const totalConversions = meta.account.totalConversions + googleAds.account.totalConversions + microsoftAds.account.totalConversions + linkedin.account.totalConversions;

  const metaRev = meta.timeSeries.reduce((a, d) => a + (d.revenue || 0), 0);
  const gadsRev = googleAds.timeSeries.reduce((a, d) => a + (d.revenue || 0), 0);
  const msRev = microsoftAds.timeSeries.reduce((a, d) => a + (d.revenue || 0), 0);
  const liRev = linkedin.timeSeries.reduce((a, d) => a + (d.revenue || 0), 0);
  const totalRevenue = metaRev + gadsRev + msRev + liRev;

  // Build unified time series for spend chart
  const dates = generateDateRange(dateRange.from, dateRange.to);
  const spendTimeSeries = dates.map((date) => {
    const m = meta.timeSeries.find((d) => d.date === date);
    const g = googleAds.timeSeries.find((d) => d.date === date);
    const ms = microsoftAds.timeSeries.find((d) => d.date === date);
    const li = linkedin.timeSeries.find((d) => d.date === date);
    return {
      date,
      meta: m?.spend ?? 0,
      google_ads: g?.spend ?? 0,
      microsoft_ads: ms?.spend ?? 0,
      linkedin: li?.spend ?? 0,
    };
  });

  return {
    totalSpend: parseFloat(totalSpend.toFixed(2)),
    totalImpressions,
    totalClicks,
    totalConversions,
    totalRevenue: parseFloat(totalRevenue.toFixed(2)),
    avgCTR: parseFloat(((totalClicks / Math.max(totalImpressions, 1)) * 100).toFixed(2)),
    avgCPC: parseFloat((totalSpend / Math.max(totalClicks, 1)).toFixed(2)),
    avgROAS: parseFloat((totalRevenue / Math.max(totalSpend, 1)).toFixed(2)),
    dataMode: 'demo' as const,
    webMetrics: {
      ga4Sessions: 0,
      ga4Users: 0,
      ga4PageViews: 0,
      ga4GoalCompletions: 0,
      bingOrganicClicks: 0,
      bingOrganicImpressions: 0,
      bingOrganicCTR: 0,
    },
    sourceStatus: [
      {
        platform: 'meta' as const,
        label: 'Meta Ads',
        mode: 'disconnected' as const,
        connectedAccounts: 0,
        liveAccounts: 0,
        demoAccounts: 0,
        lastSync: new Date().toISOString(),
        message: 'No account connected yet.',
      },
      {
        platform: 'google_analytics' as const,
        label: 'Google Analytics 4',
        mode: 'disconnected' as const,
        connectedAccounts: 0,
        liveAccounts: 0,
        demoAccounts: 0,
        lastSync: new Date().toISOString(),
        message: 'No account connected yet.',
      },
      {
        platform: 'google_ads' as const,
        label: 'Google Ads',
        mode: 'disconnected' as const,
        connectedAccounts: 0,
        liveAccounts: 0,
        demoAccounts: 0,
        lastSync: new Date().toISOString(),
        message: 'No account connected yet.',
      },
      {
        platform: 'microsoft_ads' as const,
        label: 'Microsoft Ads',
        mode: 'disconnected' as const,
        connectedAccounts: 0,
        liveAccounts: 0,
        demoAccounts: 0,
        lastSync: new Date().toISOString(),
        message: 'No account connected yet.',
      },
      {
        platform: 'bing_webmaster' as const,
        label: 'Bing Webmaster',
        mode: 'disconnected' as const,
        connectedAccounts: 0,
        liveAccounts: 0,
        demoAccounts: 0,
        lastSync: new Date().toISOString(),
        message: 'No account connected yet.',
      },
    ],
    platformBreakdown: [
      { platform: 'meta' as const, label: 'Meta Ads', spend: meta.account.totalSpend, impressions: meta.account.totalImpressions, clicks: meta.account.totalClicks, conversions: meta.account.totalConversions, revenue: metaRev, color: '#1877F2' },
      { platform: 'google_ads' as const, label: 'Google Ads', spend: googleAds.account.totalSpend, impressions: googleAds.account.totalImpressions, clicks: googleAds.account.totalClicks, conversions: googleAds.account.totalConversions, revenue: gadsRev, color: '#EA4335' },
      { platform: 'microsoft_ads' as const, label: 'Microsoft Ads', spend: microsoftAds.account.totalSpend, impressions: microsoftAds.account.totalImpressions, clicks: microsoftAds.account.totalClicks, conversions: microsoftAds.account.totalConversions, revenue: msRev, color: '#00A4EF' },
      { platform: 'linkedin' as const, label: 'LinkedIn Ads', spend: linkedin.account.totalSpend, impressions: linkedin.account.totalImpressions, clicks: linkedin.account.totalClicks, conversions: linkedin.account.totalConversions, revenue: liRev, color: '#0A66C2' },
    ],
    spendTimeSeries,
  };
}
