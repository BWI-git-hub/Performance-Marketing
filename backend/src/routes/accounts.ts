import { Router } from 'express';
import {
  getAccounts,
  getAccount,
  createAccount,
  updateAccount,
  deleteAccount,
} from '../db/database';
import { AccountRow } from '../types';

const router = Router();

function formatAccount(row: AccountRow) {
  return {
    id: row.id,
    platform: row.platform,
    name: row.name,
    externalId: row.external_id,
    credentials: JSON.parse(row.credentials || '{}'),
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// GET /api/accounts
router.get('/', (req, res) => {
  const { platform } = req.query;
  const rows = getAccounts(typeof platform === 'string' ? platform : undefined) as AccountRow[];
  // Don't send raw credentials to frontend - mask them
  const accounts = rows.map((row) => {
    const formatted = formatAccount(row);
    const masked: Record<string, string> = {};
    Object.keys(formatted.credentials).forEach((key) => {
      const val = formatted.credentials[key];
      masked[key] = val && val.length > 4
        ? `${val.substring(0, 4)}${'*'.repeat(Math.min(val.length - 4, 20))}`
        : val;
    });
    return { ...formatted, credentials: masked };
  });
  res.json(accounts);
});

// GET /api/accounts/:id
router.get('/:id', (req, res) => {
  const row = getAccount(parseInt(req.params.id, 10)) as AccountRow | undefined;
  if (!row) return res.status(404).json({ error: 'Account not found' });
  const formatted = formatAccount(row);
  const masked: Record<string, string> = {};
  Object.keys(formatted.credentials).forEach((key) => {
    const val = formatted.credentials[key];
    masked[key] = val && val.length > 4
      ? `${val.substring(0, 4)}${'*'.repeat(Math.min(val.length - 4, 20))}`
      : val;
  });
  return res.json({ ...formatted, credentials: masked });
});

// POST /api/accounts
router.post('/', (req, res) => {
  const { platform, name, externalId, credentials } = req.body;
  if (!platform || !name) {
    return res.status(400).json({ error: 'platform and name are required' });
  }
  const id = createAccount({ platform, name, externalId, credentials });
  return res.status(201).json({ id });
});

// PUT /api/accounts/:id
router.put('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const row = getAccount(id) as AccountRow | undefined;
  if (!row) return res.status(404).json({ error: 'Account not found' });

  const { name, externalId, isActive } = req.body;
  let { credentials } = req.body;

  // Merge credentials - only update fields that are not masked
  if (credentials) {
    const existing = JSON.parse(row.credentials || '{}') as Record<string, string>;
    Object.keys(credentials).forEach((key) => {
      const val = credentials[key] as string;
      // If value contains asterisks, keep the existing value
      if (!val.includes('*')) {
        existing[key] = val;
      }
    });
    credentials = existing;
  }

  updateAccount(id, { name, externalId, credentials, isActive });
  return res.json({ success: true });
});

// DELETE /api/accounts/:id
router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const row = getAccount(id) as AccountRow | undefined;
  if (!row) return res.status(404).json({ error: 'Account not found' });
  deleteAccount(id);
  return res.json({ success: true });
});

export default router;
