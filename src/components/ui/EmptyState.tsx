import React from 'react';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center bg-white">
      <div className="mb-3 flex h-10 w-10 items-center justify-center border border-[#D5E2F2] bg-[#F5F8FC] text-[#2563EB]">
        {icon}
      </div>
      <h3 className="text-[13px] font-bold tracking-[-0.01em] text-[#14243B]">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#64748B]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
