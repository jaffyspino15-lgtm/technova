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
          <dl className="divide-y divide-[#D5E2F2]">
            {specs.map((spec) => (
              <div
                key={spec.label}
                className="flex items-center justify-between gap-4 px-5 py-3.5 text-xs hover:bg-[#F5F8FC] transition-colors"
              >
                <dt className="text-[#64748B] font-medium">{spec.label}</dt>
                <dd className="font-mono font-semibold text-[#14243B] text-right">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <CardHeader
            title="ESP32 GPIO Pinout Mapping"
            subtitle="Physical connections for MPU6050, SOS button, LED & buzzer"
            icon={<Gauge className="h-4 w-4" />}
          />
          <div className="divide-y divide-[#D5E2F2]">
            {FIRMWARE_SPECS.pins.map((pin) => (
              <div
                key={pin.gpio}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F5F8FC] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-[#14243B]">
                    {pin.signal}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#64748B]">
                    {pin.role}
                  </div>
                </div>
                <span className="shrink-0 border border-[#BFDBFE] bg-[#EAF2FF] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#2563EB]">
                  {pin.gpio}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Communication & Integration Status"
            subtitle="Existing ntfy channel vs. optional telemetry API"
            icon={<Radio className="h-4 w-4" />}
          />
          <div className="space-y-4 p-5 text-xs">
            <div className="border border-[#D5E2F2] border-l-[3px] border-l-[#2563EB] bg-[#F5F8FC] p-4">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
                Current Firmware Reference Alert URL
              </div>
              <div className="mt-1.5 break-all font-mono text-xs font-semibold text-[#2563EB]">
                {FIRMWARE_SPECS.referenceNtfyEndpoint}
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-[#64748B]">
                For production deployments, switch to a configurable private ntfy topic and configure server-side access tokens in <code className="font-mono">.env</code>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#D5E2F2] divide-y sm:divide-y-0 sm:divide-x divide-[#D5E2F2]">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[#64748B] font-medium flex items-center gap-1.5">
                  <Wifi className="h-3.5 w-3.5" /> Backend Relay
                </span>
                <Badge variant={backendStatus === 'connected' ? 'green' : 'neutral'}>
                  {backendStatus}
                </Badge>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[#64748B] font-medium flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" /> API Key Auth
                </span>
                <Badge variant={capabilities.telemetryAuthConfigured ? 'green' : 'neutral'}>
                  {capabilities.telemetryAuthConfigured ? 'Enabled' : 'Not Set'}
                </Badge>
              </div>
            </div>

            <dl className="divide-y divide-[#D5E2F2] border border-[#D5E2F2] text-[11.5px]">
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-[#64748B]">Device ID</dt>
                <dd className="font-mono text-[#14243B]">{device.id}</dd>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-[#64748B]">Last seen</dt>
                <dd className="font-mono text-[#14243B]">{formatLocalDateTime(device.lastSeenAt)}</dd>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-[#64748B]">Firmware reported</dt>
                <dd className="font-mono text-[#14243B]">{device.firmwareVersion || 'Not reported'}</dd>
              </div>
            </dl>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Integration Constraints & Security Notes"
            subtitle="Transparent hardware limitations"
            icon={<AlertTriangle className="h-4 w-4" />}
          />
          <ul className="divide-y divide-[#D5E2F2] text-[12px] leading-relaxed text-[#64748B]">
            {HARDWARE_CONSTRAINTS.map((note, idx) => (
              <li key={note} className="flex items-start gap-3 px-5 py-3.5">
                <span className="mt-0.5 font-mono text-[10px] font-semibold text-[#2563EB]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
