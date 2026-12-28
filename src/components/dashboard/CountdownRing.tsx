import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { CountdownState } from '../../utils/eventState';

export function CountdownRing({ countdown }: { countdown: CountdownState }) {
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const progress =
    countdown.phase === 'potential_fall'
      ? Math.max(0, Math.min(1, countdown.remainingSeconds / countdown.windowSeconds))
      : countdown.phase === 'alert'
        ? 0
        : 1;
  const dashOffset = circumference * (1 - progress);

  const ringColor =
    countdown.phase === 'alert'
      ? '#ef4444'
      : countdown.phase === 'potential_fall'
        ? '#f59e0b'
        : countdown.phase === 'cancelled'
          ? '#10b981'
          : '#06b6d4';

  const statusText =
    countdown.phase === 'alert'
      ? 'ALERT ESCALATED'
      : countdown.phase === 'potential_fall'
        ? 'PENDING CANCEL WINDOW'
        : countdown.phase === 'cancelled'
          ? 'CANCELLED BY SOS'
          : 'STANDBY';

  return (
    <div className="relative flex flex-col items-center justify-center">
      <div className="relative h-48 w-48">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            className="text-slate-200 dark:text-navy-800"
          />
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className={countdown.phase === 'alert' ? '' : 'transition-all duration-300'}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          {countdown.phase === 'potential_fall' ? (
            <>
              <span className="font-mono text-5xl font-bold text-amber-500 tabular-nums">
                {Math.ceil(countdown.remainingSeconds)}
              </span>
              <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                seconds left
              </span>
            </>
          ) : countdown.phase === 'alert' ? (
            <>
              <ShieldAlert className="h-10 w-10 text-red-500" />
              <span className="mt-1.5 text-sm font-bold text-red-500">0s</span>
            </>
          ) : countdown.phase === 'cancelled' ? (
            <>
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              <span className="mt-1.5 text-xs font-semibold text-emerald-500">Cleared</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-10 w-10 text-cyan-500" />
              <span className="mt-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                10s Window
              </span>
            </>
          )}
        </div>
      </div>

      <div
        className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold tracking-wider ${
          countdown.phase === 'alert'
            ? 'bg-red-500/15 text-red-600 dark:text-red-300'
            : countdown.phase === 'potential_fall'
              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              : countdown.phase === 'cancelled'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
        }`}
      >
        {countdown.phase === 'potential_fall' && <AlertTriangle className="h-3.5 w-3.5" />}
        <span>{statusText}</span>
      </div>
    </div>
  );
}
