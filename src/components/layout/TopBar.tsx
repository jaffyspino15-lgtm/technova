import {
  FlaskConical,
  Menu,
  Radio,
  RefreshCw,
  Wifi,
  WifiOff,
  HelpCircle,
} from 'lucide-react';
import type { RouteId } from '../../types/fallguard';
import { useFallGuard } from '../../hooks/useFallGuard';
import { Badge } from '../ui/Badge';

const ROUTE_TITLES: Record<RouteId, { code: string; title: string; subtitle: string }> = {
  dashboard: {
    code: 'SYS / 01',
    title: 'Monitoring Dashboard',
    subtitle: 'ESP32 smart ID card telemetry & fall monitoring overview',
  },
  'fall-detection': {
    code: 'SYS / 02',
    title: 'Fall Detection',
    subtitle: 'Monitoring state, 10-second cancellation window & event outcomes',
  },
  alerts: {
    code: 'SYS / 03',
    title: 'Alert Center',
    subtitle: 'ntfy notification stream, filtering, subscriptions & manual test alerts',
  },
  device: {
    code: 'SYS / 04',
    title: 'Device Details',
    subtitle: 'ESP32 & MPU6050 hardware wiring, sensor configuration & constraints',
  },
  history: {
    code: 'SYS / 05',
    title: 'Event History',
    subtitle: 'Searchable log of normal, cancelled & escalated events with CSV export',
  },
  settings: {
    code: 'SYS / 06',
    title: 'Settings',
    subtitle: 'Dashboard preferences, ntfy subscription & firmware configuration guide',
  },
};

export function TopBar({
  activeRoute,
  onOpenMobileMenu,
}: {
  activeRoute: RouteId;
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
    <header className="sticky top-0 z-20 bg-white border-b border-[#D5E2F2]">
      {/* Restrained 2px precision accent bar */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-[#2563EB] via-[#38BDF8] to-[#D5E2F2]"
      />

      <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden border border-[#D5E2F2] bg-white p-2 text-[#14243B] hover:bg-[#F5F8FC] transition-colors"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="hidden sm:inline font-mono text-[10px] font-medium tracking-[0.12em] text-[#2563EB]">
                {meta.code}
              </span>
              <h1 className="truncate text-[17px] font-extrabold tracking-[-0.02em] text-[#14243B]">
                {meta.title}
              </h1>
            </div>
            <p className="hidden sm:block truncate text-[12px] text-[#64748B]">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Badge variant={connectivityVariant} className="hidden md:inline-flex">
            <ConnectivityIcon className="h-3 w-3" />
            <span>{device.connectivity}</span>
          </Badge>

          {/* Segmented Live / Demo switch */}
          <div
            role="group"
            aria-label="Data source mode"
            className="inline-flex items-center border border-[#D5E2F2] bg-[#F5F8FC] p-0.5"
          >
            <button
              type="button"
              onClick={() => setMode('live')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors ${
                mode === 'live'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#64748B] hover:text-[#14243B]'
              }`}
            >
              <Radio className="h-3 w-3" />
              <span>Live</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('demo')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors ${
                mode === 'demo'
                  ? 'bg-[#14243B] text-white'
                  : 'text-[#64748B] hover:text-[#14243B]'
              }`}
            >
              <FlaskConical className="h-3 w-3" />
              <span>Demo</span>
            </button>
          </div>

          {mode === 'live' && (
            <button
              type="button"
              onClick={() => void refreshBackend()}
              title={`Backend: ${backendStatus}. Click to refresh.`}
              aria-label="Refresh backend connection"
              className="border border-[#D5E2F2] bg-white p-2 text-[#14243B] hover:bg-[#EAF2FF] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${backendStatus === 'checking' ? 'animate-spin motion-decorative' : ''}`}
              />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
