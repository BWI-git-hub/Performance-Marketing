import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DashboardOverview } from '@/types';

interface DemoModeBannerProps {
  mode?: DashboardOverview['dataMode'];
  connectedSources?: number;
}

export default function DemoModeBanner({ mode = 'demo', connectedSources = 0 }: DemoModeBannerProps) {
  const navigate = useNavigate();

  if (mode === 'live') return null;

  const icon = mode === 'mixed'
    ? <AlertTriangle size={16} className="text-yellow-300 flex-shrink-0" />
    : <Info size={16} className="text-blue-400 flex-shrink-0" />;

  const containerClass = mode === 'mixed'
    ? 'bg-yellow-900/20 border-yellow-700/50'
    : 'bg-blue-900/20 border-blue-800/50';

  const textClass = mode === 'mixed' ? 'text-yellow-200' : 'text-blue-300';

  const label = mode === 'mixed'
    ? `Gemischter Modus: ${connectedSources} Quelle(n) liefern Live-Daten, andere laufen im Demo-Fallback.`
    : 'Demo-Modus: Es werden realistische Beispieldaten angezeigt.';

  return (
    <div className={`mx-8 mt-6 flex items-center gap-3 px-4 py-3 border rounded-xl text-sm ${containerClass}`}>
      {icon}
      <p className={textClass}>
        <span className="font-semibold">{label}</span>{' '}
        Verbinde deine Accounts unter{' '}
        <button
          onClick={() => navigate('/settings')}
          className="underline font-medium hover:text-white"
        >
          Einstellungen
        </button>
        , um vollständig live zu arbeiten.
      </p>
      {mode === 'mixed' && <CheckCircle2 size={16} className="text-yellow-300 ml-auto flex-shrink-0" />}
    </div>
  );
}
