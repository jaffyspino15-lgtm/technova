import { isValidHttpUrl, isValidTopic, parseNtfyMessage } from './validation.mjs';

export class NtfySubscriber {
  constructor({ onAlert, onStatus }) {
    this.onAlert = onAlert;
    this.onStatus = onStatus;
    this.abortController = null;
    this.reconnectTimer = null;
    this.stopped = false;
    this.config = {
      server: 'https://ntfy.sh',
      topic: '',
      subscribeEnabled: false,
      accessToken: '',
    };
  }

  configure(nextConfig) {
    this.config = { ...this.config, ...nextConfig };
    this.restart();
  }

  stop() {
    this.stopped = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.onStatus({ connectionStatus: 'disconnected', lastError: null });
  }

  restart() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.stopped = false;

    if (!this.config.subscribeEnabled || !this.config.topic) {
      this.onStatus({ connectionStatus: 'disconnected', lastError: null });
      return;
    }

    if (!isValidHttpUrl(this.config.server) || !isValidTopic(this.config.topic)) {
      this.onStatus({
        connectionStatus: 'error',
        lastError: 'Invalid ntfy server URL or topic format.',
      });
      return;
    }

    this.connect();
  }

  async connect() {
    if (this.stopped) return;
    const base = this.config.server.replace(/\/+$/, '');
    const url = `${base}/${encodeURIComponent(this.config.topic.trim())}/json?since=10m`;

    const controller = new AbortController();
    this.abortController = controller;
    this.onStatus({ connectionStatus: 'connecting', lastError: null });

    try {
      const headers = { Accept: 'application/x-ndjson, text/plain' };
      if (this.config.accessToken) {
        headers.Authorization = `Bearer ${this.config.accessToken}`;
      }

      const res = await fetch(url, { headers, signal: controller.signal });
      if (!res.ok || !res.body) {
        throw new Error(`ntfy responded with HTTP ${res.status}`);
      }

      this.onStatus({ connectionStatus: 'connected', lastError: null });

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!this.stopped) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const parsed = JSON.parse(trimmed);
            const alert = parseNtfyMessage(parsed);
            if (alert) this.onAlert(alert);
          } catch {
            // Ignore malformed keepalive lines
          }
        }
      }

      if (!this.stopped) {
        this.onStatus({ connectionStatus: 'disconnected', lastError: 'Stream closed by ntfy server.' });
        this.scheduleReconnect();
      }
    } catch (err) {
      if (controller.signal.aborted || this.stopped) return;
      this.onStatus({ connectionStatus: 'error', lastError: err.message || 'Failed to subscribe to ntfy.' });
      this.scheduleReconnect();
    }
  }

  scheduleReconnect() {
    if (this.stopped || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 8000);
  }
}

/**
 * Publishes an explicitly labeled low-priority test message ONLY when called
 * manually by the user and permitted by ALLOW_NTFY_TEST_PUBLISH=true.
 */
export async function publishTestNotification({ server, topic, accessToken, message }) {
  if (!isValidHttpUrl(server) || !isValidTopic(topic)) {
    throw new Error('Invalid ntfy server URL or topic.');
  }
  const base = server.replace(/\/+$/, '');
  const url = `${base}/${encodeURIComponent(topic.trim())}`;
  const headers = {
    Title: '[TEST] FallGuard Connectivity Check',
    Priority: '2',
    Tags: 'test,information_source',
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const body = `[TEST] ${message || 'Manual low-priority test notification from FallGuard dashboard. Not a real emergency.'}`;
  const res = await fetch(url, { method: 'POST', headers, body });
  if (!res.ok) {
    throw new Error(`ntfy publish failed with HTTP ${res.status}`);
  }
  return res.json().catch(() => ({ ok: true }));
}
