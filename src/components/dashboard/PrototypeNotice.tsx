import { ShieldAlert } from 'lucide-react';
import { PROTOTYPE_DISCLAIMER } from '../../constants/hardware';

export function PrototypeNotice() {
  return (
    <footer className="mt-8 rounded-2xl border border-slate-200/90 bg-slate-100/70 px-4 py-3 text-xs text-slate-600 dark:border-navy-700/70 dark:bg-navy-900/60 dark:text-slate-400">
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
        <p className="leading-relaxed">{PROTOTYPE_DISCLAIMER}</p>
      </div>
    </footer>
  );
}
