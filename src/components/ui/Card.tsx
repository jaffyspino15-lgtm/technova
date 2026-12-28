import React from 'react';

export function Card({
  children,
  className = '',
  emergency = false,
}: {
  children: React.ReactNode;
  className?: string;
  emergency?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border bg-white/95 dark:bg-navy-850/90 backdrop-blur-sm transition-colors ${
        emergency
          ? 'border-red-500/60 shadow-glow-red dark:bg-red-950/20'
          : 'border-slate-200 dark:border-navy-700/80 shadow-sm'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 dark:border-navy-700/70 px-5 py-4">
      <div className="flex items-start gap-3 min-w-0">
        {icon && (
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
