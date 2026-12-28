import React from 'react';
import { AlertCircle, X } from 'lucide-react';

export function ErrorBanner({
  message,
  action,
  onDismiss,
  tone = 'warning',
}: {
  message: string;
  action?: React.ReactNode;
  onDismiss?: () => void;
  tone?: 'warning' | 'error';
}) {
  const isError = tone === 'error';
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
        isError
          ? 'border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-200'
          : 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200'
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <AlertCircle className={`mt-0.5 h-4 w-4 shrink-0 ${isError ? 'text-red-500' : 'text-amber-500'}`} />
        <span className="leading-relaxed">{message}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notice"
            className="rounded-lg p-1 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
