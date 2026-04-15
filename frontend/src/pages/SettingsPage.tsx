import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { accountsApi } from '@/api/client';
import { Account, Platform, PLATFORM_CONFIG } from '@/types';
import { useSearchParams } from 'react-router-dom';
import {
  Plus, Trash2, Edit3, CheckCircle, XCircle, ChevronDown, ChevronUp,
  TrendingUp, BarChart3, Target, RefreshCw, Globe, Search, Linkedin, Save, X
} from 'lucide-react';

const PLATFORM_ICONS: Record<Platform, React.ReactNode> = {
  meta: <TrendingUp size={18} />,
  google_analytics: <BarChart3 size={18} />,
  google_ads: <Target size={18} />,
  google_conversion: <RefreshCw size={18} />,
  microsoft_ads: <Globe size={18} />,
  bing_webmaster: <Search size={18} />,
  linkedin: <Linkedin size={18} />,
};

const CREDENTIAL_FIELDS: Record<Platform, Array<{ key: string; label: string; placeholder: string; type?: string }>> = {
  meta: [
    { key: 'accessToken', label: 'Access Token', placeholder: 'EAAxxxxx...' },
    { key: 'adAccountId', label: 'Ad Account ID', placeholder: 'act_123456789' },
  ],
  google_analytics: [
    { key: 'refreshToken', label: 'Refresh Token', placeholder: '1//0g...' },
    { key: 'propertyId', label: 'GA4 Property ID', placeholder: '123456789' },
  ],
  google_ads: [
    { key: 'refreshToken', label: 'Refresh Token', placeholder: '1//0g...' },
    { key: 'customerId', label: 'Customer ID', placeholder: '123-456-7890' },
  ],
  google_conversion: [
    { key: 'refreshToken', label: 'Refresh Token', placeholder: '1//0g...' },
    { key: 'customerId', label: 'Customer ID', placeholder: '123-456-7890' },
  ],
  microsoft_ads: [
    { key: 'refreshToken', label: 'Refresh Token', placeholder: 'M.R...' },
    { key: 'accountId', label: 'Account ID', placeholder: '123456789' },
  ],
  bing_webmaster: [
    { key: 'apiKey', label: 'API-Schlüssel', placeholder: 'Dein Bing Webmaster API Key' },
    { key: 'siteUrl', label: 'Website URL', placeholder: 'https://beispiel.de' },
  ],
  linkedin: [
    { key: 'accessToken', label: 'Access Token', placeholder: 'AQV...' },
    { key: 'adAccountId', label: 'Ad Account ID', placeholder: '123456789' },
  ],
};

const PLATFORM_SETUP_INSTRUCTIONS: Record<Platform, { steps: string[]; docsUrl: string }> = {
  meta: {
    steps: [
      'Erstelle eine App im Meta Developer Portal',
      'Aktiviere "Marketing API" in den App-Einstellungen',
      'Generiere einen System User Access Token mit "ads_read" Berechtigung',
      'Trage deine Ad Account ID ein (Format: act_XXXXXXXXX)',
    ],
    docsUrl: 'https://developers.facebook.com/docs/marketing-api',
  },
  google_analytics: {
    steps: [
      'Erstelle OAuth 2.0 Credentials in der Google Cloud Console',
      'Aktiviere die Google Analytics Data API',
      'Generiere einen Refresh Token über den OAuth-Flow',
      'Trage deine GA4 Property ID ein (nur die Zahl)',
    ],
    docsUrl: 'https://developers.google.com/analytics/devguides/reporting/data/v1',
  },
  google_ads: {
    steps: [
      'Erstelle OAuth 2.0 Credentials in der Google Cloud Console',
      'Beantrage einen Developer Token im Google Ads Manager Account',
      'Generiere einen Refresh Token mit "adwords" Scope',
      'Trage deine Customer ID ein (Format: XXX-XXX-XXXX)',
    ],
    docsUrl: 'https://developers.google.com/google-ads/api/docs/start',
  },
  google_conversion: {
    steps: [
      'Nutze dieselben Google OAuth Credentials wie für Google Ads',
      'Stelle sicher, dass Conversion-Tracking in deinem Ads-Konto aktiviert ist',
      'Der Refresh Token ist derselbe wie beim Google Ads Account',
    ],
    docsUrl: 'https://developers.google.com/google-ads/api/docs/conversions/overview',
  },
  microsoft_ads: [
    {
      steps: [
        'Registriere eine App im Microsoft Azure Portal',
        'Beantrage einen Developer Token bei Microsoft Advertising',
        'Generiere einen Refresh Token über den OAuth-Flow',
        'Trage deine Account ID ein',
      ],
      docsUrl: 'https://docs.microsoft.com/en-us/advertising/guides/get-started',
    },
  ][0],
  bing_webmaster: {
    steps: [
      'Gehe zu Bing Webmaster Tools und melde dich an',
      'Navigiere zu Einstellungen → API-Zugang',
      'Generiere einen neuen API-Schlüssel',
      'Trage die URL der Website ein, die du analysieren möchtest',
    ],
    docsUrl: 'https://docs.microsoft.com/en-us/bingwebmaster/getting-started',
  },
  linkedin: {
    steps: [
      'Erstelle eine App im LinkedIn Developer Portal',
      'Aktiviere "Marketing Developer Platform" für die App',
      'Generiere einen Access Token mit "r_ads" und "r_ads_reporting" Scopes',
      'Trage deine Ad Account ID ein',
    ],
    docsUrl: 'https://learn.microsoft.com/en-us/linkedin/marketing/',
  },
};

interface AccountFormProps {
  platform: Platform;
  account?: Account;
  onSave: () => void;
  onCancel: () => void;
}

function AccountForm({ platform, account, onSave, onCancel }: AccountFormProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(account?.name || `${PLATFORM_CONFIG[platform].label} Account`);
  const [credentials, setCredentials] = useState<Record<string, string>>(
    account?.credentials || {}
  );
  const [error, setError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: (data: { platform: string; name: string; credentials: Record<string, string> }) =>
      accountsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      onSave();
    },
    onError: (e: Error) => setError(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: (data: { name: string; credentials: Record<string, string> }) =>
      accountsApi.update(account!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      onSave();
    },
    onError: (e: Error) => setError(e.message),
  });

  const fields = CREDENTIAL_FIELDS[platform];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (account) {
      updateMutation.mutate({ name, credentials });
    } else {
      createMutation.mutate({ platform, name, credentials });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1">Account Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
          required
        />
      </div>

      {fields.map((field) => (
        <div key={field.key}>
          <label className="block text-xs font-medium text-gray-400 mb-1">{field.label}</label>
          <input
            type={field.type || 'text'}
            value={credentials[field.key] || ''}
            onChange={(e) => setCredentials((prev) => ({ ...prev, [field.key]: e.target.value }))}
            placeholder={field.placeholder}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500 font-mono placeholder-gray-600"
          />
        </div>
      ))}

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex gap-2 pt-2">
        <button
          type="submit"
          disabled={createMutation.isPending || updateMutation.isPending}
          className="btn-primary flex-1"
        >
          <Save size={14} />
          {account ? 'Speichern' : 'Account hinzufügen'}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          <X size={14} />
        </button>
      </div>
    </form>
  );
}

interface PlatformSectionProps {
  platform: Platform;
  accounts: Account[];
}

function PlatformSection({ platform, accounts }: PlatformSectionProps) {
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);

  const config = PLATFORM_CONFIG[platform];
  const instructions = PLATFORM_SETUP_INSTRUCTIONS[platform];

  const deleteMutation = useMutation({
    mutationFn: (id: number) => accountsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  });

  return (
    <div className="card">
      {/* Header */}
      <button
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-800/30 transition-colors rounded-t-xl"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: config.bgColor }}
          >
            <span style={{ color: config.color }}>{PLATFORM_ICONS[platform]}</span>
          </div>
          <div className="text-left">
            <p className="font-semibold text-white text-sm">{config.label}</p>
            <p className="text-xs text-gray-400">{accounts.length} Account{accounts.length !== 1 ? 's' : ''} verbunden</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {accounts.length > 0 && (
            <span className="badge badge-green">{accounts.length} aktiv</span>
          )}
          {expanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
        </div>
      </button>

      {expanded && (
        <div className="px-6 pb-6 space-y-4 border-t border-gray-800">
          {/* Existing accounts */}
          {accounts.map((account) => (
            <div key={account.id} className="bg-gray-800/40 rounded-xl p-4 border border-gray-700">
              {editingAccount?.id === account.id ? (
                <AccountForm
                  platform={platform}
                  account={account}
                  onSave={() => setEditingAccount(null)}
                  onCancel={() => setEditingAccount(null)}
                />
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-200">{account.name}</p>
                    {account.externalId && (
                      <p className="text-xs text-gray-500 mt-0.5 font-mono">{account.externalId}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle size={16} className="text-green-400" />
                    <button
                      onClick={() => setEditingAccount(account)}
                      className="btn-secondary py-1.5 px-2.5"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Account "${account.name}" wirklich löschen?`)) {
                          deleteMutation.mutate(account.id);
                        }
                      }}
                      className="btn-danger py-1.5 px-2.5"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Add new account form */}
          {showForm && !editingAccount && (
            <div className="bg-gray-800/40 rounded-xl p-4 border border-gray-700">
              <p className="text-sm font-medium text-gray-300 mb-3">Neuen Account verbinden</p>
              <AccountForm
                platform={platform}
                onSave={() => setShowForm(false)}
                onCancel={() => setShowForm(false)}
              />
            </div>
          )}

          {/* Actions row */}
          <div className="flex items-center gap-3 pt-1">
            {!showForm && (
              <button
                onClick={() => { setShowForm(true); setEditingAccount(null); }}
                className="btn-secondary text-xs"
              >
                <Plus size={14} />
                Account hinzufügen
              </button>
            )}
            <button
              onClick={() => setShowInstructions(!showInstructions)}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              {showInstructions ? 'Anleitung ausblenden' : 'Einrichtungsanleitung anzeigen'}
            </button>
          </div>

          {/* Setup instructions */}
          {showInstructions && (
            <div className="bg-blue-900/10 border border-blue-800/30 rounded-xl p-4 space-y-2">
              <p className="text-sm font-medium text-blue-300">Einrichtung: {config.label}</p>
              <ol className="space-y-1.5">
                {instructions.steps.map((step, i) => (
                  <li key={i} className="flex gap-2 text-xs text-gray-400">
                    <span className="text-blue-500 font-semibold flex-shrink-0">{i + 1}.</span>
                    {step}
                  </li>
                ))}
              </ol>
              <a
                href={instructions.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 text-xs text-blue-400 hover:text-blue-300 underline"
              >
                Offizielle Dokumentation →
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const [searchParams] = useSearchParams();
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    const success = searchParams.get('success');
    const error = searchParams.get('error');
    if (success) {
      const messages: Record<string, string> = {
        meta_connected: 'Meta Ads Account erfolgreich verbunden!',
        google_connected: 'Google Account erfolgreich verbunden!',
        microsoft_connected: 'Microsoft Ads Account erfolgreich verbunden!',
        linkedin_connected: 'LinkedIn Account erfolgreich verbunden!',
      };
      setNotification({ type: 'success', message: messages[success] || 'Account erfolgreich verbunden!' });
    } else if (error) {
      setNotification({ type: 'error', message: 'Verbindung fehlgeschlagen. Bitte versuche es erneut.' });
    }
  }, [searchParams]);

  const { data: accounts = [] } = useQuery<Account[]>({
    queryKey: ['accounts'],
    queryFn: () => accountsApi.list(),
  });

  const platforms: Platform[] = [
    'meta',
    'google_analytics',
    'google_ads',
    'google_conversion',
    'microsoft_ads',
    'bing_webmaster',
    'linkedin',
  ];

  function accountsForPlatform(platform: Platform): Account[] {
    return accounts.filter((a) => a.platform === platform);
  }

  return (
    <div className="min-h-screen">
      <div className="border-b border-gray-800 px-8 py-5">
        <h1 className="text-xl font-bold text-white">Einstellungen</h1>
        <p className="text-sm text-gray-400 mt-0.5">API-Zugänge & Account-Verwaltung</p>
      </div>

      <div className="px-8 py-6 space-y-4 max-w-3xl">
        {/* Notification */}
        {notification && (
          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${
            notification.type === 'success'
              ? 'bg-green-900/20 border-green-800/50 text-green-300'
              : 'bg-red-900/20 border-red-800/50 text-red-300'
          }`}>
            {notification.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
            <p className="text-sm">{notification.message}</p>
            <button onClick={() => setNotification(null)} className="ml-auto">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Info box */}
        <div className="card p-5">
          <h2 className="font-semibold text-white mb-2">Demo-Modus</h2>
          <p className="text-sm text-gray-400 leading-relaxed">
            Ohne verbundene Accounts werden realistische Beispieldaten angezeigt. Füge deine API-Zugangsdaten
            hinzu, um echte Daten aus deinen Werbeplattformen zu laden. Alle Zugangsdaten werden
            verschlüsselt in einer lokalen Datenbank gespeichert.
          </p>
        </div>

        {/* Platform sections */}
        {platforms.map((platform) => (
          <PlatformSection
            key={platform}
            platform={platform}
            accounts={accountsForPlatform(platform)}
          />
        ))}

        {/* App info */}
        <div className="card p-5 text-xs text-gray-500 space-y-1">
          <p className="font-medium text-gray-400">Performance Marketing Platform v1.0.0</p>
          <p>Backend: <span className="font-mono">http://localhost:3001</span></p>
          <p>Datenbank: SQLite (lokal)</p>
          <p>Unterstützte Plattformen: Meta, Google Analytics 4, Google Ads, Google Conversion Tracking, Microsoft Advertising, Bing Webmaster Tools, LinkedIn Marketing API</p>
        </div>
      </div>
    </div>
  );
}
