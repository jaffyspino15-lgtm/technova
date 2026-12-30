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
      className={`border bg-white shadow-subtle transition-colors ${
        emergency
          ? 'border-[#DC2626] bg-[#FEF2F2]/40'
          : 'border-[#D5E2F2]'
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
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5E2F2] bg-[#F5F8FC] px-5 py-3.5">
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && (
          <span className="shrink-0 text-[#2563EB]">{icon}</span>
        )}
        <div className="min-w-0">
          <h2 className="text-[13px] font-bold tracking-[-0.01em] text-[#14243B]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-[11.5px] text-[#64748B]">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
