import {
  FlaskConical,
  Menu,
  Moon,
  Radio,
  RefreshCw,
  Sun,
  Wifi,
  WifiOff,
  HelpCircle,
} from 'lucide-react';
import type { RouteId } from '../../types/fallguard';
import { useFallGuard } from '../../hooks/useFallGuard';
import { Badge } from '../ui/Badge';

const ROUTE_TITLES: Record<RouteId, { title: string; subtitle: string }> = {
  dashboard: { title: 'Monitoring Dashboard', subtitle: 'ESP32 smart ID card telemetry & fall monitoring overview' },
  'fall-detection': { title: 'Fall Detection', subtitle: 'Live monitoring state, 10-second cancellation window & event outcomes' },
  alerts: { title: 'Alert Center', subtitle: 'ntfy notification stream, filtering, subscriptions & manual test alerts' },
  device: { title: 'Device Details', subtitle: 'ESP32 & MPU6050 hardware wiring, sensor configuration & constraints' },
  history: { title: 'Event History', subtitle: 'Searchable log of normal, cancelled & escalated events with CSV export' },
  settings: { title: 'Settings', subtitle: 'Dashboard preferences, ntfy subscription & firmware configuration guide' },
};

export function TopBar({
  activeRoute,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
}: {
  activeRoute: RouteId;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
}) {
  const { mode, setMode, device, backendStatus, refreshBackend } = useFallGuard();
  const meta = ROUTE_TITLES[activeRoute];

  const connectivityVariant =
    device.connectivity === 'online'
      ? 'green'
      : device.connectivity === 'offline'
        ? 'red'
        : 'neutral';

  const ConnectivityIcon =
    device.connectivity === 'online'
      ? Wifi
      : device.connectivity === 'offline'
        ? WifiOff
        : HelpCircle;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/90 bg-white/90 backdrop-blur-md dark:border-navy-800 dark:bg-navy-950/85">
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {meta.title}
            </h1>
            <p className="hidden sm:block truncate text-xs text-slate-500 dark:text-slate-400">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Device connectivity pill */}
          <Badge variant={connectivityVariant} className="hidden md:inline-flex">
            <ConnectivityIcon className="h-3.5 w-3.5" />
            <span className="capitalize">{device.connectivity}</span>
          </Badge>

          {/* Live / Demo toggle */}
          <div
            role="group"
            aria-label="Data source mode"
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-navy-700 dark:bg-navy-900"
          >
            <button
              type="button"
              onClick={() => setMode('live')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'live'
                  ? 'bg-white text-cyan-700 shadow-sm dark:bg-cyan-500/20 dark:text-cyan-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              <span>Live</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('demo')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'demo'
                  ? 'bg-amber-400/90 text-navy-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>Demo</span>
            </button>
          </div>

          {mode === 'live' && (
            <button
              type="button"
              onClick={() => void refreshBackend()}
              title={`Backend: ${backendStatus}. Click to refresh.`}
              aria-label="Refresh backend connection"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800 transition-colors"
            >
              <RefreshCw
                className={`h-4 w-4 ${backendStatus === 'checking' ? 'animate-spin motion-decorative' : ''}`}
              />
            </button>
          )}

          {/* Theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
