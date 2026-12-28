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
      inactiveText: 'Idle (Not Pressed)',
      activeVariant: 'green' as const,
      icon: CircleDot,
      tooltip: 'Physical button on the ID card that cancels a pending 10-second fall alert.',
    },
    {
      label: 'Status LED',
      pin: 'GPIO 26',
      value: device.ledActive,
      activeText: 'Blinking (250 ms)',
      inactiveText: 'Off',
      activeVariant: 'amber' as const,
      icon: Lightbulb,
      tooltip: 'Blinks every 250 ms during the cancellation window when reported by telemetry firmware.',
    },
    {
      label: 'Buzzer',
      pin: 'GPIO 27',
      value: device.buzzerActive,
      activeText: 'Pulsing (250 ms)',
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
      <div className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
        {items.map((item) => {
          const Icon = item.icon;
          const reported = item.value !== null && item.value !== undefined;
          return (
            <div key={item.label} className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    item.value === true
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'bg-slate-100 text-slate-500 dark:bg-navy-800 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                    <span>{item.label}</span>
                    <Tooltip content={item.tooltip} />
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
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
        <div className="border-t border-slate-200/70 dark:border-navy-700/60 px-5 py-3 text-[11px] text-slate-500 dark:text-slate-400">
          Hardware pin states are not published by the current alert-only ESP32 firmware. Add telemetry reporting to display live status.
        </div>
      )}
    </Card>
  );
}
