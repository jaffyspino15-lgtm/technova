import { describe, expect, it } from 'vitest';
import {
  calculateMagnitude,
  cancelFallCountdown,
  createInitialCountdownState,
  deriveConnectivityStatus,
  escapeCsvCell,
  eventsToCsv,
  filterAlerts,
  filterEvents,
  isFallThresholdExceeded,
  mergeUniqueAlerts,
  mergeUniqueEvents,
  startFallCountdown,
  tickFallCountdown,
} from './eventState';
import type { AlertItem, FallEvent } from '../types/fallguard';

function makeEvent(overrides: Partial<FallEvent> = {}): FallEvent {
  return {
    id: 'evt-1',
    timestamp: '2026-12-28T08:00:00.000Z',
    type: 'normal',
    status: 'normal',
    title: 'Normal reading',
    description: 'Routine motion',
    peakAcceleration: 9.81,
    threshold: 22,
    ax: 0.1,
    ay: 0.2,
    az: 9.8,
    source: 'demo',
    simulated: true,
    ...overrides,
  };
}

function makeAlert(overrides: Partial<AlertItem> = {}): AlertItem {
  return {
    id: 'al-1',
    timestamp: '2026-12-28T08:00:00.000Z',
    title: 'Fall Alert',
    message: 'Impact detected',
    priority: 5,
    tags: ['warning'],
    topic: 'test-topic',
    type: 'emergency',
    status: 'escalated',
    peakAcceleration: 26.4,
    source: 'ntfy',
    simulated: false,
    ...overrides,
  };
}

describe('calculateMagnitude', () => {
  it('computes sqrt(ax² + ay² + az²) accurately', () => {
    expect(calculateMagnitude(3, 4, 12)).toBe(13);
    expect(calculateMagnitude(0, 0, 9.81)).toBe(9.81);
    expect(calculateMagnitude(14, -10, 15)).toBe(22.83);
  });
});

describe('isFallThresholdExceeded', () => {
  it('triggers at or above 22 m/s² by default', () => {
    expect(isFallThresholdExceeded(null)).toBe(false);
    expect(isFallThresholdExceeded(21.99)).toBe(false);
    expect(isFallThresholdExceeded(22)).toBe(true);
    expect(isFallThresholdExceeded(28.5)).toBe(true);
  });

  it('supports custom threshold values', () => {
    expect(isFallThresholdExceeded(19, 18)).toBe(true);
    expect(isFallThresholdExceeded(17.9, 18)).toBe(false);
  });
});

describe('deriveConnectivityStatus', () => {
  const now = Date.parse('2026-12-28T08:01:00.000Z');

  it('returns unknown when no heartbeat has ever been received', () => {
    expect(deriveConnectivityStatus(null, 30, now)).toBe('unknown');
    expect(deriveConnectivityStatus('not-a-date', 30, now)).toBe('unknown');
  });

  it('returns online within the last-seen timeout window', () => {
    expect(deriveConnectivityStatus('2026-12-28T08:00:35.000Z', 30, now)).toBe('online');
    expect(deriveConnectivityStatus('2026-12-28T08:00:30.000Z', 30, now)).toBe('online');
  });

  it('returns offline after timeout elapses', () => {
    expect(deriveConnectivityStatus('2026-12-28T08:00:29.000Z', 30, now)).toBe('offline');
  });
});

describe('countdown state machine', () => {
  it('starts a 10-second potential fall window and counts down to expiry', () => {
    let state = startFallCountdown(27.4, '2026-12-28T08:00:00.000Z', 10);
    expect(state.phase).toBe('potential_fall');
    expect(state.remainingSeconds).toBe(10);
    expect(state.peakAcceleration).toBe(27.4);

    let tick = tickFallCountdown(state, 4);
    expect(tick.expired).toBe(false);
    expect(tick.state.phase).toBe('potential_fall');
    expect(tick.state.remainingSeconds).toBe(6);

    tick = tickFallCountdown(tick.state, 6);
    expect(tick.expired).toBe(true);
    expect(tick.state.phase).toBe('alert');
    expect(tick.state.remainingSeconds).toBe(0);
  });

  it('allows physical SOS cancellation only during pending potential fall', () => {
    const idle = createInitialCountdownState(10);
    expect(cancelFallCountdown(idle).didCancel).toBe(false);

    const pending = startFallCountdown(25.1, '2026-12-28T08:00:00.000Z', 10);
    const cancelled = cancelFallCountdown(pending);
    expect(cancelled.didCancel).toBe(true);
    expect(cancelled.state.phase).toBe('cancelled');
    expect(cancelled.state.remainingSeconds).toBe(0);

    // Calling tick after cancel does not expire
    const afterTick = tickFallCountdown(cancelled.state, 5);
    expect(afterTick.expired).toBe(false);
    expect(afterTick.state.phase).toBe('cancelled');
  });

  it('cannot cancel an alert once the countdown has already escalated', () => {
    const pending = startFallCountdown(30, '2026-12-28T08:00:00.000Z', 10);
    const expired = tickFallCountdown(pending, 10);
    expect(expired.expired).toBe(true);
    expect(cancelFallCountdown(expired.state).didCancel).toBe(false);
    expect(expired.state.phase).toBe('alert');
  });
});

describe('event & alert deduplication, filtering and CSV export', () => {
  it('deduplicates events by id and sorts newest first', () => {
    const oldEvt = makeEvent({ id: 'old', timestamp: '2026-12-28T07:00:00.000Z' });
    const newEvt = makeEvent({ id: 'new', timestamp: '2026-12-28T09:00:00.000Z' });

    const list1 = mergeUniqueEvents([oldEvt], newEvt);
    expect(list1.map((e) => e.id)).toEqual(['new', 'old']);

    const list2 = mergeUniqueEvents(list1, oldEvt);
    expect(list2).toHaveLength(2);
  });

  it('deduplicates alerts by id and sorts newest first', () => {
    const a1 = makeAlert({ id: 'a1', timestamp: '2026-12-28T07:00:00.000Z' });
    const a2 = makeAlert({ id: 'a2', timestamp: '2026-12-28T09:00:00.000Z' });
    const merged = mergeUniqueAlerts([a1], a2);
    expect(merged.map((a) => a.id)).toEqual(['a2', 'a1']);
    expect(mergeUniqueAlerts(merged, a1)).toHaveLength(2);
  });

  it('filters events by status and search query', () => {
    const list = [
      makeEvent({ id: '1', status: 'normal', type: 'normal', title: 'Walking sample' }),
      makeEvent({ id: '2', status: 'cancelled', type: 'cancelled', title: 'SOS cancelled fall' }),
      makeEvent({ id: '3', status: 'escalated', type: 'escalated', title: 'Hard impact fall', peakAcceleration: 29.4 }),
    ];
    expect(filterEvents(list, { status: 'cancelled' })).toHaveLength(1);
    expect(filterEvents(list, { status: 'escalated' })).toHaveLength(1);
    expect(filterEvents(list, { query: '29.4' }).map((e) => e.id)).toEqual(['3']);
    expect(filterEvents(list, { status: 'all', query: 'sos' }).map((e) => e.id)).toEqual(['2']);
  });

  it('filters alerts by type', () => {
    const list = [
      makeAlert({ id: '1', type: 'emergency' }),
      makeAlert({ id: '2', type: 'test' }),
      makeAlert({ id: '3', type: 'cancelled' }),
    ];
    expect(filterAlerts(list, { type: 'test' }).map((a) => a.id)).toEqual(['2']);
    expect(filterAlerts(list, { type: 'all' })).toHaveLength(3);
  });

  it('escapes commas, quotes, and neutralizes CSV formula injection', () => {
    expect(escapeCsvCell('hello, "world"')).toBe('"hello, ""world"""');
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    const csv = eventsToCsv([
      makeEvent({ title: 'Fall, Alert', description: 'Peak "26.4"', simulated: false }),
    ]);
    expect(csv).toContain('LIVE');
    expect(csv).toContain('"Fall, Alert"');
    expect(csv).toContain('"Peak ""26.4"""');
  });
});
