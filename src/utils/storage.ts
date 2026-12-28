import type { AlertItem, DashboardPreferences, FallEvent } from '../types/fallguard';
import { FIRMWARE_SPECS } from '../constants/hardware';

const KEYS = {
  theme: 'fallguard:theme',
  prefs: 'fallguard:preferences',
  liveEvents: 'fallguard:live-events',
  demoEvents: 'fallguard:demo-events',
  liveAlerts: 'fallguard:live-alerts',
  demoAlerts: 'fallguard:demo-alerts',
} as const;

export const DEFAULT_PREFERENCES: DashboardPreferences = {
  deviceName: 'FallGuard Smart ID Card',
  ntfyServer: import.meta.env.VITE_DEFAULT_NTFY_SERVER || FIRMWARE_SPECS.referenceNtfyServer,
  ntfyTopic: import.meta.env.VITE_DEFAULT_NTFY_TOPIC || '',
  subscribeEnabled: false,
  showAxesOnChart: true,
  compactTables: false,
  soundAlertEnabled: false,
  referenceFallThreshold: FIRMWARE_SPECS.defaultFallThresholdMs2,
  referenceCancelWindowSeconds: FIRMWARE_SPECS.cancellationWindowSeconds,
  offlineTimeoutSeconds: 30,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function loadPreferences(): DashboardPreferences {
  const stored = readJson<Partial<DashboardPreferences>>(KEYS.prefs, {});
  return { ...DEFAULT_PREFERENCES, ...stored };
}

export function savePreferences(prefs: DashboardPreferences): void {
  writeJson(KEYS.prefs, prefs);
}

export function loadStoredTheme(): 'dark' | 'light' {
  try {
    const stored = window.localStorage.getItem(KEYS.theme);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore
  }
  return 'dark';
}

export function saveStoredTheme(theme: 'dark' | 'light'): void {
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore
  }
}

export function loadEvents(isDemo: boolean): FallEvent[] {
  const items = readJson<FallEvent[]>(isDemo ? KEYS.demoEvents : KEYS.liveEvents, []);
  return Array.isArray(items) ? items.filter((e) => Boolean(e.simulated) === isDemo) : [];
}

export function saveEvents(isDemo: boolean, events: FallEvent[]): void {
  writeJson(isDemo ? KEYS.demoEvents : KEYS.liveEvents, events.slice(0, 500));
}

export function loadAlerts(isDemo: boolean): AlertItem[] {
  const items = readJson<AlertItem[]>(isDemo ? KEYS.demoAlerts : KEYS.liveAlerts, []);
  return Array.isArray(items) ? items.filter((a) => Boolean(a.simulated) === isDemo) : [];
}

export function saveAlerts(isDemo: boolean, alerts: AlertItem[]): void {
  writeJson(isDemo ? KEYS.demoAlerts : KEYS.liveAlerts, alerts.slice(0, 300));
}
