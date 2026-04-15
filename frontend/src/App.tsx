import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from '@/components/layout/Layout';
import OverviewPage from '@/pages/OverviewPage';
import MetaPage from '@/pages/MetaPage';
import GoogleAnalyticsPage from '@/pages/GoogleAnalyticsPage';
import GoogleAdsPage from '@/pages/GoogleAdsPage';
import GoogleConversionPage from '@/pages/GoogleConversionPage';
import MicrosoftAdsPage from '@/pages/MicrosoftAdsPage';
import BingWebmasterPage from '@/pages/BingWebmasterPage';
import LinkedInPage from '@/pages/LinkedInPage';
import SettingsPage from '@/pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/overview" replace />} />
          <Route path="overview" element={<OverviewPage />} />
          <Route path="meta" element={<MetaPage />} />
          <Route path="google-analytics" element={<GoogleAnalyticsPage />} />
          <Route path="google-ads" element={<GoogleAdsPage />} />
          <Route path="google-conversion" element={<GoogleConversionPage />} />
          <Route path="microsoft-ads" element={<MicrosoftAdsPage />} />
          <Route path="bing-webmaster" element={<BingWebmasterPage />} />
          <Route path="linkedin" element={<LinkedInPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
