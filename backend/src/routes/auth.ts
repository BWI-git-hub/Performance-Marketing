import { Router } from 'express';
import { getMetaAuthUrl, exchangeMetaCode, getMetaAdAccounts } from '../services/metaService';
import { getGoogleAuthUrl, exchangeGoogleCode } from '../services/googleService';
import { getMicrosoftAuthUrl, exchangeMicrosoftCode } from '../services/microsoftService';
import { getLinkedInAuthUrl, exchangeLinkedInCode } from '../services/linkedinService';
import { createAccount } from '../db/database';

const router = Router();

const REDIRECT_BASE = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3001}`;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// --- Meta OAuth ---
router.get('/meta/connect', (req, res) => {
  const appId = process.env.META_APP_ID || '';
  if (!appId) return res.status(400).json({ error: 'META_APP_ID not configured' });
  const redirectUri = `${REDIRECT_BASE}/api/auth/meta/callback`;
  const url = getMetaAuthUrl(appId, redirectUri, 'meta_oauth');
  return res.json({ url });
});

router.get('/meta/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) return res.redirect(`${FRONTEND_URL}/settings?error=meta_auth_failed`);

  try {
    const appId = process.env.META_APP_ID || '';
    const appSecret = process.env.META_APP_SECRET || '';
    const redirectUri = `${REDIRECT_BASE}/api/auth/meta/callback`;
    const { accessToken } = await exchangeMetaCode(appId, appSecret, String(code), redirectUri);
    const adAccounts = await getMetaAdAccounts(accessToken);
    if (adAccounts.length > 0) {
      createAccount({
        platform: 'meta',
        name: adAccounts[0].name,
        externalId: adAccounts[0].id,
        credentials: { accessToken, adAccountId: adAccounts[0].id },
      });
    }
    return res.redirect(`${FRONTEND_URL}/settings?success=meta_connected`);
  } catch (err) {
    console.error('[Meta OAuth callback error]', err);
    return res.redirect(`${FRONTEND_URL}/settings?error=meta_auth_failed`);
  }
});

// --- Google OAuth ---
router.get('/google/connect', (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || '';
  if (!clientId) return res.status(400).json({ error: 'GOOGLE_CLIENT_ID not configured' });
  const redirectUri = `${REDIRECT_BASE}/api/auth/google/callback`;
  const url = getGoogleAuthUrl(clientId, redirectUri, 'google_oauth');
  return res.json({ url });
});

router.get('/google/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) return res.redirect(`${FRONTEND_URL}/settings?error=google_auth_failed`);

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID || '';
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
    const redirectUri = `${REDIRECT_BASE}/api/auth/google/callback`;
    const { refreshToken } = await exchangeGoogleCode(clientId, clientSecret, String(code), redirectUri);

    // Create both GA4 and Google Ads account entries
    createAccount({
      platform: 'google_analytics',
      name: 'Google Analytics (neu verbunden)',
      externalId: '',
      credentials: { refreshToken, propertyId: '' },
    });
    createAccount({
      platform: 'google_ads',
      name: 'Google Ads (neu verbunden)',
      externalId: '',
      credentials: { refreshToken, customerId: '' },
    });
    return res.redirect(`${FRONTEND_URL}/settings?success=google_connected`);
  } catch (err) {
    console.error('[Google OAuth callback error]', err);
    return res.redirect(`${FRONTEND_URL}/settings?error=google_auth_failed`);
  }
});

// --- Microsoft OAuth ---
router.get('/microsoft/connect', (req, res) => {
  const clientId = process.env.MICROSOFT_CLIENT_ID || '';
  if (!clientId) return res.status(400).json({ error: 'MICROSOFT_CLIENT_ID not configured' });
  const redirectUri = `${REDIRECT_BASE}/api/auth/microsoft/callback`;
  const url = getMicrosoftAuthUrl(clientId, redirectUri, 'ms_oauth');
  return res.json({ url });
});

router.get('/microsoft/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) return res.redirect(`${FRONTEND_URL}/settings?error=microsoft_auth_failed`);

  try {
    const clientId = process.env.MICROSOFT_CLIENT_ID || '';
    const clientSecret = process.env.MICROSOFT_CLIENT_SECRET || '';
    const redirectUri = `${REDIRECT_BASE}/api/auth/microsoft/callback`;
    const { refreshToken } = await exchangeMicrosoftCode(clientId, clientSecret, String(code), redirectUri);

    createAccount({
      platform: 'microsoft_ads',
      name: 'Microsoft Ads (neu verbunden)',
      externalId: '',
      credentials: { refreshToken, accountId: '' },
    });
    return res.redirect(`${FRONTEND_URL}/settings?success=microsoft_connected`);
  } catch (err) {
    console.error('[Microsoft OAuth callback error]', err);
    return res.redirect(`${FRONTEND_URL}/settings?error=microsoft_auth_failed`);
  }
});

// --- LinkedIn OAuth ---
router.get('/linkedin/connect', (req, res) => {
  const clientId = process.env.LINKEDIN_CLIENT_ID || '';
  if (!clientId) return res.status(400).json({ error: 'LINKEDIN_CLIENT_ID not configured' });
  const redirectUri = `${REDIRECT_BASE}/api/auth/linkedin/callback`;
  const url = getLinkedInAuthUrl(clientId, redirectUri, 'li_oauth');
  return res.json({ url });
});

router.get('/linkedin/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) return res.redirect(`${FRONTEND_URL}/settings?error=linkedin_auth_failed`);

  try {
    const clientId = process.env.LINKEDIN_CLIENT_ID || '';
    const clientSecret = process.env.LINKEDIN_CLIENT_SECRET || '';
    const redirectUri = `${REDIRECT_BASE}/api/auth/linkedin/callback`;
    const { accessToken } = await exchangeLinkedInCode(clientId, clientSecret, String(code), redirectUri);

    createAccount({
      platform: 'linkedin',
      name: 'LinkedIn Ads (neu verbunden)',
      externalId: '',
      credentials: { accessToken, adAccountId: '' },
    });
    return res.redirect(`${FRONTEND_URL}/settings?success=linkedin_connected`);
  } catch (err) {
    console.error('[LinkedIn OAuth callback error]', err);
    return res.redirect(`${FRONTEND_URL}/settings?error=linkedin_auth_failed`);
  }
});

export default router;
