import React, { useId, useState } from 'react';
import { HelpCircle } from 'lucide-react';

export function Tooltip({
  content,
  children,
}: {
  content: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children ? (
        <span aria-describedby={open ? id : undefined} tabIndex={0} className="inline-flex items-center cursor-help rounded">
          {children}
        </span>
      ) : (
        <button
          type="button"
          aria-label={content}
          aria-describedby={open ? id : undefined}
          className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 hover:text-cyan-500 focus:text-cyan-500 transition-colors"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>
      )}
      {open && (
        <span
          id={id}
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-60 -translate-x-1/2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-normal leading-relaxed text-slate-700 shadow-lg dark:border-navy-600 dark:bg-navy-900 dark:text-slate-200"
        >
          {content}
        </span>
      )}
    </span>
  );
}
