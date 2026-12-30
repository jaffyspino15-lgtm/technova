import { CircleDot, Lightbulb, Volume2 } from 'lucide-react';
import type { DeviceSnapshot } from '../../types/fallguard';
import { Card, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Tooltip } from '../ui/Tooltip';

export function HardwareStatusCard({ device }: { device: DeviceSnapshot }) {
  const items = [
    {
      label: 'SOS Button',
      pin: 'GPIO 25',
      value: device.sosPressed,
      activeText: 'Pressed',
      inactiveText: 'Idle',
      activeVariant: 'green' as const,
      icon: CircleDot,
      tooltip: 'Physical button on the ID card that cancels a pending 10-second fall alert.',
    },
    {
      label: 'Status LED',
      pin: 'GPIO 26',
      value: device.ledActive,
      activeText: 'Blinking 250ms',
      inactiveText: 'Off',
      activeVariant: 'amber' as const,
      icon: Lightbulb,
      tooltip: 'Blinks every 250 ms during the cancellation window when reported by telemetry firmware.',
    },
    {
      label: 'Buzzer',
      pin: 'GPIO 27',
      value: device.buzzerActive,
      activeText: 'Pulsing 250ms',
      inactiveText: 'Silent',
      activeVariant: 'red' as const,
      icon: Volume2,
      tooltip: 'Pulses every 250 ms during the cancellation window when reported by telemetry firmware.',
    },
  ];

  return (
    <Card>
      <CardHeader
        title="Hardware Indicators"
        subtitle="Reported component states (SOS, LED & buzzer)"
      />
      <div className="divide-y divide-[#D5E2F2]">
        {items.map((item) => {
          const Icon = item.icon;
          const reported = item.value !== null && item.value !== undefined;
          return (
            <div key={item.label} className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-8 w-8 items-center justify-center border ${
                    item.value === true
                      ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                      : 'border-[#D5E2F2] bg-[#F5F8FC] text-[#64748B]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#14243B]">
                    <span>{item.label}</span>
                    <Tooltip content={item.tooltip} />
                  </div>
                  <div className="font-mono text-[10.5px] text-[#64748B]">
                    {item.pin}
                  </div>
                </div>
              </div>
              {reported ? (
                <Badge variant={item.value ? item.activeVariant : 'neutral'}>
                  {item.value ? item.activeText : item.inactiveText}
                </Badge>
              ) : (
                <Badge variant="neutral">Unknown</Badge>
              )}
            </div>
          );
        })}
      </div>
      {!device.telemetrySupported && (
        <div className="border-t border-[#D5E2F2] bg-[#F5F8FC] px-5 py-3 text-[11px] leading-relaxed text-[#64748B]">
          Hardware pin states are not published by the current alert-only ESP32 firmware. Add telemetry reporting to display live status.
        </div>
      )}
    </Card>
  );
}
