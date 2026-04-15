import { Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function DemoModeBanner() {
  const navigate = useNavigate();
  return (
    <div className="mx-8 mt-6 flex items-center gap-3 px-4 py-3 bg-blue-900/20 border border-blue-800/50 rounded-xl text-sm">
      <Info size={16} className="text-blue-400 flex-shrink-0" />
      <p className="text-blue-300">
        <span className="font-semibold">Demo-Modus:</span> Es werden realistische Beispieldaten angezeigt.
        Verbinde deine Accounts unter{' '}
        <button
          onClick={() => navigate('/settings')}
          className="underline font-medium hover:text-blue-200"
        >
          Einstellungen
        </button>
        , um echte Daten zu sehen.
      </p>
    </div>
  );
}
