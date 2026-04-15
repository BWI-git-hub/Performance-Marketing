import { AlertCircle, RefreshCw, Server } from 'lucide-react';

interface ErrorBannerProps {
  onRetry?: () => void;
}

export default function ErrorBanner({ onRetry }: ErrorBannerProps) {
  return (
    <div className="mx-8 mt-6 card border-red-800/50 p-6">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 bg-red-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
          <Server size={20} className="text-red-400" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-red-300 mb-1">Backend nicht erreichbar</h3>
          <p className="text-sm text-gray-400 leading-relaxed mb-4">
            Das Backend läuft nicht oder ist nicht erreichbar. Starte die Plattform mit:
          </p>
          <div className="bg-gray-950 rounded-lg p-3 font-mono text-sm text-green-400 mb-4">
            <p className="text-gray-500 text-xs mb-1"># Terminal 1 – Backend:</p>
            <p>cd backend && npm run dev</p>
            <br />
            <p className="text-gray-500 text-xs mb-1"># Terminal 2 – Frontend:</p>
            <p>cd frontend && npm run dev</p>
            <br />
            <p className="text-gray-500 text-xs mb-1"># Oder einfach:</p>
            <p>bash start.sh</p>
          </div>
          {onRetry && (
            <button onClick={onRetry} className="btn-secondary text-sm">
              <RefreshCw size={14} />
              Erneut versuchen
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
