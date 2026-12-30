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
        <span
          aria-describedby={open ? id : undefined}
          tabIndex={0}
          className="inline-flex items-center cursor-help"
        >
          {children}
        </span>
      ) : (
        <button
          type="button"
          aria-label={content}
          aria-describedby={open ? id : undefined}
          className="inline-flex h-4 w-4 items-center justify-center text-[#64748B] hover:text-[#2563EB] focus:text-[#2563EB] transition-colors"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>
      )}
      {open && (
        <span
          id={id}
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-60 -translate-x-1/2 border border-[#14243B] bg-[#14243B] px-3 py-2 text-[11.5px] font-normal leading-relaxed text-white shadow-elevated"
        >
          {content}
        </span>
      )}
    </span>
  );
}
