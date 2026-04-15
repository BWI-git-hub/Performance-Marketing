import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  BarChart3,
  Target,
  RefreshCw,
  Globe,
  Search,
  Linkedin,
  Settings,
  Zap,
} from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  color: string;
}

const navItems: NavItem[] = [
  {
    to: '/overview',
    label: 'Gesamtübersicht',
    icon: <LayoutDashboard size={18} />,
    color: 'text-gray-400',
  },
  {
    to: '/meta',
    label: 'Meta Ads',
    icon: <TrendingUp size={18} />,
    color: 'text-blue-400',
  },
  {
    to: '/google-analytics',
    label: 'Google Analytics',
    icon: <BarChart3 size={18} />,
    color: 'text-red-400',
  },
  {
    to: '/google-ads',
    label: 'Google Ads',
    icon: <Target size={18} />,
    color: 'text-yellow-400',
  },
  {
    to: '/google-conversion',
    label: 'Conversion Tracking',
    icon: <RefreshCw size={18} />,
    color: 'text-green-400',
  },
  {
    to: '/microsoft-ads',
    label: 'Microsoft Ads',
    icon: <Globe size={18} />,
    color: 'text-sky-400',
  },
  {
    to: '/bing-webmaster',
    label: 'Bing Webmaster',
    icon: <Search size={18} />,
    color: 'text-teal-400',
  },
  {
    to: '/linkedin',
    label: 'LinkedIn Ads',
    icon: <Linkedin size={18} />,
    color: 'text-blue-500',
  },
];

export default function Sidebar() {
  return (
    <aside className="w-64 h-screen bg-gray-950 border-r border-gray-800 flex flex-col flex-shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-800">
        <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Zap size={20} className="text-white" />
        </div>
        <div>
          <div className="text-sm font-bold text-white leading-tight">Performance</div>
          <div className="text-xs text-gray-400 leading-tight">Marketing Platform</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        <div className="mb-1">
          <p className="px-3 mb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Dashboard
          </p>
          {navItems.slice(0, 1).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-800/50'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
                }`
              }
            >
              <span className={item.color}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="mt-4 mb-1">
          <p className="px-3 mb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Plattformen
          </p>
          {navItems.slice(1).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gray-800 text-white border border-gray-700'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
                }`
              }
            >
              <span className={item.color}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-800 p-3">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
              isActive
                ? 'bg-gray-800 text-white border border-gray-700'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
            }`
          }
        >
          <Settings size={18} />
          Einstellungen
        </NavLink>
      </div>
    </aside>
  );
}
