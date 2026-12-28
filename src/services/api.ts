import type { AlertItem, BackendStateResponse, NtfyStatus } from '../types/fallguard';

const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function apiUrl(path: string): string {
  return `${BASE}${path}`;
}

export async function fetchBackendState(): Promise<BackendStateResponse> {
  const res = await fetch(apiUrl('/api/state'), {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Backend responded with HTTP ${res.status}`);
  }
  return (await res.json()) as BackendStateResponse;
}

export async function updateBackendNtfyConfig(payload: {
  server: string;
  topic: string;
  subscribeEnabled: boolean;
}): Promise<{ ok: boolean; ntfy: NtfyStatus }> {
  const res = await fetch(apiUrl('/api/config/ntfy'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; ok?: boolean; ntfy?: NtfyStatus };
  if (!res.ok) {
    throw new Error(data.error || `Failed to update ntfy config (HTTP ${res.status})`);
  }
  return { ok: true, ntfy: data.ntfy! };
}

export async function sendManualTestNotification(payload: {
  message: string;
  sendToNtfy: boolean;
}): Promise<{ ok: boolean; publishedToNtfy: boolean; alert: AlertItem }> {
  const res = await fetch(apiUrl('/api/alerts/test'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    ok?: boolean;
    publishedToNtfy?: boolean;
    alert?: AlertItem;
  };
  if (!res.ok) {
    throw new Error(data.error || `Failed to send test alert (HTTP ${res.status})`);
  }
  return {
    ok: true,
    publishedToNtfy: Boolean(data.publishedToNtfy),
    alert: data.alert!,
  };
}

export function openBackendEventStream(): EventSource {
  return new EventSource(apiUrl('/api/stream'));
}
