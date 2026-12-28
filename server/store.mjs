import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { deriveDeviceConnectivity, DEFAULT_OFFLINE_TIMEOUT_SECONDS } from './validation.mjs';

const MAX_TELEMETRY = 240;
const MAX_EVENTS = 1000;
const MAX_ALERTS = 500;

function createInitialState() {
  return {
    device: {
      id: 'esp32-id-card',
      name: 'FallGuard ID Card',
      lastSeenAt: null,
      monitoringState: 'unknown', // 'normal' | 'potential_fall' | 'alert' | 'cancelled' | 'unknown'
      latestTelemetry: null,
      countdownRemaining: null,
      sosPressed: null,
      ledActive: null,
      buzzerActive: null,
      batteryPercent: null,
      rssi: null,
      firmwareVersion: null,
      telemetrySupported: false,
    },
    telemetryHistory: [],
    events: [],
    alerts: [],
    ntfyConfig: {
      server: process.env.NTFY_SERVER || 'https://ntfy.sh',
      topic: process.env.NTFY_TOPIC || '',
      subscribeEnabled: process.env.NTFY_SUBSCRIBE === 'true',
      lastMessageAt: null,
      connectionStatus: 'disconnected',
      lastError: null,
    },
  };
}

export class FallGuardStore {
  constructor(dataDir, offlineTimeoutSeconds = DEFAULT_OFFLINE_TIMEOUT_SECONDS) {
    this.dataDir = dataDir;
    this.offlineTimeoutSeconds = offlineTimeoutSeconds;
    this.filePath = path.join(dataDir, 'fallguard-real-store.json');
    this.state = createInitialState();
    this.load();
  }

  load() {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          this.state = {
            ...createInitialState(),
            ...parsed,
            device: { ...createInitialState().device, ...(parsed.device || {}) },
            ntfyConfig: {
              ...createInitialState().ntfyConfig,
              ...(parsed.ntfyConfig || {}),
              // Env vars take precedence for server bootstrap safety
              server: process.env.NTFY_SERVER || parsed.ntfyConfig?.server || 'https://ntfy.sh',
              topic: process.env.NTFY_TOPIC || parsed.ntfyConfig?.topic || '',
              subscribeEnabled:
                process.env.NTFY_SUBSCRIBE !== undefined
                  ? process.env.NTFY_SUBSCRIBE === 'true'
                  : Boolean(parsed.ntfyConfig?.subscribeEnabled),
              connectionStatus: 'disconnected',
              lastError: null,
            },
          };
        }
      }
    } catch (err) {
      console.error('[store] Failed to load persisted state, starting fresh:', err.message);
      this.state = createInitialState();
    }
  }

  save() {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.filePath);
    } catch (err) {
      console.error('[store] Failed to persist state:', err.message);
    }
  }

  recordTelemetry(payload) {
    const dev = this.state.device;
    dev.id = payload.deviceId || dev.id;
    if (payload.deviceName) dev.name = payload.deviceName;
    dev.lastSeenAt = payload.timestamp;
    dev.telemetrySupported = true;

    if (payload.state) dev.monitoringState = payload.state;
    else if (payload.eventType === 'potential_fall') dev.monitoringState = 'potential_fall';
    else if (payload.eventType === 'fall_escalated') dev.monitoringState = 'alert';
    else if (payload.eventType === 'sos_cancelled') dev.monitoringState = 'cancelled';
    else if (payload.eventType === 'telemetry' && dev.monitoringState === 'unknown') {
      dev.monitoringState = 'normal';
    }

    if (payload.countdownRemaining !== null) dev.countdownRemaining = payload.countdownRemaining;
    if (payload.sosPressed !== null) dev.sosPressed = payload.sosPressed;
    if (payload.ledActive !== null) dev.ledActive = payload.ledActive;
    if (payload.buzzerActive !== null) dev.buzzerActive = payload.buzzerActive;
    if (payload.batteryPercent !== null) dev.batteryPercent = payload.batteryPercent;
    if (payload.rssi !== null) dev.rssi = payload.rssi;
    if (payload.firmwareVersion !== null) dev.firmwareVersion = payload.firmwareVersion;

    if (payload.magnitude !== null || payload.ax !== null) {
      const point = {
        timestamp: payload.timestamp,
        ax: payload.ax,
        ay: payload.ay,
        az: payload.az,
        magnitude: payload.magnitude,
        simulated: false,
      };
      dev.latestTelemetry = point;
      this.state.telemetryHistory.push(point);
      if (this.state.telemetryHistory.length > MAX_TELEMETRY) {
        this.state.telemetryHistory = this.state.telemetryHistory.slice(-MAX_TELEMETRY);
      }
    }

    let createdEvent = null;
    if (['potential_fall', 'sos_cancelled', 'fall_escalated'].includes(payload.eventType)) {
      const statusMap = {
        potential_fall: 'pending',
        sos_cancelled: 'cancelled',
        fall_escalated: 'escalated',
      };
      const summaryMap = {
        potential_fall: 'Potential fall detected — 10s physical SOS cancellation window started.',
        sos_cancelled: 'Pending fall alert cancelled via physical SOS button.',
        fall_escalated: 'Fall alert escalated after cancellation window expired.',
      };
      createdEvent = {
        id: crypto.randomUUID(),
        timestamp: payload.timestamp,
        type: payload.eventType === 'sos_cancelled' ? 'cancelled' : payload.eventType === 'fall_escalated' ? 'escalated' : 'potential_fall',
        status: statusMap[payload.eventType],
        title:
          payload.eventType === 'potential_fall'
            ? 'Potential Fall Detected'
            : payload.eventType === 'sos_cancelled'
              ? 'Alert Cancelled by Physical SOS'
              : 'Fall Alert Escalated',
        description: summaryMap[payload.eventType],
        peakAcceleration: payload.magnitude,
        threshold: payload.threshold ?? 22,
        ax: payload.ax,
        ay: payload.ay,
        az: payload.az,
        source: 'telemetry',
        simulated: false,
      };
      this.state.events.unshift(createdEvent);
      if (this.state.events.length > MAX_EVENTS) {
        this.state.events = this.state.events.slice(0, MAX_EVENTS);
      }
    }

    this.save();
    return { device: this.getDeviceSnapshot(), telemetry: dev.latestTelemetry, event: createdEvent };
  }

  recordAlert(alert) {
    // Deduplicate by alert id
    if (this.state.alerts.some((existing) => existing.id === alert.id)) {
      return null;
    }

    this.state.alerts.unshift(alert);
    if (this.state.alerts.length > MAX_ALERTS) {
      this.state.alerts = this.state.alerts.slice(0, MAX_ALERTS);
    }

    if (alert.source === 'ntfy' && alert.type !== 'test') {
      this.state.ntfyConfig.lastMessageAt = alert.timestamp;
    }

    // Map emergency/cancelled real ntfy alerts into the real event log
    let createdEvent = null;
    if (alert.type === 'emergency' || alert.type === 'cancelled') {
      createdEvent = {
        id: `evt-${alert.id}`,
        timestamp: alert.timestamp,
        type: alert.type === 'cancelled' ? 'cancelled' : 'escalated',
        status: alert.type === 'cancelled' ? 'cancelled' : 'escalated',
        title: alert.title,
        description: alert.message,
        peakAcceleration: alert.peakAcceleration ?? null,
        threshold: 22,
        ax: null,
        ay: null,
        az: null,
        source: 'ntfy',
        simulated: false,
      };
      this.state.events.unshift(createdEvent);
      if (this.state.events.length > MAX_EVENTS) {
        this.state.events = this.state.events.slice(0, MAX_EVENTS);
      }

      if (alert.type === 'emergency') {
        this.state.device.monitoringState = 'alert';
      } else if (alert.type === 'cancelled') {
        this.state.device.monitoringState = 'cancelled';
      }
    }

    this.save();
    return { alert, event: createdEvent };
  }

  updateNtfyConfig(partial) {
    this.state.ntfyConfig = {
      ...this.state.ntfyConfig,
      ...partial,
    };
    this.save();
    return { ...this.state.ntfyConfig };
  }

  getDeviceSnapshot() {
    const dev = this.state.device;
    return {
      ...dev,
      connectivity: deriveDeviceConnectivity(dev.lastSeenAt, this.offlineTimeoutSeconds),
      offlineTimeoutSeconds: this.offlineTimeoutSeconds,
    };
  }

  getPublicState() {
    return {
      device: this.getDeviceSnapshot(),
      telemetryHistory: this.state.telemetryHistory.slice(-120),
      events: this.state.events,
      alerts: this.state.alerts,
      ntfy: {
        server: this.state.ntfyConfig.server,
        topic: this.state.ntfyConfig.topic,
        subscribeEnabled: this.state.ntfyConfig.subscribeEnabled,
        lastMessageAt: this.state.ntfyConfig.lastMessageAt,
        connectionStatus: this.state.ntfyConfig.connectionStatus,
        lastError: this.state.ntfyConfig.lastError,
        allowTestPublish: process.env.ALLOW_NTFY_TEST_PUBLISH === 'true',
      },
      capabilities: {
        telemetryAuthConfigured: Boolean(process.env.DEVICE_API_KEY),
        remoteDeviceConfigSupported: Boolean(process.env.REMOTE_DEVICE_API_URL),
        ntfyAccessTokenConfigured: Boolean(process.env.NTFY_ACCESS_TOKEN),
      },
    };
  }
}
