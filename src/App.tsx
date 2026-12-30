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
  useTheme();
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
      className="min-h-screen bg-white text-[#14243B]"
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
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-7 sm:px-6 lg:px-10">
          {/* Emergency sticky alert notice (sharp, zero decorative motion) */}
          {isEmergencyActive && !emergencyBannerDismissed && (
            <div
              role="alert"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-[#DC2626] bg-[#DC2626] px-5 py-3.5 text-white"
            >
              <div className="flex items-center gap-3">
                <ShieldAlert className="h-5 w-5 shrink-0" />
                <div className="text-xs sm:text-[13px] font-semibold">
                  {mode === 'demo'
                    ? 'SIMULATED EMERGENCY ALERT ACTIVE — Review Demo Alert Center.'
                    : 'EMERGENCY FALL ALERT ACTIVE — Check Alert Center immediately.'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('alerts')}
                  className="bg-white px-3 py-1.5 text-xs font-bold text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
                >
                  Open Alert Center
                </button>
                <button
                  type="button"
                  onClick={acknowledgeAlertBanner}
                  aria-label="Dismiss emergency banner"
                  className="p-1.5 hover:bg-white/15 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Backend status banner in Live mode */}
          {mode === 'live' && backendStatus === 'checking' && (
            <div className="mb-6">
              <LoadingState label="Checking optional VIGITAG backend…" />
            </div>
          )}
          {mode === 'live' && backendStatus === 'offline' && backendError && (
            <div className="mb-6">
              <ErrorBanner
                message={backendError}
                action={
                  <button
                    type="button"
                    onClick={() => setMode('demo')}
                    className="bg-[#14243B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2563EB] transition-colors"
                  >
                    Switch to Demo Mode
                  </button>
                }
              />
            </div>
          )}

          <DemoControlBar />

          {route === 'dashboard' && <DashboardPage onNavigate={navigate} />}
          {route === 'fall-detection' && <FallDetectionPage />}
          {route === 'alerts' && <AlertCenterPage />}
          {route === 'device' && <DeviceDetailsPage />}
          {route === 'history' && <EventHistoryPage />}
          {route === 'settings' && <SettingsPage />}

          <PrototypeNotice />
        </main>
      </div>

      {/* Transient toast notification */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-2.5 border px-4 py-3 text-xs font-medium shadow-elevated ${
            statusMessage.kind === 'error'
              ? 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
              : statusMessage.kind === 'success'
                ? 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#14243B] bg-[#14243B] text-white'
          }`}
        >
          <span className="flex-1 leading-relaxed">{statusMessage.text}</span>
          <button
            type="button"
            onClick={dismissStatusMessage}
            aria-label="Close message"
            className="p-0.5 hover:opacity-75 transition-opacity"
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
