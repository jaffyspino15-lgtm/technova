import React from 'react';

export type BadgeVariant = 'neutral' | 'cyan' | 'green' | 'amber' | 'red' | 'purple';

const STYLES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#F5F8FC] text-[#64748B] border-[#D5E2F2]',
  cyan: 'bg-[#EAF2FF] text-[#2563EB] border-[#BFDBFE]',
  green: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
  amber: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  red: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  purple: 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]',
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
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] whitespace-nowrap ${STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
