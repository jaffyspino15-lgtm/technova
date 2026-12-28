export type RouteId =
  | 'dashboard'
  | 'fall-detection'
  | 'alerts'
  | 'device'
  | 'history'
  | 'settings';

export type DataMode = 'live' | 'demo';

export type ConnectivityStatus = 'online' | 'offline' | 'unknown';

export type MonitoringState = 'normal' | 'potential_fall' | 'alert' | 'cancelled' | 'unknown';

export type EventStatus = 'normal' | 'pending' | 'cancelled' | 'escalated';

export type AlertType = 'emergency' | 'cancelled' | 'test' | 'info';

export type NtfyConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

export interface TelemetryPoint {
  timestamp: string;
  ax: number | null;
  ay: number | null;
  az: number | null;
  magnitude: number | null;
  simulated: boolean;
}

export interface DeviceSnapshot {
  id: string;
  name: string;
  connectivity: ConnectivityStatus;
  lastSeenAt: string | null;
  offlineTimeoutSeconds: number;
  monitoringState: MonitoringState;
  latestTelemetry: TelemetryPoint | null;
  countdownRemaining: number | null;
  sosPressed: boolean | null;
  ledActive: boolean | null;
  buzzerActive: boolean | null;
  batteryPercent: number | null;
  rssi: number | null;
  firmwareVersion: string | null;
  telemetrySupported: boolean;
}

export interface FallEvent {
  id: string;
  timestamp: string;
  type: 'normal' | 'potential_fall' | 'cancelled' | 'escalated';
  status: EventStatus;
  title: string;
  description: string;
  peakAcceleration: number | null;
  threshold: number;
  ax: number | null;
  ay: number | null;
  az: number | null;
  source: 'telemetry' | 'ntfy' | 'demo';
  simulated: boolean;
}

export interface AlertItem {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  priority: number;
  tags: string[];
  topic: string;
  type: AlertType;
  status: 'escalated' | 'cancelled' | 'test' | 'received';
  peakAcceleration: number | null;
  source: 'ntfy' | 'ntfy-test' | 'local-test' | 'demo';
  simulated: boolean;
}

export interface NtfyStatus {
  server: string;
  topic: string;
  subscribeEnabled: boolean;
  lastMessageAt: string | null;
  connectionStatus: NtfyConnectionStatus;
  lastError: string | null;
  allowTestPublish: boolean;
}

export interface BackendCapabilities {
  telemetryAuthConfigured: boolean;
  remoteDeviceConfigSupported: boolean;
  ntfyAccessTokenConfigured: boolean;
}

export interface BackendStateResponse {
  device: DeviceSnapshot;
  telemetryHistory: TelemetryPoint[];
  events: FallEvent[];
  alerts: AlertItem[];
  ntfy: NtfyStatus;
  capabilities: BackendCapabilities;
}

export interface DashboardPreferences {
  deviceName: string;
  ntfyServer: string;
  ntfyTopic: string;
  subscribeEnabled: boolean;
  showAxesOnChart: boolean;
  compactTables: boolean;
  soundAlertEnabled: boolean;
  referenceFallThreshold: number;
  referenceCancelWindowSeconds: number;
  offlineTimeoutSeconds: number;
}

export type DemoScenario =
  | 'normal_movement'
  | 'high_acceleration'
  | 'potential_fall'
  | 'sos_cancel'
  | 'countdown_expire'
  | 'emergency_alert'
  | 'disconnect';
