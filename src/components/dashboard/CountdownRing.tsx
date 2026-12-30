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
      ? '#DC2626'
      : countdown.phase === 'potential_fall'
        ? '#D97706'
        : countdown.phase === 'cancelled'
          ? '#059669'
          : '#2563EB';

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
      <div className="relative h-48 w-48 border border-[#D5E2F2] bg-[#F5F8FC] p-2">
        {/* Sharp precision corner ticks */}
        <span aria-hidden="true" className="absolute top-0 left-0 h-2 w-2 border-t-2 border-l-2 border-[#2563EB]" />
        <span aria-hidden="true" className="absolute top-0 right-0 h-2 w-2 border-t-2 border-r-2 border-[#2563EB]" />
        <span aria-hidden="true" className="absolute bottom-0 left-0 h-2 w-2 border-b-2 border-l-2 border-[#2563EB]" />
        <span aria-hidden="true" className="absolute bottom-0 right-0 h-2 w-2 border-b-2 border-r-2 border-[#2563EB]" />

        <svg className="h-full w-full -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#D5E2F2"
            strokeWidth="8"
          />
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth="8"
            strokeLinecap="butt"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className={countdown.phase === 'alert' ? '' : 'transition-all duration-300'}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          {countdown.phase === 'potential_fall' ? (
            <>
              <span className="font-mono text-5xl font-semibold text-[#B45309] tabular-nums">
                {Math.ceil(countdown.remainingSeconds)}
              </span>
              <span className="mt-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#64748B]">
                seconds left
              </span>
            </>
          ) : countdown.phase === 'alert' ? (
            <>
              <ShieldAlert className="h-9 w-9 text-[#DC2626]" />
              <span className="mt-1.5 font-mono text-sm font-semibold text-[#DC2626]">0s</span>
            </>
          ) : countdown.phase === 'cancelled' ? (
            <>
              <CheckCircle2 className="h-9 w-9 text-[#059669]" />
              <span className="mt-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#047857]">
                Cleared
              </span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-9 w-9 text-[#2563EB]" />
              <span className="mt-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#64748B]">
                10s Window
              </span>
            </>
          )}
        </div>
      </div>

      <div
        className={`mt-3 inline-flex items-center gap-1.5 border px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
          countdown.phase === 'alert'
            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
            : countdown.phase === 'potential_fall'
              ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
              : countdown.phase === 'cancelled'
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                : 'border-[#BFDBFE] bg-[#EAF2FF] text-[#2563EB]'
        }`}
      >
        {countdown.phase === 'potential_fall' && <AlertTriangle className="h-3.5 w-3.5" />}
        <span>{statusText}</span>
      </div>
    </div>
  );
}
