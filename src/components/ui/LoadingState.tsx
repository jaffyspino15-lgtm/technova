import { Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Connecting to FallGuard…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white/80 px-5 py-8 text-sm text-slate-600 dark:border-navy-700 dark:bg-navy-850/80 dark:text-slate-300"
    >
      <Loader2 className="h-4 w-4 animate-spin text-cyan-500 motion-decorative" />
      <span>{label}</span>
    </div>
  );
}
