import {
  Activity,
  Bell,
  Cpu,
  History,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { RouteId } from '../../types/fallguard';
import { useFallGuard } from '../../hooks/useFallGuard';

interface NavItem {
  id: RouteId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'fall-detection', label: 'Fall Detection', icon: Activity },
  { id: 'alerts', label: 'Alert Center', icon: Bell },
  { id: 'device', label: 'Device Details', icon: Cpu },
  { id: 'history', label: 'Event History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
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
    <div className="flex h-full flex-col bg-white dark:bg-navy-900 border-r border-slate-200 dark:border-navy-700/80">
      {/* Brand */}
      <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-slate-200/80 dark:border-navy-800">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-glow ${
              isEmergencyActive
                ? 'bg-red-600 shadow-glow-red'
                : 'bg-gradient-to-br from-cyan-500 to-teal-500'
            }`}
          >
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900 dark:text-white leading-none">
              FallGuard
            </div>
            <div className="mt-1 text-[11px] font-medium text-cyan-600 dark:text-cyan-400">
              Smart ID Card Monitor
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-navy-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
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
              className={`w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-cyan-500/12 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300 border border-cyan-500/25'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-navy-800/80 dark:hover:text-white border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {showEmergencyBadge && (
                <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  {emergencyCount}
                </span>
              )}
              {showCountdownDot && (
                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-navy-950 font-mono">
                  {countdown.remainingSeconds}s
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom mode indicator */}
      <div className="border-t border-slate-200/80 dark:border-navy-800 p-4">
        <div
          className={`rounded-xl border p-3 text-xs ${
            mode === 'demo'
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
              : 'border-cyan-500/25 bg-cyan-500/5 text-slate-700 dark:text-slate-300'
          }`}
        >
          <div className="font-semibold flex items-center justify-between">
            <span>{mode === 'demo' ? 'Demo Mode Active' : 'Live Mode'}</span>
            <span
              className={`h-2 w-2 rounded-full ${
                mode === 'demo' ? 'bg-amber-500' : 'bg-cyan-500'
              }`}
            />
          </div>
          <p className="mt-1 text-[11px] opacity-85 leading-relaxed">
            {mode === 'demo'
              ? 'Simulated telemetry and events are isolated from live hardware records.'
              : 'Showing real device/ntfy data only. No synthetic readings are displayed.'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-navy-950/70 backdrop-blur-sm"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">{content}</aside>
        </div>
      )}
    </>
  );
}
