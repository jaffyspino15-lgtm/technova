import type { TelemetryPoint } from '../types/fallguard';
import { calculateMagnitude } from '../utils/eventState';

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function generateNormalTelemetry(timestamp = new Date().toISOString()): TelemetryPoint {
  // Gravity ~9.81 m/s² mostly on Z with slight natural walking/breathing jitter
  const ax = Number(rand(-1.8, 1.8).toFixed(2));
  const ay = Number(rand(-1.6, 1.6).toFixed(2));
  const az = Number(rand(8.9, 10.6).toFixed(2));
  return {
    timestamp,
    ax,
    ay,
    az,
    magnitude: calculateMagnitude(ax, ay, az),
    simulated: true,
  };
}

export function generateHighAccelerationTelemetry(timestamp = new Date().toISOString()): TelemetryPoint {
  // Brisk movement / bump below the 22 m/s² threshold (~15–19 m/s²)
  const ax = Number(rand(6.5, 9.2).toFixed(2));
  const ay = Number(rand(-6.0, 6.0).toFixed(2));
  const az = Number(rand(11.5, 14.2).toFixed(2));
  return {
    timestamp,
    ax,
    ay,
    az,
    magnitude: calculateMagnitude(ax, ay, az),
    simulated: true,
  };
}

export function generateFallSpikeTelemetry(timestamp = new Date().toISOString()): TelemetryPoint {
  // Exceeds the default 22 m/s² fall detection threshold
  const ax = Number(rand(14.5, 18.8).toFixed(2));
  const ay = Number(rand(-12.5, 12.5).toFixed(2));
  const az = Number(rand(16.0, 21.5).toFixed(2));
  return {
    timestamp,
    ax,
    ay,
    az,
    magnitude: calculateMagnitude(ax, ay, az),
    simulated: true,
  };
}

export function makeSimulatedId(prefix: string): string {
  return `sim-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
