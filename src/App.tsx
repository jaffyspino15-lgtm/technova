import { useEffect, useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import type { RouteId } from './types/fallguard';
import { FallGuardProvider, useFallGuard } from './hooks/useFallGuard';
import { useTheme } from './hooks/useTheme';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DemoControlBar } from './components/layout/DemoControlBar';
import { ErrorBanner } from './components/ui/ErrorBanner';
import { LoadingState } from './components/ui/LoadingState';
import { PrototypeNotice } from './components/dashboard/PrototypeNotice';
import { DashboardPage } from './pages/DashboardPage';
import { FallDetectionPage } from './pages/FallDetectionPage';
import { AlertCenterPage } from './pages/AlertCenterPage';
import { DeviceDetailsPage } from './pages/DeviceDetailsPage';
import { EventHistoryPage } from './pages/EventHistoryPage';
import { SettingsPage } from './pages/SettingsPage';

const VALID_ROUTES: RouteId[] = [
  'dashboard',
  'fall-detection',
  'alerts',
  'device',
  'history',
  'settings',
];

function readRouteFromHash(): RouteId {
  const raw = window.location.hash.replace(/^#\/?/, '') as RouteId;
  return VALID_ROUTES.includes(raw) ? raw : 'dashboard';
}

function Shell() {
  const [route, setRoute] = useState<RouteId>(() => readRouteFromHash());
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const {
    mode,
    setMode,
    backendStatus,
    backendError,
    isEmergencyActive,
    emergencyBannerDismissed,
    acknowledgeAlertBanner,
    statusMessage,
    dismissStatusMessage,
  } = useFallGuard();

  useEffect(() => {
    const onHash = () => setRoute(readRouteFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = (next: RouteId) => {
    setRoute(next);
    window.location.hash = `#/${next}`;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <div
      data-emergency={isEmergencyActive ? 'true' : 'false'}
      className="min-h-screen bg-slate-50 text-slate-900 dark:bg-navy-950 dark:text-slate-100 bg-grid-navy"
    >
      <Sidebar
        activeRoute={route}
        onNavigate={navigate}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <TopBar
          activeRoute={route}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {/* Emergency sticky alert notice (no decorative motion) */}
          {isEmergencyActive && !emergencyBannerDismissed && (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500 bg-red-600 px-5 py-3.5 text-white shadow-glow-red"
            >
              <div className="flex items-center gap-3">
                <ShieldAlert className="h-5 w-5 shrink-0" />
                <div className="text-xs sm:text-sm font-semibold">
                  {mode === 'demo'
                    ? 'SIMULATED EMERGENCY ALERT ACTIVE — Review Demo Alert Center.'
                    : 'EMERGENCY FALL ALERT ACTIVE — Check Alert Center immediately.'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('alerts')}
                  className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50"
                >
                  Open Alert Center
                </button>
                <button
                  type="button"
                  onClick={acknowledgeAlertBanner}
                  aria-label="Dismiss emergency banner"
                  className="rounded-lg p-1.5 hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Backend status banner in Live mode */}
          {mode === 'live' && backendStatus === 'checking' && (
            <div className="mb-5">
              <LoadingState label="Checking optional FallGuard backend…" />
            </div>
          )}
          {mode === 'live' && backendStatus === 'offline' && backendError && (
            <div className="mb-5">
              <ErrorBanner
                message={backendError}
                action={
                  <button
                    type="button"
                    onClick={() => setMode('demo')}
                    className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-navy-950 hover:bg-amber-400"
                  >
                    Switch to Demo Mode
                  </button>
                }
              />
            </div>
          )}

          {/* Explicit Demo Mode Controls */}
          <DemoControlBar />

          {/* Active Route */}
          {route === 'dashboard' && <DashboardPage onNavigate={navigate} />}
          {route === 'fall-detection' && <FallDetectionPage />}
          {route === 'alerts' && <AlertCenterPage />}
          {route === 'device' && <DeviceDetailsPage />}
          {route === 'history' && <EventHistoryPage />}
          {route === 'settings' && <SettingsPage theme={theme} onToggleTheme={toggleTheme} />}

          <PrototypeNotice />
        </main>
      </div>

      {/* Transient toast notification */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-4 right-4 z-50 flex max-w-sm items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-xl backdrop-blur-md ${
            statusMessage.kind === 'error'
              ? 'border-red-500/50 bg-red-950/90 text-red-100'
              : statusMessage.kind === 'success'
                ? 'border-emerald-500/50 bg-emerald-950/90 text-emerald-100'
                : 'border-cyan-500/40 bg-navy-900/95 text-slate-100'
          }`}
        >
          <span className="flex-1 leading-relaxed">{statusMessage.text}</span>
          <button
            type="button"
            onClick={dismissStatusMessage}
            aria-label="Close message"
            className="rounded p-0.5 hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <FallGuardProvider>
      <Shell />
    </FallGuardProvider>
  );
}
