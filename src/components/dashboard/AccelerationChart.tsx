import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity } from 'lucide-react';
import type { TelemetryPoint } from '../../types/fallguard';
import { formatLocalTime } from '../../utils/format';
import { FIRMWARE_SPECS } from '../../constants/hardware';
import { EmptyState } from '../ui/EmptyState';

export function AccelerationChart({
  data,
  threshold = FIRMWARE_SPECS.defaultFallThresholdMs2,
  showAxes = true,
  isDemo = false,
  isEmergency = false,
  onEnableDemo,
}: {
  data: TelemetryPoint[];
  threshold?: number;
  showAxes?: boolean;
  isDemo?: boolean;
  isEmergency?: boolean;
  onEnableDemo?: () => void;
}) {
  if (!data.length) {
    return (
      <EmptyState
        icon={<Activity className="h-5 w-5" />}
        title="No live acceleration telemetry received"
        description="The current ESP32 firmware only sends fall alerts to ntfy and does not stream continuous MPU6050 readings. Connect updated telemetry firmware or switch to Demo Mode to inspect the real-time graph."
        action={
          onEnableDemo && (
            <button
              type="button"
              onClick={onEnableDemo}
              className="bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              Open Demo Mode
            </button>
          )
        }
      />
    );
  }

  const chartData = data.map((pt) => ({
    time: formatLocalTime(pt.timestamp),
    magnitude: pt.magnitude,
    ax: pt.ax,
    ay: pt.ay,
    az: pt.az,
  }));

  const maxObserved = Math.max(
    threshold + 6,
    ...chartData.map((d) => (typeof d.magnitude === 'number' ? d.magnitude + 4 : 0)),
  );

  return (
    <div className="h-72 w-full px-3 pt-4 pb-2 bg-white">
      {isDemo && (
        <div className="mb-1.5 px-2 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#2563EB]">
          Simulated telemetry stream — generated locally for preview
        </div>
      )}
      <ResponsiveContainer width="100%" height="92%">
        <LineChart data={chartData} margin={{ top: 10, right: 18, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="2 4" stroke="#D5E2F2" />
          <XAxis
            dataKey="time"
            tick={{ fontSize: 10.5, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
            stroke="#D5E2F2"
            minTickGap={26}
          />
          <YAxis
            domain={[0, Math.ceil(maxObserved)]}
            unit=" m/s²"
            width={64}
            tick={{ fontSize: 10.5, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
            stroke="#D5E2F2"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#14243B',
              borderColor: '#14243B',
              borderRadius: '0px',
              color: '#FFFFFF',
              fontSize: '11.5px',
              fontFamily: 'IBM Plex Mono, monospace',
              boxShadow: '0 8px 24px -8px rgba(20, 36, 59, 0.25)',
            }}
            formatter={(val: number, name: string) => [
              typeof val === 'number' ? `${val.toFixed(2)} m/s²` : '—',
              name,
            ]}
          />
          <Legend
            wrapperStyle={{
              fontSize: '11px',
              fontFamily: 'IBM Plex Mono, monospace',
              color: '#64748B',
            }}
          />
          <ReferenceLine
            y={threshold}
            stroke="#DC2626"
            strokeDasharray="4 4"
            strokeWidth={1.5}
            label={{
              value: `THRESHOLD ${threshold} m/s²`,
              position: 'insideTopRight',
              fill: '#DC2626',
              fontSize: 10,
              fontFamily: 'IBM Plex Mono, monospace',
              fontWeight: 600,
            }}
          />
          <Line
            type="monotone"
            dataKey="magnitude"
            name="Magnitude"
            stroke="#2563EB"
            strokeWidth={2.25}
            dot={false}
            isAnimationActive={!isEmergency}
            animationDuration={220}
          />
          {showAxes && (
            <>
              <Line
                type="monotone"
                dataKey="ax"
                name="X-axis"
                stroke="#38BDF8"
                strokeWidth={1.25}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="ay"
                name="Y-axis"
                stroke="#64748B"
                strokeWidth={1.2}
                strokeOpacity={0.75}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="az"
                name="Z-axis"
                stroke="#14243B"
                strokeWidth={1.2}
                strokeOpacity={0.55}
                dot={false}
                isAnimationActive={false}
              />
            </>
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
