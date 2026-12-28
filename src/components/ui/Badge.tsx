import React from 'react';

export type BadgeVariant = 'neutral' | 'cyan' | 'green' | 'amber' | 'red' | 'purple';

const STYLES: Record<BadgeVariant, string> = {
  neutral:
    'bg-slate-200/80 text-slate-700 border-slate-300 dark:bg-navy-800 dark:text-slate-300 dark:border-navy-600',
  cyan:
    'bg-cyan-500/10 text-cyan-700 border-cyan-500/30 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30',
  green:
    'bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/35',
  amber:
    'bg-amber-500/10 text-amber-800 border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35',
  red:
    'bg-red-500/15 text-red-700 border-red-500/40 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/45',
  purple:
    'bg-teal-500/10 text-teal-800 border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/35',
};

export function Badge({
  children,
  variant = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap ${STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
