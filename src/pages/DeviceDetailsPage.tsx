import {
  AlertTriangle,
  Cpu,
  Gauge,
  Radio,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { FIRMWARE_SPECS, HARDWARE_CONSTRAINTS } from '../constants/hardware';
import { useFallGuard } from '../hooks/useFallGuard';
import { formatLocalDateTime } from '../utils/format';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export function DeviceDetailsPage() {
  const { device, backendStatus, capabilities } = useFallGuard();

  const specs = [
    { label: 'Microcontroller', value: FIRMWARE_SPECS.mcu },
    { label: 'Motion Sensor', value: FIRMWARE_SPECS.sensor },
    { label: 'Accelerometer Range', value: FIRMWARE_SPECS.accelerometerRange },
    { label: 'Gyroscope Range', value: FIRMWARE_SPECS.gyroscopeRange },
    { label: 'Digital Low-Pass Filter', value: FIRMWARE_SPECS.sensorFilterBandwidth },
    { label: 'Magnitude Formula', value: FIRMWARE_SPECS.magnitudeFormula },
    { label: 'Default Fall Threshold', value: `${FIRMWARE_SPECS.defaultFallThresholdMs2} m/s²` },
    { label: 'SOS Cancellation Window', value: `${FIRMWARE_SPECS.cancellationWindowSeconds} seconds` },
    { label: 'LED / Buzzer Pulse Interval', value: `${FIRMWARE_SPECS.alertBlinkPulseIntervalMs} ms` },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Hardware Spec Table */}
        <Card>
          <CardHeader
            title="Hardware & Sensor Configuration"
            subtitle="Verified specifications from the existing ESP32 firmware"
            icon={<Cpu className="h-4 w-4" />}
            action={
              <Badge variant={device.telemetrySupported ? 'green' : 'neutral'}>
                {device.telemetrySupported ? 'Telemetry Active' : 'Alert-Only Firmware'}
              </Badge>
            }
          />
          <dl className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
            {specs.map((spec) => (
              <div key={spec.label} className="flex items-center justify-between gap-4 px-5 py-3 text-xs">
                <dt className="text-slate-500 dark:text-slate-400">{spec.label}</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 text-right">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        {/* GPIO Pinout Mapping */}
        <Card>
          <CardHeader
            title="ESP32 GPIO Pinout Mapping"
            subtitle="Physical connections for MPU6050, SOS button, LED & buzzer"
            icon={<Gauge className="h-4 w-4" />}
          />
          <div className="p-5 space-y-3">
            {FIRMWARE_SPECS.pins.map((pin) => (
              <div
                key={pin.gpio}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-navy-700/70 dark:bg-navy-900/60"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {pin.signal}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {pin.role}
                  </div>
                </div>
                <span className="shrink-0 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300">
                  {pin.gpio}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Integration & Runtime Diagnostics */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Communication & Integration Status"
            subtitle="Existing ntfy channel vs. optional telemetry API"
            icon={<Radio className="h-4 w-4" />}
          />
          <div className="space-y-4 p-5 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/60 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Current Firmware Reference Alert URL
              </div>
              <div className="mt-1.5 break-all font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                {FIRMWARE_SPECS.referenceNtfyEndpoint}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                For production deployments, switch to a configurable private ntfy topic and configure server-side access tokens in <code>.env</code>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-navy-700/70 px-3.5 py-2.5">
                <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  <Wifi className="h-3.5 w-3.5" /> Backend Relay
                </span>
                <Badge variant={backendStatus === 'connected' ? 'green' : 'neutral'}>
                  {backendStatus}
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-navy-700/70 px-3.5 py-2.5">
                <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" /> API Key Auth
                </span>
                <Badge variant={capabilities.telemetryAuthConfigured ? 'green' : 'neutral'}>
                  {capabilities.telemetryAuthConfigured ? 'Enabled' : 'Not Set'}
                </Badge>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
              <div>Device ID: <span className="font-mono text-slate-700 dark:text-slate-300">{device.id}</span></div>
              <div>Last seen: <span className="font-mono text-slate-700 dark:text-slate-300">{formatLocalDateTime(device.lastSeenAt)}</span></div>
              <div>Firmware reported: <span className="font-mono text-slate-700 dark:text-slate-300">{device.firmwareVersion || 'Not reported'}</span></div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Integration Constraints & Security Notes"
            subtitle="Transparent hardware limitations"
            icon={<AlertTriangle className="h-4 w-4" />}
          />
          <ul className="space-y-2.5 p-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {HARDWARE_CONSTRAINTS.map((note) => (
              <li key={note} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
