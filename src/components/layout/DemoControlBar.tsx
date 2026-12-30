import {
  Activity,
  AlertTriangle,
  Clock,
  FlaskConical,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Siren,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useFallGuard } from '../../hooks/useFallGuard';
import type { DemoScenario } from '../../types/fallguard';

const SCENARIOS: {
  id: DemoScenario;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}[] = [
  {
    id: 'normal_movement',
    label: 'Normal movement',
    icon: Activity,
    tone: 'hover:border-[#059669] hover:text-[#047857]',
  },
  {
    id: 'high_acceleration',
    label: 'High acceleration',
    icon: Zap,
    tone: 'hover:border-[#2563EB] hover:text-[#2563EB]',
  },
  {
    id: 'potential_fall',
    label: 'Potential fall',
    icon: AlertTriangle,
    tone: 'hover:border-[#D97706] hover:text-[#B45309]',
  },
  {
    id: 'sos_cancel',
    label: 'Physical SOS cancel',
    icon: ShieldCheck,
    tone: 'hover:border-[#059669] hover:text-[#047857]',
  },
  {
    id: 'countdown_expire',
    label: 'Countdown expiry',
    icon: Clock,
    tone: 'hover:border-[#DC2626] hover:text-[#B91C1C]',
  },
  {
    id: 'emergency_alert',
    label: 'Emergency alert',
    icon: Siren,
    tone: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]',
  },
  {
    id: 'disconnect',
    label: 'Device disconnection',
    icon: WifiOff,
    tone: 'hover:border-[#14243B] hover:text-[#14243B]',
  },
];

export function DemoControlBar() {
  const {
    mode,
    setMode,
    demoStreaming,
    setDemoStreaming,
    triggerDemoScenario,
    resetDemoState,
  } = useFallGuard();

  if (mode !== 'demo') return null;

  return (
    <section
      aria-label="Demo mode simulation controls"
      className="mb-6 border border-[#BFDBFE] border-l-[3px] border-l-[#2563EB] bg-[#EAF2FF] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#D5E2F2]">
        <div className="flex items-start gap-2.5">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
          <div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#14243B]">
              Simulation Sandbox — Demo Mode Active
            </div>
            <p className="mt-0.5 text-[11.5px] text-[#64748B]">
              Readings and events below are simulated locally and kept strictly separate from live records. No real ntfy alerts are sent.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDemoStreaming(!demoStreaming)}
            className="inline-flex items-center gap-1.5 border border-[#D5E2F2] bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-[#14243B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
          >
            {demoStreaming ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{demoStreaming ? 'Pause stream' : 'Resume stream'}</span>
          </button>
          <button
            type="button"
            onClick={resetDemoState}
            className="inline-flex items-center gap-1.5 border border-[#D5E2F2] bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-[#14243B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('live')}
            className="bg-[#14243B] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#2563EB] transition-colors"
          >
            Exit Demo
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {SCENARIOS.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => triggerDemoScenario(s.id)}
              className={`inline-flex items-center gap-1.5 border border-[#D5E2F2] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#14243B] transition-colors ${s.tone}`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
