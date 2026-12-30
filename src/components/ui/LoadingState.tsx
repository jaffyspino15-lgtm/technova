import { Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Connecting to VIGITAG…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2.5 border border-[#D5E2F2] bg-[#F5F8FC] px-4 py-3 text-xs font-medium text-[#14243B]"
    >
      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB] motion-decorative" />
      <span>{label}</span>
    </div>
  );
}
