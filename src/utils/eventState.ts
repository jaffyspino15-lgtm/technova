import type {
  AlertItem,
  ConnectivityStatus,
  FallEvent,
  MonitoringState,
} from '../types/fallguard';
import { FIRMWARE_SPECS } from '../constants/hardware';

export function calculateMagnitude(ax: number, ay: number, az: number): number {
  return Number(Math.sqrt(ax * ax + ay * ay + az * az).toFixed(2));
}

export function deriveConnectivityStatus(
  lastSeenAt: string | null,
  offlineTimeoutSeconds: number,
  nowMs: number = Date.now(),
): ConnectivityStatus {
  if (!lastSeenAt) return 'unknown';
  const parsed = Date.parse(lastSeenAt);
  if (Number.isNaN(parsed)) return 'unknown';
  return nowMs - parsed <= offlineTimeoutSeconds * 1000 ? 'online' : 'offline';
}

export function isFallThresholdExceeded(
  magnitude: number | null,
  threshold: number = FIRMWARE_SPECS.defaultFallThresholdMs2,
): boolean {
  if (magnitude === null || !Number.isFinite(magnitude)) return false;
  return magnitude >= threshold;
}

export interface CountdownState {
  phase: MonitoringState;
  remainingSeconds: number;
  triggeredAt: string | null;
  peakAcceleration: number | null;
  windowSeconds: number;
}

export function createInitialCountdownState(
  windowSeconds: number = FIRMWARE_SPECS.cancellationWindowSeconds,
): CountdownState {
  return {
    phase: 'normal',
    remainingSeconds: 0,
    triggeredAt: null,
    peakAcceleration: null,
    windowSeconds,
  };
}

export function startFallCountdown(
  peakAcceleration: number | null,
  triggeredAt: string = new Date().toISOString(),
  windowSeconds: number = FIRMWARE_SPECS.cancellationWindowSeconds,
): CountdownState {
  return {
    phase: 'potential_fall',
    remainingSeconds: windowSeconds,
    triggeredAt,
    peakAcceleration,
    windowSeconds,
  };
}

export function tickFallCountdown(
  current: CountdownState,
  elapsedSeconds: number = 1,
): { state: CountdownState; expired: boolean } {
  if (current.phase !== 'potential_fall') {
    return { state: current, expired: false };
  }
  const safeElapsed = Math.max(0, elapsedSeconds);
  const nextRemaining = Math.max(0, Number((current.remainingSeconds - safeElapsed).toFixed(1)));
  if (nextRemaining <= 0) {
    return {
      state: {
        ...current,
        phase: 'alert',
        remainingSeconds: 0,
      },
      expired: true,
    };
  }
  return {
    state: {
      ...current,
      remainingSeconds: nextRemaining,
    },
    expired: false,
  };
}

export function cancelFallCountdown(current: CountdownState): {
  state: CountdownState;
  didCancel: boolean;
} {
  if (current.phase !== 'potential_fall') {
    return { state: current, didCancel: false };
  }
  return {
    state: {
      ...current,
      phase: 'cancelled',
      remainingSeconds: 0,
    },
    didCancel: true,
  };
}

export function mergeUniqueEvents(existing: FallEvent[], incoming: FallEvent): FallEvent[] {
  if (existing.some((e) => e.id === incoming.id)) return existing;
  return [incoming, ...existing].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
}

export function mergeUniqueAlerts(existing: AlertItem[], incoming: AlertItem): AlertItem[] {
  if (existing.some((a) => a.id === incoming.id)) return existing;
  return [incoming, ...existing].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
}

export function filterEvents(
  events: FallEvent[],
  options: { status?: string; query?: string },
): FallEvent[] {
  const status = (options.status || 'all').toLowerCase();
  const query = (options.query || '').trim().toLowerCase();

  return events.filter((event) => {
    const matchesStatus =
      status === 'all' ||
      event.status === status ||
      (status === 'escalated' && event.type === 'escalated') ||
      (status === 'cancelled' && event.type === 'cancelled') ||
      (status === 'normal' && event.type === 'normal');

    if (!matchesStatus) return false;
    if (!query) return true;

    return (
      event.title.toLowerCase().includes(query) ||
      event.description.toLowerCase().includes(query) ||
      event.source.toLowerCase().includes(query) ||
      event.status.toLowerCase().includes(query) ||
      (event.peakAcceleration !== null && `${event.peakAcceleration}`.includes(query))
    );
  });
}

export function filterAlerts(
  alerts: AlertItem[],
  options: { type?: string; date?: string },
): AlertItem[] {
  const type = (options.type || 'all').toLowerCase();
  const dateFilter = (options.date || '').trim();

  return alerts.filter((alert) => {
    const matchesType = type === 'all' || alert.type === type;
    if (!matchesType) return false;
    if (!dateFilter) return true;

    const localDate = toLocalDateInputValue(alert.timestamp);
    return localDate === dateFilter;
  });
}

export function toLocalDateInputValue(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  // Mitigate spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function eventsToCsv(events: FallEvent[]): string {
  const headers = [
    'ID',
    'Timestamp (ISO)',
    'Data Origin',
    'Source',
    'Status',
    'Title',
    'Description',
    'Peak Acceleration (m/s²)',
    'Threshold (m/s²)',
    'AX (m/s²)',
    'AY (m/s²)',
    'AZ (m/s²)',
  ];
  const rows = events.map((e) => [
    e.id,
    e.timestamp,
    e.simulated ? 'SIMULATED' : 'LIVE',
    e.source,
    e.status,
    e.title,
    e.description,
    e.peakAcceleration,
    e.threshold,
    e.ax,
    e.ay,
    e.az,
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}
