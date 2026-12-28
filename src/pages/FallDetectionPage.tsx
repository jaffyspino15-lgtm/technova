import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useFallGuard } from '../hooks/useFallGuard';
import { FIRMWARE_SPECS } from '../constants/hardware';
import { formatLocalDateTime, formatMs2 } from '../utils/format';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { CountdownRing } from '../components/dashboard/CountdownRing';

export function FallDetectionPage() {
  const {
    mode,
    countdown,
    device,
    events,
    triggerDemoScenario,
    isEmergencyActive,
  } = useFallGuard();

  const relevantEvents = events.filter((e) =>
    ['potential_fall', 'cancelled', 'escalated'].includes(e.type),
  );
  const cancelledEvents = relevantEvents.filter((e) => e.status === 'cancelled');
  const escalatedEvents = relevantEvents.filter((e) => e.status === 'escalated');

  const phaseCards = [
    {
      id: 'normal',
      title: 'Normal State',
      desc: 'MPU6050 magnitude remains below 22 m/s². Device stays silent and continues sampling.',
      active:
        countdown.phase === 'normal' &&
        (device.monitoringState === 'normal' || device.monitoringState === 'unknown'),
      color: 'emerald',
      icon: ShieldCheck,
    },
    {
      id: 'potential_fall',
      title: 'Potential Fall',
      desc: 'Impact ≥ 22 m/s² starts a 10-second cancellation window. LED & buzzer pulse every 250 ms.',
      active: countdown.phase === 'potential_fall',
      color: 'amber',
      icon: AlertTriangle,
    },
    {
      id: 'alert',
      title: 'Alert Escalated',
      desc: 'If the physical SOS button is not pressed within 10 seconds, an urgent ntfy alert is published.',
      active: countdown.phase === 'alert' || device.monitoringState === 'alert',
      color: 'red',
      icon: ShieldAlert,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Phase overview */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {phaseCards.map((p) => {
          const Icon = p.icon;
          const activeClasses =
            p.color === 'red'
              ? 'border-red-500/70 bg-red-500/10 shadow-glow-red'
              : p.color === 'amber'
                ? 'border-amber-500/70 bg-amber-500/10'
                : 'border-emerald-500/60 bg-emerald-500/10';
          return (
            <Card key={p.id} className={`p-5 ${p.active ? activeClasses : 'opacity-80'}`}>
              <div className="flex items-center justify-between gap-2">
                <Icon
                  className={`h-5 w-5 ${
                    p.color === 'red'
                      ? 'text-red-500'
                      : p.color === 'amber'
                        ? 'text-amber-500'
                        : 'text-emerald-500'
                  }`}
                />
                {p.active && (
                  <Badge variant={p.color === 'red' ? 'red' : p.color === 'amber' ? 'amber' : 'green'}>
                    Active
                  </Badge>
                )}
              </div>
              <h2 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{p.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {p.desc}
              </p>
            </Card>
          );
        })}
      </div>

      {/* Main countdown panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card emergency={isEmergencyActive}>
          <CardHeader
            title="10-Second Cancellation Window"
            subtitle="Mirrors ESP32 fall verification countdown when telemetry is available"
            icon={<Activity className="h-4 w-4" />}
            action={mode === 'demo' ? <Badge variant="amber">SIMULATED</Badge> : undefined}
          />
          <div className="flex flex-col items-center px-6 py-8">
            <CountdownRing countdown={countdown} />

            <div className="mt-6 w-full grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/60 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Event Acceleration
                </div>
                <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white">
                  {formatMs2(countdown.peakAcceleration)}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/60 p-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Trigger Threshold
                </div>
                <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white">
                  {FIRMWARE_SPECS.defaultFallThresholdMs2} m/s²
                </div>
              </div>
            </div>

            {mode === 'demo' && (
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerDemoScenario('potential_fall')}
                  className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-navy-950 hover:bg-amber-400 transition-colors"
                >
                  Simulate Potential Fall
                </button>
                <button
                  type="button"
                  disabled={countdown.phase !== 'potential_fall'}
                  onClick={() => triggerDemoScenario('sos_cancel')}
                  className="rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Simulate Physical SOS Cancel
                </button>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="How Cancellation Works"
            subtitle="Important hardware vs. dashboard capability boundary"
            icon={<Info className="h-4 w-4" />}
          />
          <div className="space-y-4 p-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/8 p-4">
              <div className="font-semibold text-cyan-800 dark:text-cyan-200">
                Pressing the Physical SOS Button Cancels the Pending Alert
              </div>
              <p className="mt-1.5">
                When the MPU6050 reads an acceleration magnitude of{' '}
                <strong className="font-mono">≥ 22 m/s²</strong>, the ESP32 starts a{' '}
                <strong>10-second cancellation window</strong>, blinking the LED (GPIO 26) and pulsing
                the buzzer (GPIO 27) every <strong>250 ms</strong>. Pressing the physical SOS button
                on <strong>GPIO 25</strong> cancels the pending alert directly on the wearable ID card.
              </p>
            </div>

            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
              <div className="font-semibold text-amber-900 dark:text-amber-200">
                Dashboard Cannot Physically Cancel Device Alerts
              </div>
              <p className="mt-1.5">
                The existing ESP32 firmware does not expose a command endpoint to cancel an active
                countdown remotely. Therefore, this dashboard intentionally does{' '}
                <strong>not</strong> display a “Cancel Alert” button for live hardware. Remote
                cancellation would require adding authenticated two-way firmware support.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-3.5">
                <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Cancelled</span>
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white">
                  {cancelledEvents.length}
                </div>
              </div>
              <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3.5">
                <div className="flex items-center gap-1.5 text-red-700 dark:text-red-300 font-semibold">
                  <ShieldAlert className="h-4 w-4" />
                  <span>Escalated</span>
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-white">
                  {escalatedEvents.length}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Cancelled & Escalated Event Summary */}
      <Card>
        <CardHeader
          title="Recent Fall Detection Events"
          subtitle="Cancelled, pending, and escalated events in current mode"
          action={<Badge variant={mode === 'demo' ? 'amber' : 'cyan'}>{mode === 'demo' ? 'Simulated' : 'Live'}</Badge>}
        />
        {relevantEvents.length === 0 ? (
          <EmptyState
            icon={<Activity className="h-5 w-5" />}
            title="No fall detection events yet"
            description="When a potential fall, SOS cancellation, or escalated alert is recorded, it will appear here with the peak acceleration when available."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-navy-700 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Timestamp (Local)</th>
                  <th className="px-5 py-3 font-semibold">Event</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Acceleration</th>
                  <th className="px-5 py-3 font-semibold">Origin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                {relevantEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-navy-800/40">
                    <td className="px-5 py-3 font-mono whitespace-nowrap">
                      {formatLocalDateTime(ev.timestamp)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{ev.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{ev.description}</div>
                    </td>
                    <td className="px-5 py-3">
                      <Badge
                        variant={
                          ev.status === 'escalated'
                            ? 'red'
                            : ev.status === 'cancelled'
                              ? 'green'
                              : 'amber'
                        }
                      >
                        {ev.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 font-mono whitespace-nowrap">
                      {formatMs2(ev.peakAcceleration)}
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={ev.simulated ? 'amber' : 'cyan'}>
                        {ev.simulated ? 'SIMULATED' : ev.source.toUpperCase()}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
