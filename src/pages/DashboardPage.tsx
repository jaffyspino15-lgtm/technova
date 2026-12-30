import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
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
    return { label: 'Awaiting Telemetry', variant: 'neutral' as const, icon: HelpCircle };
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
    <div className="space-y-8 animate-fade-in">
      {/* Editorial Monitoring Status Strip */}
      <section
        aria-label="Monitoring status summary"
        className={`flex flex-wrap items-center justify-between gap-5 border border-l-[3px] p-5 sm:p-6 ${
          isEmergencyActive
            ? 'border-[#FECACA] border-l-[#DC2626] bg-[#FEF2F2]'
            : countdown.phase === 'potential_fall'
              ? 'border-[#FDE68A] border-l-[#D97706] bg-[#FFFBEB]'
              : device.monitoringState === 'normal'
                ? 'border-[#D5E2F2] border-l-[#059669] bg-[#F5F8FC]'
                : 'border-[#D5E2F2] border-l-[#2563EB] bg-[#F5F8FC]'
        }`}
      >
        <div className="flex items-start gap-4 max-w-2xl">
          <span
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center border ${
              isEmergencyActive
                ? 'border-[#DC2626] bg-[#DC2626] text-white'
                : countdown.phase === 'potential_fall'
                  ? 'border-[#D97706] bg-[#D97706] text-white'
                  : device.monitoringState === 'normal'
                    ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                    : 'border-[#BFDBFE] bg-[#EAF2FF] text-[#2563EB]'
            }`}
          >
            <MonitoringIcon className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] font-bold tracking-[-0.015em] text-[#14243B]">
                {device.name}
              </span>
              <Badge variant={monitoringBadge.variant}>{monitoringBadge.label}</Badge>
              {mode === 'demo' && <Badge variant="amber">Simulated</Badge>}
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#64748B]">
              {isEmergencyActive
                ? 'Emergency fall alert state is active. Inspect the wearer status and review Alert Center immediately.'
                : countdown.phase === 'potential_fall'
                  ? `Potential fall detected. The physical SOS button (GPIO 25) must be pressed within ${Math.ceil(countdown.remainingSeconds)}s to cancel on the device.`
                  : device.monitoringState === 'normal'
                    ? 'Continuously evaluating MPU6050 resultant acceleration magnitude against the 22 m/s² fall threshold.'
                    : 'No live telemetry received yet. Existing firmware only publishes fall alerts to ntfy unless telemetry reporting is enabled.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'live' && !device.telemetrySupported && (
            <button
              type="button"
              onClick={() => setMode('demo')}
              className="inline-flex items-center gap-1.5 bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>Open Demo Mode</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('fall-detection')}
            className="inline-flex items-center gap-1.5 border border-[#D5E2F2] bg-white px-4 py-2 text-xs font-semibold text-[#14243B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
          >
            <span>Fall Detection</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Hairline-divided Architectural KPI Strip */}
      <section
        aria-label="Key telemetry metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-[#D5E2F2] bg-white shadow-subtle divide-y sm:divide-y-0 sm:divide-x divide-[#D5E2F2]"
      >
        {/* Device Connectivity */}
        <div className="p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#64748B] flex items-center gap-1.5">
              Device Status
              <Tooltip content="Computed using a last-seen timeout. Shows Unknown until the ESP32 sends a telemetry heartbeat." />
            </span>
            <ConnIcon
              className={`h-4 w-4 ${
                device.connectivity === 'online'
                  ? 'text-[#059669]'
                  : device.connectivity === 'offline'
                    ? 'text-[#DC2626]'
                    : 'text-[#64748B]'
              }`}
            />
          </div>
          <div
            className={`mt-3 text-[28px] font-extrabold tracking-[-0.03em] capitalize leading-none ${
              device.connectivity === 'online'
                ? 'text-[#047857]'
                : device.connectivity === 'offline'
                  ? 'text-[#B91C1C]'
                  : 'text-[#14243B]'
            }`}
          >
            {device.connectivity}
          </div>
          <div className="mt-2.5 font-mono text-[11px] text-[#64748B]">
            Timeout: {preferences.offlineTimeoutSeconds}s
          </div>
        </div>

        {/* Magnitude */}
        <div className={`p-6 ${magnitudeExceeded ? 'bg-[#FEF2F2]/60' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#64748B] flex items-center gap-1.5">
              Magnitude
              <Tooltip content="Resultant acceleration calculated as sqrt(ax² + ay² + az²) from the MPU6050 sensor." />
            </span>
            <Gauge className={`h-4 w-4 ${magnitudeExceeded ? 'text-[#DC2626]' : 'text-[#2563EB]'}`} />
          </div>
          <div className="mt-3 font-mono text-[28px] font-semibold tracking-[-0.02em] text-[#14243B] leading-none tabular-nums">
            {latest?.magnitude !== null && latest?.magnitude !== undefined
              ? latest.magnitude.toFixed(2)
              : '—'}
            {latest?.magnitude !== null && latest?.magnitude !== undefined && (
              <span className="ml-1.5 text-xs font-normal text-[#64748B]">m/s²</span>
            )}
          </div>
          <div className="mt-2.5 font-mono text-[11px] text-[#64748B]">
            {latest ? (latest.simulated ? 'Simulated reading' : 'Live telemetry') : 'No telemetry reported'}
          </div>
        </div>

        {/* Threshold */}
        <div className="p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#64748B] flex items-center gap-1.5">
              Fall Threshold
              <Tooltip content="Firmware default trigger threshold. Changing dashboard reference settings does not reprogram the ESP32." />
            </span>
            <Activity className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <div className="mt-3 font-mono text-[28px] font-semibold tracking-[-0.02em] text-[#14243B] leading-none tabular-nums">
            {threshold}
            <span className="ml-1.5 text-xs font-normal text-[#64748B]">m/s²</span>
          </div>
          <div className="mt-2.5 font-mono text-[11px] text-[#64748B]">
            Cancel window: {FIRMWARE_SPECS.cancellationWindowSeconds}s (GPIO 25)
          </div>
        </div>

        {/* Last Communication */}
        <div className="p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#64748B]">
              Last Contact
            </span>
            <Clock className="h-4 w-4 text-[#2563EB]" />
          </div>
          <div className="mt-3 text-[20px] font-bold tracking-[-0.02em] text-[#14243B] leading-tight">
            {formatRelativeTime(device.lastSeenAt)}
          </div>
          <div className="mt-2.5 truncate font-mono text-[10.5px] text-[#64748B]">
            {formatLocalDateTime(device.lastSeenAt)}
          </div>
        </div>
      </section>

      {/* Main Chart + Side Rail */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Real-Time Acceleration Telemetry"
            subtitle="Magnitude √(ax² + ay² + az²) against the 22 m/s² fall trigger threshold"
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

          {/* Sharp X / Y / Z readout strip */}
          <div className="grid grid-cols-3 divide-x divide-[#D5E2F2] border-t border-[#D5E2F2] bg-[#F5F8FC]">
            {[
              { label: 'X-Axis (ax)', val: latest?.ax, color: 'text-[#0284C7]' },
              { label: 'Y-Axis (ay)', val: latest?.ay, color: 'text-[#64748B]' },
              { label: 'Z-Axis (az)', val: latest?.az, color: 'text-[#14243B]' },
            ].map((axis) => (
              <div key={axis.label} className="px-5 py-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#64748B]">
                  {axis.label}
                </div>
                <div className={`mt-1 font-mono text-sm sm:text-base font-semibold tabular-nums ${axis.color}`}>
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
                  className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#2563EB] hover:underline"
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
              <ul className="divide-y divide-[#D5E2F2]">
                {recentAlerts.map((alert) => (
                  <li key={alert.id} className="px-5 py-3.5 hover:bg-[#F5F8FC] transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="truncate text-[12.5px] font-bold text-[#14243B]">
                            {alert.title}
                          </span>
                          {alert.simulated && <Badge variant="amber">SIM</Badge>}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11.5px] text-[#64748B]">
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
                    <div className="mt-1.5 font-mono text-[10px] text-[#64748B]">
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
