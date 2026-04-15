import axios from 'axios';
import { DateRange } from '@/types';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

// --- Accounts ---
export const accountsApi = {
  list: (platform?: string) =>
    api.get('/accounts', { params: platform ? { platform } : {} }).then((r) => r.data),
  get: (id: number) => api.get(`/accounts/${id}`).then((r) => r.data),
  create: (data: {
    platform: string;
    name: string;
    externalId?: string;
    credentials?: Record<string, string>;
  }) => api.post('/accounts', data).then((r) => r.data),
  update: (
    id: number,
    data: {
      name?: string;
      externalId?: string;
      credentials?: Record<string, string>;
      isActive?: boolean;
    }
  ) => api.put(`/accounts/${id}`, data).then((r) => r.data),
  delete: (id: number) => api.delete(`/accounts/${id}`).then((r) => r.data),
};

// --- Metrics ---
export const metricsApi = {
  dashboard: (dateRange: DateRange) =>
    api.get('/metrics/dashboard', { params: dateRange }).then((r) => r.data),

  meta: (accountId: number | 'demo', dateRange: DateRange) =>
    api.get(`/metrics/meta/${accountId}`, { params: dateRange }).then((r) => r.data),

  googleAnalytics: (accountId: number | 'demo', dateRange: DateRange) =>
    api.get(`/metrics/google-analytics/${accountId}`, { params: dateRange }).then((r) => r.data),

  googleAds: (accountId: number | 'demo', dateRange: DateRange) =>
    api.get(`/metrics/google-ads/${accountId}`, { params: dateRange }).then((r) => r.data),

  microsoftAds: (accountId: number | 'demo', dateRange: DateRange) =>
    api.get(`/metrics/microsoft-ads/${accountId}`, { params: dateRange }).then((r) => r.data),

  bingWebmaster: (accountId: number | 'demo', dateRange: DateRange) =>
    api.get(`/metrics/bing-webmaster/${accountId}`, { params: dateRange }).then((r) => r.data),

  linkedin: (accountId: number | 'demo', dateRange: DateRange) =>
    api.get(`/metrics/linkedin/${accountId}`, { params: dateRange }).then((r) => r.data),

  googleConversion: (accountId: number | 'demo', dateRange: DateRange) =>
    api.get(`/metrics/google-conversion/${accountId}`, { params: dateRange }).then((r) => r.data),
};

// --- Auth ---
export const authApi = {
  getMetaConnectUrl: () => api.get('/auth/meta/connect').then((r) => r.data.url),
  getGoogleConnectUrl: () => api.get('/auth/google/connect').then((r) => r.data.url),
  getMicrosoftConnectUrl: () => api.get('/auth/microsoft/connect').then((r) => r.data.url),
  getLinkedInConnectUrl: () => api.get('/auth/linkedin/connect').then((r) => r.data.url),
};

export default api;
