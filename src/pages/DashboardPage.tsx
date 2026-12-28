import {
  Activity,
  AlertTriangle,
  Bell,
  Clock,
  FlaskConical,
  Gauge,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { RouteId } from '../types/fallguard';
import { useFallGuard } from '../hooks/useFallGuard';
import { FIRMWARE_SPECS } from '../constants/hardware';
import { formatLocalDateTime, formatMs2, formatRelativeTime } from '../utils/format';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Tooltip } from '../components/ui/Tooltip';
import { EmptyState } from '../components/ui/EmptyState';
import { AccelerationChart } from '../components/dashboard/AccelerationChart';
import { HardwareStatusCard } from '../components/dashboard/HardwareStatusCard';

export function DashboardPage({ onNavigate }: { onNavigate: (route: RouteId) => void }) {
  const {
    mode,
    setMode,
    device,
    telemetryHistory,
    alerts,
    countdown,
    preferences,
    isEmergencyActive,
  } = useFallGuard();

  const latest = device.latestTelemetry;
  const threshold = FIRMWARE_SPECS.defaultFallThresholdMs2;
  const magnitudeExceeded =
    latest?.magnitude !== null && latest?.magnitude !== undefined && latest.magnitude >= threshold;

  const monitoringBadge = (() => {
    if (device.monitoringState === 'alert' || countdown.phase === 'alert') {
      return { label: 'Emergency Alert', variant: 'red' as const, icon: ShieldAlert };
    }
    if (device.monitoringState === 'potential_fall' || countdown.phase === 'potential_fall') {
      return {
        label: `Potential Fall (${Math.ceil(countdown.remainingSeconds)}s)`,
        variant: 'amber' as const,
        icon: AlertTriangle,
      };
    }
    if (device.monitoringState === 'cancelled') {
      return { label: 'Cancelled by SOS', variant: 'green' as const, icon: ShieldCheck };
    }
    if (device.monitoringState === 'normal') {
      return { label: 'Active Monitoring', variant: 'green' as const, icon: ShieldCheck };
    }
    return { label: 'Unknown / Awaiting Telemetry', variant: 'neutral' as const, icon: HelpCircle };
  })();

  const MonitoringIcon = monitoringBadge.icon;
  const ConnIcon =
    device.connectivity === 'online'
      ? Wifi
      : device.connectivity === 'offline'
        ? WifiOff
        : HelpCircle;

  const recentAlerts = alerts.slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Prominent Monitoring Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 ${
          isEmergencyActive
            ? 'border-red-500/60 bg-red-500/12 text-red-900 dark:bg-red-950/35 dark:text-red-100'
            : countdown.phase === 'potential_fall'
              ? 'border-amber-500/55 bg-amber-500/10 text-amber-950 dark:text-amber-100'
              : device.monitoringState === 'normal'
                ? 'border-emerald-500/35 bg-emerald-500/8 text-emerald-950 dark:text-emerald-100'
                : 'border-slate-200 bg-white dark:border-navy-700 dark:bg-navy-850/90'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              isEmergencyActive
                ? 'bg-red-500 text-white'
                : countdown.phase === 'potential_fall'
                  ? 'bg-amber-500 text-navy-950'
                  : device.monitoringState === 'normal'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-200 text-slate-600 dark:bg-navy-800 dark:text-slate-300'
            }`}
          >
            <MonitoringIcon className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold tracking-tight">{device.name}</span>
              <Badge variant={monitoringBadge.variant}>{monitoringBadge.label}</Badge>
              {mode === 'demo' && <Badge variant="amber">SIMULATED</Badge>}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300/90 leading-relaxed">
              {isEmergencyActive
                ? 'Emergency fall alert state is active. Check the wearable wearer and review Alert Center details.'
                : countdown.phase === 'potential_fall'
                  ? `Potential fall detected. Physical SOS button (GPIO 25) must be pressed within ${Math.ceil(countdown.remainingSeconds)}s to cancel on the device.`
                  : device.monitoringState === 'normal'
                    ? 'Monitoring MPU6050 acceleration magnitude against the 22 m/s² fall threshold.'
                    : 'No live telemetry received yet. Existing firmware only publishes fall alerts to ntfy unless telemetry reporting is enabled.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'live' && !device.telemetrySupported && (
            <button
              type="button"
              onClick={() => setMode('demo')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/90 px-3.5 py-2 text-xs font-semibold text-navy-950 hover:bg-amber-300 transition-colors"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>Try Demo Mode</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('fall-detection')}
            className="rounded-xl border border-slate-300/80 bg-white/80 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-white dark:border-navy-600 dark:bg-navy-900 dark:text-slate-100 dark:hover:bg-navy-800 transition-colors"
          >
            Open Fall Detection
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              Device Status
              <Tooltip content="Computed using a last-seen timeout. Shows Unknown until the ESP32 sends a telemetry heartbeat." />
            </span>
            <ConnIcon
              className={`h-4 w-4 ${
                device.connectivity === 'online'
                  ? 'text-emerald-500'
                  : device.connectivity === 'offline'
                    ? 'text-red-500'
                    : 'text-slate-400'
              }`}
            />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold capitalize ${
                device.connectivity === 'online'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : device.connectivity === 'offline'
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {device.connectivity}
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Timeout window: {preferences.offlineTimeoutSeconds}s
          </div>
        </Card>

        <Card className="p-5" emergency={magnitudeExceeded}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              Latest Magnitude
              <Tooltip content="Resultant acceleration calculated as sqrt(ax² + ay² + az²) from the MPU6050 sensor." />
            </span>
            <Gauge className={`h-4 w-4 ${magnitudeExceeded ? 'text-red-500' : 'text-cyan-500'}`} />
          </div>
          <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 dark:text-white">
            {latest?.magnitude !== null && latest?.magnitude !== undefined
              ? `${latest.magnitude.toFixed(2)}`
              : '—'}
            {latest?.magnitude !== null && latest?.magnitude !== undefined && (
              <span className="ml-1 text-sm font-normal text-slate-500 dark:text-slate-400">m/s²</span>
            )}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {latest ? (
              <span>{latest.simulated ? 'Simulated reading' : 'Live telemetry'}</span>
            ) : (
              <span>No telemetry reported</span>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              Fall Threshold
              <Tooltip content="Firmware default trigger threshold. Changing dashboard reference settings does not reprogram the ESP32." />
            </span>
            <Activity className="h-4 w-4 text-teal-500" />
          </div>
          <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 dark:text-white">
            {threshold}
            <span className="ml-1 text-sm font-normal text-slate-500 dark:text-slate-400">m/s²</span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Cancel window: {FIRMWARE_SPECS.cancellationWindowSeconds}s (GPIO 25 SOS)
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Last Communication
            </span>
            <Clock className="h-4 w-4 text-cyan-500" />
          </div>
          <div className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white leading-snug">
            {formatRelativeTime(device.lastSeenAt)}
          </div>
          <div className="mt-1.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
            {formatLocalDateTime(device.lastSeenAt)}
          </div>
        </Card>
      </div>

      {/* Main Chart + XYZ Breakdown & Hardware Indicators */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Real-Time Acceleration"
            subtitle="Magnitude √(ax² + ay² + az²) vs. 22 m/s² fall detection threshold"
            icon={<Activity className="h-4 w-4" />}
            action={
              <Badge variant={mode === 'demo' ? 'amber' : telemetryHistory.length ? 'cyan' : 'neutral'}>
                {mode === 'demo' ? 'Simulated Stream' : telemetryHistory.length ? 'Live Stream' : 'Awaiting Data'}
              </Badge>
            }
          />
          <AccelerationChart
            data={telemetryHistory}
            threshold={threshold}
            showAxes={preferences.showAxesOnChart}
            isDemo={mode === 'demo'}
            isEmergency={isEmergencyActive}
            onEnableDemo={() => setMode('demo')}
          />

          {/* X / Y / Z cards */}
          <div className="grid grid-cols-3 gap-3 border-t border-slate-200/80 dark:border-navy-700/70 p-4">
            {[
              { label: 'X-Axis (ax)', val: latest?.ax, color: 'text-teal-600 dark:text-teal-400' },
              { label: 'Y-Axis (ay)', val: latest?.ay, color: 'text-purple-600 dark:text-purple-400' },
              { label: 'Z-Axis (az)', val: latest?.az, color: 'text-amber-600 dark:text-amber-400' },
            ].map((axis) => (
              <div
                key={axis.label}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-navy-700/70 dark:bg-navy-900/60"
              >
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {axis.label}
                </div>
                <div className={`mt-1 font-mono text-sm sm:text-base font-bold ${axis.color}`}>
                  {formatMs2(axis.val)}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <HardwareStatusCard device={device} />

          <Card>
            <CardHeader
              title="Recent Alerts"
              subtitle={mode === 'demo' ? 'Simulated alerts only' : 'Received ntfy & test alerts'}
              icon={<Bell className="h-4 w-4" />}
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('alerts')}
                  className="text-xs font-semibold text-cyan-600 hover:text-cyan-500 dark:text-cyan-400"
                >
                  View all
                </button>
              }
            />
            {recentAlerts.length === 0 ? (
              <EmptyState
                icon={<Bell className="h-5 w-5" />}
                title="No alerts recorded"
                description={
                  mode === 'demo'
                    ? 'Use the Demo Mode controls above to simulate a countdown expiry or emergency alert.'
                    : 'No real ntfy fall alerts or test notifications have been received yet.'
                }
              />
            ) : (
              <ul className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                {recentAlerts.map((alert) => (
                  <li key={alert.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {alert.title}
                          </span>
                          {alert.simulated && <Badge variant="amber">SIM</Badge>}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                          {alert.message}
                        </p>
                      </div>
                      <Badge
                        variant={
                          alert.type === 'emergency'
                            ? 'red'
                            : alert.type === 'cancelled'
                              ? 'green'
                              : alert.type === 'test'
                                ? 'cyan'
                                : 'neutral'
                        }
                      >
                        {alert.type}
                      </Badge>
                    </div>
                    <div className="mt-1.5 text-[10px] font-mono text-slate-400">
                      {formatLocalDateTime(alert.timestamp)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
