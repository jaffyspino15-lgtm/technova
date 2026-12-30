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
      step: 'PHASE 01',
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
      step: 'PHASE 02',
      title: 'Potential Fall',
      desc: 'Impact ≥ 22 m/s² starts a 10-second cancellation window. LED & buzzer pulse every 250 ms.',
      active: countdown.phase === 'potential_fall',
      color: 'amber',
      icon: AlertTriangle,
    },
    {
      id: 'alert',
      step: 'PHASE 03',
      title: 'Alert Escalated',
      desc: 'If the physical SOS button is not pressed within 10 seconds, an urgent ntfy alert is published.',
      active: countdown.phase === 'alert' || device.monitoringState === 'alert',
      color: 'red',
      icon: ShieldAlert,
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Phase progression strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 border border-[#D5E2F2] bg-white shadow-subtle divide-y md:divide-y-0 md:divide-x divide-[#D5E2F2]">
        {phaseCards.map((p) => {
          const Icon = p.icon;
          const activeClasses =
            p.color === 'red'
              ? 'bg-[#FEF2F2] border-t-[3px] border-t-[#DC2626]'
              : p.color === 'amber'
                ? 'bg-[#FFFBEB] border-t-[3px] border-t-[#D97706]'
                : 'bg-[#EAF2FF]/65 border-t-[3px] border-t-[#2563EB]';
          return (
            <div key={p.id} className={`p-6 ${p.active ? activeClasses : 'opacity-75'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#64748B]">
                  {p.step}
                </span>
                {p.active ? (
                  <Badge variant={p.color === 'red' ? 'red' : p.color === 'amber' ? 'amber' : 'cyan'}>
                    Active
                  </Badge>
                ) : (
                  <Icon className="h-4 w-4 text-[#94A3B8]" />
                )}
              </div>
              <h2 className="mt-3 text-[15px] font-bold tracking-[-0.015em] text-[#14243B]">
                {p.title}
              </h2>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#64748B]">
                {p.desc}
              </p>
            </div>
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
            action={mode === 'demo' ? <Badge variant="amber">Simulated</Badge> : undefined}
          />
          <div className="flex flex-col items-center px-6 py-8">
            <CountdownRing countdown={countdown} />

            <div className="mt-6 w-full grid grid-cols-2 divide-x divide-[#D5E2F2] border border-[#D5E2F2] bg-[#F5F8FC] text-center">
              <div className="p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#64748B]">
                  Event Acceleration
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#14243B] tabular-nums">
                  {formatMs2(countdown.peakAcceleration)}
                </div>
              </div>
              <div className="p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#64748B]">
                  Trigger Threshold
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#14243B] tabular-nums">
                  {FIRMWARE_SPECS.defaultFallThresholdMs2} m/s²
                </div>
              </div>
            </div>

            {mode === 'demo' && (
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => triggerDemoScenario('potential_fall')}
                  className="bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
                >
                  Simulate Potential Fall
                </button>
                <button
                  type="button"
                  disabled={countdown.phase !== 'potential_fall'}
                  onClick={() => triggerDemoScenario('sos_cancel')}
                  className="border border-[#059669] bg-[#ECFDF5] px-4 py-2 text-xs font-semibold text-[#047857] hover:bg-[#D1FAE5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
            subtitle="Hardware vs. dashboard capability boundary"
            icon={<Info className="h-4 w-4" />}
          />
          <div className="space-y-4 p-6 text-[12.5px] leading-relaxed text-[#64748B]">
            <div className="border border-[#BFDBFE] border-l-[3px] border-l-[#2563EB] bg-[#EAF2FF] p-4">
              <div className="font-bold text-[#14243B]">
                Pressing the Physical SOS Button Cancels the Pending Alert
              </div>
              <p className="mt-1.5 text-[#14243B]/80">
                When the MPU6050 reads an acceleration magnitude of{' '}
                <strong className="font-mono">≥ 22 m/s²</strong>, the ESP32 starts a{' '}
                <strong>10-second cancellation window</strong>, blinking the LED (GPIO 26) and pulsing
                the buzzer (GPIO 27) every <strong>250 ms</strong>. Pressing the physical SOS button
                on <strong>GPIO 25</strong> cancels the pending alert directly on the wearable ID card.
              </p>
            </div>

            <div className="border border-[#FDE68A] border-l-[3px] border-l-[#D97706] bg-[#FFFBEB] p-4">
              <div className="font-bold text-[#92400E]">
                Dashboard Cannot Physically Cancel Device Alerts
              </div>
              <p className="mt-1.5 text-[#92400E]/90">
                The existing ESP32 firmware does not expose a command endpoint to cancel an active
                countdown remotely. Therefore, this dashboard intentionally does{' '}
                <strong>not</strong> display a “Cancel Alert” button for live hardware. Remote
                cancellation would require adding authenticated two-way firmware support.
              </p>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[#D5E2F2] border border-[#D5E2F2] bg-[#F5F8FC] mt-2">
              <div className="p-4">
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#047857] font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Cancelled</span>
                </div>
                <div className="mt-2 font-mono text-3xl font-semibold text-[#14243B] tabular-nums">
                  {cancelledEvents.length}
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#B91C1C] font-semibold">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Escalated</span>
                </div>
                <div className="mt-2 font-mono text-3xl font-semibold text-[#14243B] tabular-nums">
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
              <thead className="border-b border-[#D5E2F2] bg-[#F5F8FC] font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Timestamp (Local)</th>
                  <th className="px-5 py-3 font-semibold">Event</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Acceleration</th>
                  <th className="px-5 py-3 font-semibold">Origin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5E2F2]">
                {relevantEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#F5F8FC] transition-colors">
                    <td className="px-5 py-3.5 font-mono text-[#64748B] whitespace-nowrap">
                      {formatLocalDateTime(ev.timestamp)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-[#14243B]">{ev.title}</div>
                      <div className="mt-0.5 text-[11.5px] text-[#64748B]">{ev.description}</div>
                    </td>
                    <td className="px-5 py-3.5">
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
                    <td className="px-5 py-3.5 font-mono text-[#14243B] whitespace-nowrap tabular-nums">
                      {formatMs2(ev.peakAcceleration)}
                    </td>
                    <td className="px-5 py-3.5">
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
