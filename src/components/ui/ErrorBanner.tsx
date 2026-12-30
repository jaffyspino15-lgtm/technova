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
      className={`flex flex-wrap items-center justify-between gap-3 border px-4 py-3 text-xs ${
        isError
          ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
          : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <AlertCircle
          className={`mt-0.5 h-4 w-4 shrink-0 ${isError ? 'text-[#DC2626]' : 'text-[#D97706]'}`}
        />
        <span className="leading-relaxed">{message}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notice"
            className="p-1 hover:bg-black/5 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
