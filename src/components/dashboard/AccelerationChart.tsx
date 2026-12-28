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
              className="rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors"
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
    <div className="h-72 w-full px-2 pt-3 pb-1">
      {isDemo && (
        <div className="mb-1 px-3 text-[11px] font-medium text-amber-600 dark:text-amber-300">
          Simulated telemetry stream — values are generated locally for preview
        </div>
      )}
      <ResponsiveContainer width="100%" height="92%">
        <LineChart data={chartData} margin={{ top: 10, right: 18, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
          <XAxis
            dataKey="time"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            minTickGap={24}
          />
          <YAxis
            domain={[0, Math.ceil(maxObserved)]}
            unit=" m/s²"
            width={62}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0b1830',
              borderColor: '#172d52',
              borderRadius: '12px',
              color: '#f1f5f9',
              fontSize: '12px',
            }}
            formatter={(val: number, name: string) => [
              typeof val === 'number' ? `${val.toFixed(2)} m/s²` : '—',
              name,
            ]}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <ReferenceLine
            y={threshold}
            stroke="#ef4444"
            strokeDasharray="6 4"
            strokeWidth={2}
            label={{
              value: `Threshold ${threshold} m/s²`,
              position: 'insideTopRight',
              fill: '#ef4444',
              fontSize: 11,
              fontWeight: 600,
            }}
          />
          <Line
            type="monotone"
            dataKey="magnitude"
            name="Magnitude"
            stroke="#06b6d4"
            strokeWidth={2.5}
            dot={false}
            isAnimationActive={!isEmergency}
            animationDuration={250}
          />
          {showAxes && (
            <>
              <Line
                type="monotone"
                dataKey="ax"
                name="X-axis"
                stroke="#14b8a6"
                strokeWidth={1.3}
                strokeOpacity={0.75}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="ay"
                name="Y-axis"
                stroke="#a855f7"
                strokeWidth={1.3}
                strokeOpacity={0.75}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="az"
                name="Z-axis"
                stroke="#f59e0b"
                strokeWidth={1.3}
                strokeOpacity={0.75}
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
