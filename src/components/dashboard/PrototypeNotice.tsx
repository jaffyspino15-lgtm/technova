import { ShieldAlert } from 'lucide-react';
import { PROTOTYPE_DISCLAIMER } from '../../constants/hardware';

export function PrototypeNotice() {
  return (
    <footer className="mt-10 border-t border-[#D5E2F2] pt-5 pb-2 text-[11.5px] text-[#64748B]">
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
        <p className="leading-relaxed">{PROTOTYPE_DISCLAIMER}</p>
      </div>
    </footer>
  );
}
