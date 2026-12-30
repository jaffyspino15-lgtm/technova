import {
  Activity,
  Bell,
  Cpu,
  History,
  LayoutDashboard,
  Settings,
  X,
} from 'lucide-react';
import type { RouteId } from '../../types/fallguard';
import { useFallGuard } from '../../hooks/useFallGuard';
import { VigiTagLogo } from '../ui/VigiTagLogo';

interface NavItem {
  id: RouteId;
  index: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', index: '01', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'fall-detection', index: '02', label: 'Fall Detection', icon: Activity },
  { id: 'alerts', index: '03', label: 'Alert Center', icon: Bell },
  { id: 'device', index: '04', label: 'Device Details', icon: Cpu },
  { id: 'history', index: '05', label: 'Event History', icon: History },
  { id: 'settings', index: '06', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeRoute,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}: {
  activeRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { alerts, mode, isEmergencyActive, countdown } = useFallGuard();
  const emergencyCount = alerts.filter((a) => a.type === 'emergency').length;

  const content = (
    <div className="flex h-full flex-col bg-white border-r border-[#D5E2F2]">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-[#D5E2F2]">
        <button
          type="button"
          onClick={() => {
            onNavigate('dashboard');
            onCloseMobile();
          }}
          className="text-left focus-visible:outline-[#2563EB]"
        >
          <VigiTagLogo size={34} emergency={isEmergencyActive} />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-[#64748B] hover:bg-[#F5F8FC] hover:text-[#14243B] transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Section label */}
      <div className="px-5 pt-5 pb-2">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#64748B]">
          Navigation
        </span>
      </div>

      {/* Navigation items */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 pb-4 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          const showEmergencyBadge = item.id === 'alerts' && emergencyCount > 0;
          const showCountdownDot =
            item.id === 'fall-detection' && countdown.phase === 'potential_fall';

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              aria-current={active ? 'page' : undefined}
              className={`group relative w-full flex items-center justify-between gap-3 px-3 py-2.5 text-[13px] font-semibold transition-colors ${
                active
                  ? 'bg-[#EAF2FF] text-[#2563EB]'
                  : 'text-[#64748B] hover:bg-[#F5F8FC] hover:text-[#14243B]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-[2px] bg-[#2563EB]"
                />
              )}
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#2563EB]' : 'text-[#64748B] group-hover:text-[#14243B]'
                  }`}
                />
                <span>{item.label}</span>
              </span>
              <span className="flex items-center gap-2">
                {showEmergencyBadge && (
                  <span className="bg-[#DC2626] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                    {emergencyCount}
                  </span>
                )}
                {showCountdownDot && (
                  <span className="bg-[#D97706] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                    {countdown.remainingSeconds}s
                  </span>
                )}
                {!showEmergencyBadge && !showCountdownDot && (
                  <span className="font-mono text-[10px] text-[#94A3B8]">{item.index}</span>
                )}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom mode status block */}
      <div className="border-t border-[#D5E2F2] bg-[#F5F8FC] p-4">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#14243B]">
            {mode === 'demo' ? 'Demo Mode' : 'Live Feed'}
          </span>
          <span
            className={`h-2 w-2 ${mode === 'demo' ? 'bg-[#D97706]' : 'bg-[#2563EB]'}`}
            aria-hidden="true"
          />
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-[#64748B]">
          {mode === 'demo'
            ? 'Simulated telemetry is isolated from real hardware logs.'
            : 'Displaying verified device & ntfy records only.'}
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#14243B]/45"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-elevated">{content}</aside>
        </div>
      )}
    </>
  );
}
