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
    tone: 'hover:border-emerald-500/50 hover:text-emerald-700 dark:hover:text-emerald-300',
  },
  {
    id: 'high_acceleration',
    label: 'High acceleration',
    icon: Zap,
    tone: 'hover:border-cyan-500/50 hover:text-cyan-700 dark:hover:text-cyan-300',
  },
  {
    id: 'potential_fall',
    label: 'Potential fall',
    icon: AlertTriangle,
    tone: 'hover:border-amber-500/60 hover:text-amber-700 dark:hover:text-amber-300',
  },
  {
    id: 'sos_cancel',
    label: 'Physical SOS cancel',
    icon: ShieldCheck,
    tone: 'hover:border-emerald-500/60 hover:text-emerald-700 dark:hover:text-emerald-300',
  },
  {
    id: 'countdown_expire',
    label: 'Countdown expiry',
    icon: Clock,
    tone: 'hover:border-red-500/60 hover:text-red-700 dark:hover:text-red-300',
  },
  {
    id: 'emergency_alert',
    label: 'Emergency alert',
    icon: Siren,
    tone: 'border-red-500/35 text-red-700 dark:text-red-300 hover:bg-red-500/10',
  },
  {
    id: 'disconnect',
    label: 'Device disconnection',
    icon: WifiOff,
    tone: 'hover:border-slate-500/60',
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
      className="mb-5 rounded-2xl border border-amber-500/45 bg-amber-500/10 p-4 dark:bg-amber-500/10"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/90 text-navy-950">
            <FlaskConical className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
              Demo Mode — Simulated Data Only
            </div>
            <p className="text-[11px] text-amber-800/90 dark:text-amber-200/80">
              All readings and events below are simulated locally and stored separately from live hardware data. No real ntfy alerts are sent.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDemoStreaming(!demoStreaming)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-white/80 px-2.5 py-1.5 text-xs font-medium text-amber-900 hover:bg-white dark:bg-navy-900/70 dark:text-amber-200 dark:hover:bg-navy-800"
          >
            {demoStreaming ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{demoStreaming ? 'Pause stream' : 'Resume stream'}</span>
          </button>
          <button
            type="button"
            onClick={resetDemoState}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-white/80 px-2.5 py-1.5 text-xs font-medium text-amber-900 hover:bg-white dark:bg-navy-900/70 dark:text-amber-200 dark:hover:bg-navy-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('live')}
            className="rounded-lg bg-navy-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-navy-800 dark:bg-white dark:text-navy-950"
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
              className={`inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-white/85 px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors dark:bg-navy-900/80 dark:text-slate-100 ${s.tone}`}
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
