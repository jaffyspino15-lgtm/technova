import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AlertItem,
  BackendCapabilities,
  DashboardPreferences,
  DataMode,
  DemoScenario,
  DeviceSnapshot,
  FallEvent,
  NtfyStatus,
  TelemetryPoint,
} from '../types/fallguard';
import { FIRMWARE_SPECS } from '../constants/hardware';
import {
  cancelFallCountdown,
  createInitialCountdownState,
  deriveConnectivityStatus,
  mergeUniqueAlerts,
  mergeUniqueEvents,
  startFallCountdown,
  tickFallCountdown,
  type CountdownState,
} from '../utils/eventState';
import {
  loadAlerts,
  loadEvents,
  loadPreferences,
  saveAlerts,
  saveEvents,
  savePreferences,
} from '../utils/storage';
import {
  fetchBackendState,
  openBackendEventStream,
  sendManualTestNotification,
  updateBackendNtfyConfig,
} from '../services/api';
import {
  generateFallSpikeTelemetry,
  generateHighAccelerationTelemetry,
  generateNormalTelemetry,
  makeSimulatedId,
} from '../services/demoSimulator';

function createEmptyLiveDevice(name: string, timeoutSeconds: number): DeviceSnapshot {
  return {
    id: 'esp32-id-card',
    name,
    connectivity: 'unknown',
    lastSeenAt: null,
    offlineTimeoutSeconds: timeoutSeconds,
    monitoringState: 'unknown',
    latestTelemetry: null,
    countdownRemaining: null,
    sosPressed: null,
    ledActive: null,
    buzzerActive: null,
    batteryPercent: null,
    rssi: null,
    firmwareVersion: null,
    telemetrySupported: false,
  };
}

function createInitialDemoDevice(name: string, timeoutSeconds: number): DeviceSnapshot {
  const initialPoint = generateNormalTelemetry();
  return {
    id: 'esp32-id-card-demo',
    name: `${name} (Simulated)`,
    connectivity: 'online',
    lastSeenAt: initialPoint.timestamp,
    offlineTimeoutSeconds: timeoutSeconds,
    monitoringState: 'normal',
    latestTelemetry: initialPoint,
    countdownRemaining: null,
    sosPressed: false,
    ledActive: false,
    buzzerActive: false,
    batteryPercent: 86,
    rssi: -58,
    firmwareVersion: 'sim-telemetry-v1.0',
    telemetrySupported: true,
  };
}

interface FallGuardContextValue {
  mode: DataMode;
  setMode: (mode: DataMode) => void;
  preferences: DashboardPreferences;
  updatePreferences: (partial: Partial<DashboardPreferences>) => void;
  backendStatus: 'checking' | 'connected' | 'offline';
  backendError: string | null;
  capabilities: BackendCapabilities;
  ntfyStatus: NtfyStatus;
  device: DeviceSnapshot;
  telemetryHistory: TelemetryPoint[];
  events: FallEvent[];
  alerts: AlertItem[];
  liveEventsCount: number;
  demoEventsCount: number;
  countdown: CountdownState;
  isEmergencyActive: boolean;
  demoStreaming: boolean;
  setDemoStreaming: (enabled: boolean) => void;
  triggerDemoScenario: (scenario: DemoScenario) => void;
  resetDemoState: () => void;
  clearDemoHistory: () => void;
  saveNtfySettings: (payload: { server: string; topic: string; subscribeEnabled: boolean }) => Promise<void>;
  sendTestAlert: (payload: { message: string; sendToNtfy: boolean }) => Promise<{ publishedToNtfy: boolean }>;
  refreshBackend: () => Promise<void>;
  acknowledgeAlertBanner: () => void;
  emergencyBannerDismissed: boolean;
  statusMessage: { kind: 'info' | 'success' | 'error'; text: string } | null;
  dismissStatusMessage: () => void;
}

const FallGuardContext = createContext<FallGuardContextValue | null>(null);

export function FallGuardProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<DataMode>('live');
  const [preferences, setPreferences] = useState<DashboardPreferences>(() => loadPreferences());
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'offline'>('checking');
  const [backendError, setBackendError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'info' | 'success' | 'error'; text: string } | null>(null);
  const [emergencyBannerDismissed, setEmergencyBannerDismissed] = useState(false);

  const [capabilities, setCapabilities] = useState<BackendCapabilities>({
    telemetryAuthConfigured: false,
    remoteDeviceConfigSupported: false,
    ntfyAccessTokenConfigured: false,
  });

  const [ntfyStatus, setNtfyStatus] = useState<NtfyStatus>({
    server: preferences.ntfyServer,
    topic: preferences.ntfyTopic,
    subscribeEnabled: preferences.subscribeEnabled,
    lastMessageAt: null,
    connectionStatus: 'disconnected',
    lastError: null,
    allowTestPublish: false,
  });

  // Strictly separated LIVE state
  const [liveDevice, setLiveDevice] = useState<DeviceSnapshot>(() =>
    createEmptyLiveDevice(preferences.deviceName, preferences.offlineTimeoutSeconds),
  );
  const [liveTelemetry, setLiveTelemetry] = useState<TelemetryPoint[]>([]);
  const [liveEvents, setLiveEvents] = useState<FallEvent[]>(() => loadEvents(false));
  const [liveAlerts, setLiveAlerts] = useState<AlertItem[]>(() => loadAlerts(false));
  const [liveCountdown, setLiveCountdown] = useState<CountdownState>(() =>
    createInitialCountdownState(FIRMWARE_SPECS.cancellationWindowSeconds),
  );

  // Strictly separated DEMO state
  const [demoDevice, setDemoDevice] = useState<DeviceSnapshot>(() =>
    createInitialDemoDevice(preferences.deviceName, preferences.offlineTimeoutSeconds),
  );
  const [demoTelemetry, setDemoTelemetry] = useState<TelemetryPoint[]>(() => [
    generateNormalTelemetry(new Date(Date.now() - 4000).toISOString()),
    generateNormalTelemetry(new Date(Date.now() - 2000).toISOString()),
    generateNormalTelemetry(),
  ]);
  const [demoEvents, setDemoEvents] = useState<FallEvent[]>(() => loadEvents(true));
  const [demoAlerts, setDemoAlerts] = useState<AlertItem[]>(() => loadAlerts(true));
  const [demoCountdown, setDemoCountdown] = useState<CountdownState>(() =>
    createInitialCountdownState(FIRMWARE_SPECS.cancellationWindowSeconds),
  );
  const [demoStreaming, setDemoStreaming] = useState(true);

  const demoDisconnectedRef = useRef(false);

  const showToast = useCallback((kind: 'info' | 'success' | 'error', text: string) => {
    setStatusMessage({ kind, text });
  }, []);

  // Persist strictly separate live and demo logs
  useEffect(() => saveEvents(false, liveEvents), [liveEvents]);
  useEffect(() => saveAlerts(false, liveAlerts), [liveAlerts]);
  useEffect(() => saveEvents(true, demoEvents), [demoEvents]);
  useEffect(() => saveAlerts(true, demoAlerts), [demoAlerts]);

  const applyBackendSnapshot = useCallback(
    (data: Awaited<ReturnType<typeof fetchBackendState>>) => {
      setLiveDevice({
        ...data.device,
        name: data.device.lastSeenAt ? data.device.name : preferences.deviceName,
        connectivity: deriveConnectivityStatus(data.device.lastSeenAt, preferences.offlineTimeoutSeconds),
      });
      setLiveTelemetry(data.telemetryHistory || []);
      if (Array.isArray(data.events)) {
        setLiveEvents((prev) => {
          let next = prev;
          for (const e of data.events) {
            if (!e.simulated) next = mergeUniqueEvents(next, e);
          }
          return next;
        });
      }
      if (Array.isArray(data.alerts)) {
        setLiveAlerts((prev) => {
          let next = prev;
          for (const a of data.alerts) {
            if (!a.simulated) next = mergeUniqueAlerts(next, a);
          }
          return next;
        });
      }
      if (data.ntfy) setNtfyStatus(data.ntfy);
      if (data.capabilities) setCapabilities(data.capabilities);
    },
    [preferences.deviceName, preferences.offlineTimeoutSeconds],
  );

  const refreshBackend = useCallback(async () => {
    setBackendStatus('checking');
    setBackendError(null);
    try {
      const data = await fetchBackendState();
      applyBackendSnapshot(data);
      setBackendStatus('connected');
    } catch {
      setBackendStatus('offline');
      setBackendError(
        'Optional Node.js backend is not reachable. Live telemetry ingestion and server-side ntfy SSE relay are paused; you can still explore the app or switch to Demo Mode.',
      );
    }
  }, [applyBackendSnapshot]);

  // Initial backend fetch + SSE subscription
  useEffect(() => {
    let es: EventSource | null = null;
    let active = true;

    refreshBackend().then(() => {
      if (!active) return;
      try {
        es = openBackendEventStream();
        es.addEventListener('snapshot', (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data);
            applyBackendSnapshot(payload);
            setBackendStatus('connected');
            setBackendError(null);
          } catch {
            // Ignore malformed SSE payload
          }
        });
        es.addEventListener('telemetry', (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              device: DeviceSnapshot;
              telemetry: TelemetryPoint | null;
              event: FallEvent | null;
            };
            setLiveDevice(payload.device);
            if (payload.telemetry) {
              setLiveTelemetry((prev) => [...prev.slice(-119), payload.telemetry!]);
            }
            if (payload.event) {
              setLiveEvents((prev) => mergeUniqueEvents(prev, payload.event!));
              if (payload.event.type === 'potential_fall') {
                setLiveCountdown(
                  startFallCountdown(
                    payload.event.peakAcceleration,
                    payload.event.timestamp,
                    FIRMWARE_SPECS.cancellationWindowSeconds,
                  ),
                );
                setEmergencyBannerDismissed(false);
              } else if (payload.event.type === 'cancelled') {
                setLiveCountdown((prev) => cancelFallCountdown(prev).state);
              } else if (payload.event.type === 'escalated') {
                setLiveCountdown({
                  phase: 'alert',
                  remainingSeconds: 0,
                  triggeredAt: payload.event.timestamp,
                  peakAcceleration: payload.event.peakAcceleration,
                  windowSeconds: FIRMWARE_SPECS.cancellationWindowSeconds,
                });
                setEmergencyBannerDismissed(false);
              }
            }
          } catch {
            // Ignore
          }
        });
        es.addEventListener('alert', (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              alert: AlertItem;
              event: FallEvent | null;
            };
            if (payload.alert && !payload.alert.simulated) {
              setLiveAlerts((prev) => mergeUniqueAlerts(prev, payload.alert));
              if (payload.alert.type === 'emergency') {
                setLiveCountdown({
                  phase: 'alert',
                  remainingSeconds: 0,
                  triggeredAt: payload.alert.timestamp,
                  peakAcceleration: payload.alert.peakAcceleration,
                  windowSeconds: FIRMWARE_SPECS.cancellationWindowSeconds,
                });
                setEmergencyBannerDismissed(false);
              }
            }
            if (payload.event && !payload.event.simulated) {
              setLiveEvents((prev) => mergeUniqueEvents(prev, payload.event!));
            }
          } catch {
            // Ignore
          }
        });
        es.addEventListener('ntfy_status', (ev) => {
          try {
            const status = JSON.parse((ev as MessageEvent).data) as Partial<NtfyStatus>;
            setNtfyStatus((prev) => ({ ...prev, ...status }));
          } catch {
            // Ignore
          }
        });
        es.addEventListener('connectivity', (ev) => {
          try {
            const info = JSON.parse((ev as MessageEvent).data) as {
              connectivity: DeviceSnapshot['connectivity'];
              lastSeenAt: string | null;
            };
            setLiveDevice((prev) => ({
              ...prev,
              connectivity: info.connectivity,
              lastSeenAt: info.lastSeenAt,
            }));
          } catch {
            // Ignore
          }
        });
        es.onerror = () => {
          // Keep current state; browser EventSource auto-reconnects
          setBackendStatus('offline');
        };
      } catch {
        setBackendStatus('offline');
      }
    });

    return () => {
      active = false;
      es?.close();
    };
  }, [applyBackendSnapshot, refreshBackend]);

  // Periodically recompute live connectivity status from lastSeenAt timeout
  useEffect(() => {
    const id = window.setInterval(() => {
      setLiveDevice((prev) => {
        const nextConn = deriveConnectivityStatus(prev.lastSeenAt, preferences.offlineTimeoutSeconds);
        return nextConn === prev.connectivity ? prev : { ...prev, connectivity: nextConn };
      });
    }, 3000);
    return () => window.clearInterval(id);
  }, [preferences.offlineTimeoutSeconds]);

  // Demo streaming telemetry (only when Demo Mode is active & streaming & connected)
  useEffect(() => {
    if (mode !== 'demo' || !demoStreaming) return;
    const id = window.setInterval(() => {
      if (demoDisconnectedRef.current) return;
      const point = generateNormalTelemetry();
      setDemoTelemetry((prev) => [...prev.slice(-59), point]);
      setDemoDevice((prev) => ({
        ...prev,
        connectivity: 'online',
        lastSeenAt: point.timestamp,
        latestTelemetry: point,
      }));
    }, 1500);
    return () => window.clearInterval(id);
  }, [mode, demoStreaming]);

  const escalateDemoAlert = useCallback(
    (peakAcceleration: number | null, triggeredAt: string, reason: string) => {
      const alertId = makeSimulatedId('alert');
      const alert: AlertItem = {
        id: alertId,
        timestamp: triggeredAt,
        title: '[SIMULATED] Fall Alert Escalated',
        message: `${reason}${peakAcceleration !== null ? ` Recorded peak acceleration: ${peakAcceleration.toFixed(2)} m/s².` : ''} (No real ntfy notification was sent.)`,
        priority: 5,
        tags: ['warning', 'simulated'],
        topic: 'demo-local-only',
        type: 'emergency',
        status: 'escalated',
        peakAcceleration,
        source: 'demo',
        simulated: true,
      };
      const event: FallEvent = {
        id: makeSimulatedId('evt-esc'),
        timestamp: triggeredAt,
        type: 'escalated',
        status: 'escalated',
        title: 'Fall Alert Escalated (Simulated)',
        description: reason,
        peakAcceleration,
        threshold: FIRMWARE_SPECS.defaultFallThresholdMs2,
        ax: demoDevice.latestTelemetry?.ax ?? null,
        ay: demoDevice.latestTelemetry?.ay ?? null,
        az: demoDevice.latestTelemetry?.az ?? null,
        source: 'demo',
        simulated: true,
      };
      setDemoAlerts((prev) => mergeUniqueAlerts(prev, alert));
      setDemoEvents((prev) => mergeUniqueEvents(prev, event));
      setDemoDevice((prev) => ({
        ...prev,
        monitoringState: 'alert',
        countdownRemaining: 0,
        ledActive: true,
        buzzerActive: true,
      }));
      setEmergencyBannerDismissed(false);
    },
    [demoDevice.latestTelemetry],
  );

  // Track whether the current demo countdown expiry has already been escalated
  const demoExpiredHandledRef = useRef(false);

  // Reset guard whenever a new potential fall countdown starts or clears
  useEffect(() => {
    if (demoCountdown.phase !== 'alert') {
      demoExpiredHandledRef.current = false;
    }
  }, [demoCountdown.phase]);

  // Tick Demo Mode 10-second countdown when a simulated potential fall is active
  useEffect(() => {
    if (demoCountdown.phase !== 'potential_fall') return;
    const id = window.setInterval(() => {
      setDemoCountdown((prev) => {
        const { state, expired } = tickFallCountdown(prev, 1);
        if (expired) {
          demoExpiredHandledRef.current = false;
        }
        return state;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [demoCountdown.phase]);

  // Keep demo device countdown display synced and escalate once on expiry
  useEffect(() => {
    if (demoCountdown.phase === 'potential_fall') {
      setDemoDevice((dev) => ({
        ...dev,
        countdownRemaining: demoCountdown.remainingSeconds,
        ledActive: true,
        buzzerActive: true,
      }));
    } else if (demoCountdown.phase === 'alert' && demoCountdown.triggeredAt && !demoExpiredHandledRef.current) {
      demoExpiredHandledRef.current = true;
      escalateDemoAlert(
        demoCountdown.peakAcceleration,
        new Date().toISOString(),
        '10-second SOS cancellation window expired without button press.',
      );
    }
  }, [demoCountdown.phase, demoCountdown.remainingSeconds, demoCountdown.triggeredAt, demoCountdown.peakAcceleration, escalateDemoAlert]);

  const triggerDemoScenario = useCallback(
    (scenario: DemoScenario) => {
      if (mode !== 'demo') setModeState('demo');
      const now = new Date().toISOString();

      switch (scenario) {
        case 'normal_movement': {
          demoDisconnectedRef.current = false;
          const pt = generateNormalTelemetry(now);
          setDemoTelemetry((prev) => [...prev.slice(-59), pt]);
          setDemoCountdown(createInitialCountdownState(FIRMWARE_SPECS.cancellationWindowSeconds));
          setDemoDevice((prev) => ({
            ...prev,
            connectivity: 'online',
            lastSeenAt: now,
            monitoringState: 'normal',
            latestTelemetry: pt,
            countdownRemaining: null,
            sosPressed: false,
            ledActive: false,
            buzzerActive: false,
          }));
          setDemoEvents((prev) =>
            mergeUniqueEvents(prev, {
              id: makeSimulatedId('norm'),
              timestamp: now,
              type: 'normal',
              status: 'normal',
              title: 'Normal Movement Sample (Simulated)',
              description: `Routine motion recorded at ${pt.magnitude?.toFixed(2)} m/s² (below 22 m/s² threshold).`,
              peakAcceleration: pt.magnitude,
              threshold: FIRMWARE_SPECS.defaultFallThresholdMs2,
              ax: pt.ax,
              ay: pt.ay,
              az: pt.az,
              source: 'demo',
              simulated: true,
            }),
          );
          showToast('info', `Simulated normal movement (${pt.magnitude?.toFixed(2)} m/s²).`);
          break;
        }
        case 'high_acceleration': {
          demoDisconnectedRef.current = false;
          const pt = generateHighAccelerationTelemetry(now);
          setDemoTelemetry((prev) => [...prev.slice(-59), pt]);
          setDemoDevice((prev) => ({
            ...prev,
            connectivity: 'online',
            lastSeenAt: now,
            latestTelemetry: pt,
            monitoringState: demoCountdown.phase === 'potential_fall' ? 'potential_fall' : 'normal',
          }));
          setDemoEvents((prev) =>
            mergeUniqueEvents(prev, {
              id: makeSimulatedId('high'),
              timestamp: now,
              type: 'normal',
              status: 'normal',
              title: 'High Acceleration Spike Below Threshold (Simulated)',
              description: `Brisk movement reached ${pt.magnitude?.toFixed(2)} m/s² — below the 22 m/s² fall trigger.`,
              peakAcceleration: pt.magnitude,
              threshold: FIRMWARE_SPECS.defaultFallThresholdMs2,
              ax: pt.ax,
              ay: pt.ay,
              az: pt.az,
              source: 'demo',
              simulated: true,
            }),
          );
          showToast('info', `Simulated high acceleration (${pt.magnitude?.toFixed(2)} m/s², below 22 m/s²).`);
          break;
        }
        case 'potential_fall': {
          demoDisconnectedRef.current = false;
          const pt = generateFallSpikeTelemetry(now);
          setDemoTelemetry((prev) => [...prev.slice(-59), pt]);
          setDemoCountdown(
            startFallCountdown(pt.magnitude, now, FIRMWARE_SPECS.cancellationWindowSeconds),
          );
          setEmergencyBannerDismissed(false);
          setDemoDevice((prev) => ({
            ...prev,
            connectivity: 'online',
            lastSeenAt: now,
            monitoringState: 'potential_fall',
            latestTelemetry: pt,
            countdownRemaining: FIRMWARE_SPECS.cancellationWindowSeconds,
            sosPressed: false,
            ledActive: true,
            buzzerActive: true,
          }));
          setDemoEvents((prev) =>
            mergeUniqueEvents(prev, {
              id: makeSimulatedId('pfall'),
              timestamp: now,
              type: 'potential_fall',
              status: 'pending',
              title: 'Potential Fall Detected (Simulated)',
              description: `Impact spike of ${pt.magnitude?.toFixed(2)} m/s² exceeded 22 m/s². 10-second physical SOS cancellation window started; LED & buzzer pulsing every 250 ms.`,
              peakAcceleration: pt.magnitude,
              threshold: FIRMWARE_SPECS.defaultFallThresholdMs2,
              ax: pt.ax,
              ay: pt.ay,
              az: pt.az,
              source: 'demo',
              simulated: true,
            }),
          );
          showToast('info', `Simulated potential fall (${pt.magnitude?.toFixed(2)} m/s²). 10s countdown started.`);
          break;
        }
        case 'sos_cancel': {
          const result = cancelFallCountdown(demoCountdown);
          if (!result.didCancel) {
            showToast('info', 'Trigger a Potential Fall first to simulate physical SOS cancellation.');
            return;
          }
          setDemoCountdown(result.state);
          setDemoDevice((prev) => ({
            ...prev,
            monitoringState: 'cancelled',
            countdownRemaining: 0,
            sosPressed: true,
            ledActive: false,
            buzzerActive: false,
            lastSeenAt: now,
          }));
          setDemoEvents((prev) =>
            mergeUniqueEvents(prev, {
              id: makeSimulatedId('cancel'),
              timestamp: now,
              type: 'cancelled',
              status: 'cancelled',
              title: 'Cancelled by Physical SOS Button (Simulated)',
              description: 'User pressed GPIO 25 physical SOS button before the 10-second window expired. Alert was suppressed.',
              peakAcceleration: demoCountdown.peakAcceleration,
              threshold: FIRMWARE_SPECS.defaultFallThresholdMs2,
              ax: demoDevice.latestTelemetry?.ax ?? null,
              ay: demoDevice.latestTelemetry?.ay ?? null,
              az: demoDevice.latestTelemetry?.az ?? null,
              source: 'demo',
              simulated: true,
            }),
          );
          setDemoAlerts((prev) =>
            mergeUniqueAlerts(prev, {
              id: makeSimulatedId('alert-cancel'),
              timestamp: now,
              title: '[SIMULATED] Fall Alert Cancelled',
              message: 'Simulated physical SOS button press cancelled the pending fall notification.',
              priority: 3,
              tags: ['white_check_mark', 'simulated'],
              topic: 'demo-local-only',
              type: 'cancelled',
              status: 'cancelled',
              peakAcceleration: demoCountdown.peakAcceleration,
              source: 'demo',
              simulated: true,
            }),
          );
          showToast('success', 'Simulated physical SOS button cancellation.');
          break;
        }
        case 'countdown_expire': {
          const peak = demoCountdown.peakAcceleration ?? generateFallSpikeTelemetry(now).magnitude;
          demoExpiredHandledRef.current = true;
          setDemoCountdown({
            phase: 'alert',
            remainingSeconds: 0,
            triggeredAt: now,
            peakAcceleration: peak,
            windowSeconds: FIRMWARE_SPECS.cancellationWindowSeconds,
          });
          escalateDemoAlert(
            peak,
            now,
            'Simulated countdown expiry — urgent fall notification generated locally.',
          );
          showToast('error', 'Simulated countdown expired — emergency alert escalated.');
          break;
        }
        case 'emergency_alert': {
          const pt = generateFallSpikeTelemetry(now);
          demoExpiredHandledRef.current = true;
          setDemoTelemetry((prev) => [...prev.slice(-59), pt]);
          setDemoCountdown({
            phase: 'alert',
            remainingSeconds: 0,
            triggeredAt: now,
            peakAcceleration: pt.magnitude,
            windowSeconds: FIRMWARE_SPECS.cancellationWindowSeconds,
          });
          escalateDemoAlert(
            pt.magnitude,
            now,
            `Immediate simulated emergency fall alert (impact ${pt.magnitude?.toFixed(2)} m/s²).`,
          );
          showToast('error', 'Simulated emergency alert triggered (local demo only).');
          break;
        }
        case 'disconnect': {
          demoDisconnectedRef.current = true;
          setDemoDevice((prev) => ({
            ...prev,
            connectivity: 'offline',
            monitoringState: 'unknown',
            ledActive: null,
            buzzerActive: null,
            sosPressed: null,
          }));
          showToast('info', 'Simulated device disconnection. Status is now Offline.');
          break;
        }
      }
    },
    [demoCountdown, demoDevice.latestTelemetry, escalateDemoAlert, mode, showToast],
  );

  const resetDemoState = useCallback(() => {
    demoDisconnectedRef.current = false;
    const pt = generateNormalTelemetry();
    setDemoDevice(createInitialDemoDevice(preferences.deviceName, preferences.offlineTimeoutSeconds));
    setDemoTelemetry([pt]);
    setDemoCountdown(createInitialCountdownState(FIRMWARE_SPECS.cancellationWindowSeconds));
    setEmergencyBannerDismissed(false);
    showToast('info', 'Demo device reset to normal online state.');
  }, [preferences.deviceName, preferences.offlineTimeoutSeconds, showToast]);

  const clearDemoHistory = useCallback(() => {
    setDemoEvents([]);
    setDemoAlerts([]);
    showToast('info', 'Cleared simulated demo events and alerts.');
  }, [showToast]);

  const updatePreferences = useCallback(
    (partial: Partial<DashboardPreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...partial };
        savePreferences(next);
        if (partial.deviceName !== undefined) {
          setLiveDevice((d) => (d.lastSeenAt ? d : { ...d, name: next.deviceName }));
          setDemoDevice((d) => ({ ...d, name: `${next.deviceName} (Simulated)` }));
        }
        return next;
      });
    },
    [],
  );

  const saveNtfySettings = useCallback(
    async (payload: { server: string; topic: string; subscribeEnabled: boolean }) => {
      updatePreferences({
        ntfyServer: payload.server,
        ntfyTopic: payload.topic,
        subscribeEnabled: payload.subscribeEnabled,
      });
      if (backendStatus === 'connected') {
        const res = await updateBackendNtfyConfig(payload);
        setNtfyStatus(res.ntfy);
        showToast('success', 'Saved ntfy subscription settings on the backend.');
      } else {
        setNtfyStatus((prev) => ({
          ...prev,
          server: payload.server,
          topic: payload.topic,
          subscribeEnabled: payload.subscribeEnabled,
        }));
        showToast(
          'info',
          'Saved ntfy preferences locally. Start the Node.js backend to activate server-side subscription.',
        );
      }
    },
    [backendStatus, showToast, updatePreferences],
  );

  const sendTestAlert = useCallback(
    async (payload: { message: string; sendToNtfy: boolean }) => {
      if (backendStatus === 'connected') {
        const res = await sendManualTestNotification(payload);
        if (res.alert) {
          setLiveAlerts((prev) => mergeUniqueAlerts(prev, res.alert));
        }
        showToast(
          'success',
          res.publishedToNtfy
            ? 'Low-priority [TEST] notification published to ntfy.'
            : 'Local loopback [TEST] alert recorded in Alert Center (no external alert sent).',
        );
        return { publishedToNtfy: res.publishedToNtfy };
      }

      if (payload.sendToNtfy) {
        throw new Error(
          'External ntfy test publishing requires the running Node.js backend with ALLOW_NTFY_TEST_PUBLISH=true.',
        );
      }

      const localTest: AlertItem = {
        id: `local-test-${Date.now()}`,
        timestamp: new Date().toISOString(),
        title: '[TEST] Local Loopback Notification',
        message: `${payload.message || 'Manual test alert'} (Stored locally only — backend offline, no real alert sent.)`,
        priority: 2,
        tags: ['test', 'local'],
        topic: preferences.ntfyTopic || 'local-only',
        type: 'test',
        status: 'test',
        peakAcceleration: null,
        source: 'local-test',
        simulated: false,
      };
      setLiveAlerts((prev) => mergeUniqueAlerts(prev, localTest));
      showToast('success', 'Local loopback [TEST] notification added (no external alert sent).');
      return { publishedToNtfy: false };
    },
    [backendStatus, preferences.ntfyTopic, showToast],
  );

  const activeDevice = mode === 'demo' ? demoDevice : liveDevice;
  const activeTelemetry = mode === 'demo' ? demoTelemetry : liveTelemetry;
  const activeEvents = mode === 'demo' ? demoEvents : liveEvents;
  const activeAlerts = mode === 'demo' ? demoAlerts : liveAlerts;
  const activeCountdown = mode === 'demo' ? demoCountdown : liveCountdown;
  const isEmergencyActive =
    activeCountdown.phase === 'alert' || activeDevice.monitoringState === 'alert';

  const value = useMemo<FallGuardContextValue>(
    () => ({
      mode,
      setMode: setModeState,
      preferences,
      updatePreferences,
      backendStatus,
      backendError,
      capabilities,
      ntfyStatus,
      device: activeDevice,
      telemetryHistory: activeTelemetry,
      events: activeEvents,
      alerts: activeAlerts,
      liveEventsCount: liveEvents.length,
      demoEventsCount: demoEvents.length,
      countdown: activeCountdown,
      isEmergencyActive,
      demoStreaming,
      setDemoStreaming,
      triggerDemoScenario,
      resetDemoState,
      clearDemoHistory,
      saveNtfySettings,
      sendTestAlert,
      refreshBackend,
      acknowledgeAlertBanner: () => setEmergencyBannerDismissed(true),
      emergencyBannerDismissed,
      statusMessage,
      dismissStatusMessage: () => setStatusMessage(null),
    }),
    [
      mode,
      preferences,
      updatePreferences,
      backendStatus,
      backendError,
      capabilities,
      ntfyStatus,
      activeDevice,
      activeTelemetry,
      activeEvents,
      activeAlerts,
      liveEvents.length,
      demoEvents.length,
      activeCountdown,
      isEmergencyActive,
      demoStreaming,
      triggerDemoScenario,
      resetDemoState,
      clearDemoHistory,
      saveNtfySettings,
      sendTestAlert,
      refreshBackend,
      emergencyBannerDismissed,
      statusMessage,
    ],
  );

  return <FallGuardContext.Provider value={value}>{children}</FallGuardContext.Provider>;
}

export function useFallGuard(): FallGuardContextValue {
  const ctx = useContext(FallGuardContext);
  if (!ctx) throw new Error('useFallGuard must be used within FallGuardProvider');
  return ctx;
}
