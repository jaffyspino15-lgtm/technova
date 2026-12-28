import crypto from 'node:crypto';

export const DEFAULT_FALL_THRESHOLD = 22; // m/s²
export const DEFAULT_CANCEL_WINDOW_SECONDS = 10;
export const DEFAULT_OFFLINE_TIMEOUT_SECONDS = 30;

export function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

export function calculateMagnitude(ax, ay, az) {
  return Number(Math.sqrt(ax * ax + ay * ay + az * az).toFixed(2));
}

export function sanitizeString(value, maxLength = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function isValidHttpUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidTopic(topic) {
  if (typeof topic !== 'string') return false;
  return /^[a-zA-Z0-9_-]{3,64}$/.test(topic.trim());
}

export function timingSafeEqualsString(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Validates an optional telemetry payload from future ESP32 firmware.
 * Never fabricates missing fields; optional hardware states remain null.
 */
export function validateTelemetryPayload(body) {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Payload must be a JSON object.' };
  }

  const errors = [];
  const hasAx = body.ax !== undefined;
  const hasAy = body.ay !== undefined;
  const hasAz = body.az !== undefined;

  if (hasAx || hasAy || hasAz) {
    if (!isFiniteNumber(body.ax) || !isFiniteNumber(body.ay) || !isFiniteNumber(body.az)) {
      errors.push('ax, ay, and az must all be finite numbers when provided.');
    }
  }

  const allowedStates = ['normal', 'potential_fall', 'alert', 'cancelled', 'unknown'];
  const state = body.state ? sanitizeString(body.state, 32) : undefined;
  if (state && !allowedStates.includes(state)) {
    errors.push(`Invalid state. Allowed: ${allowedStates.join(', ')}`);
  }

  const eventTypeAllowed = ['telemetry', 'potential_fall', 'sos_cancelled', 'fall_escalated', 'heartbeat'];
  const eventType = body.eventType ? sanitizeString(body.eventType, 32) : 'telemetry';
  if (!eventTypeAllowed.includes(eventType)) {
    errors.push(`Invalid eventType. Allowed: ${eventTypeAllowed.join(', ')}`);
  }

  if (body.countdownRemaining !== undefined && body.countdownRemaining !== null) {
    if (!isFiniteNumber(body.countdownRemaining) || body.countdownRemaining < 0 || body.countdownRemaining > 120) {
      errors.push('countdownRemaining must be a number between 0 and 120.');
    }
  }

  if (errors.length > 0) {
    return { ok: false, error: errors.join(' ') };
  }

  const timestamp =
    typeof body.timestamp === 'string' && !Number.isNaN(Date.parse(body.timestamp))
      ? new Date(body.timestamp).toISOString()
      : new Date().toISOString();

  const ax = hasAx ? Number(body.ax.toFixed(2)) : null;
  const ay = hasAy ? Number(body.ay.toFixed(2)) : null;
  const az = hasAz ? Number(body.az.toFixed(2)) : null;
  const magnitude =
    isFiniteNumber(body.magnitude)
      ? Number(body.magnitude.toFixed(2))
      : ax !== null && ay !== null && az !== null
        ? calculateMagnitude(ax, ay, az)
        : null;

  return {
    ok: true,
    data: {
      deviceId: sanitizeString(body.deviceId || 'esp32-id-card', 64),
      deviceName: body.deviceName ? sanitizeString(body.deviceName, 80) : undefined,
      timestamp,
      ax,
      ay,
      az,
      magnitude,
      threshold: isFiniteNumber(body.threshold) ? Number(body.threshold.toFixed(1)) : null,
      state: state || null,
      eventType,
      countdownRemaining:
        isFiniteNumber(body.countdownRemaining) ? Number(body.countdownRemaining.toFixed(1)) : null,
      sosPressed: typeof body.sosPressed === 'boolean' ? body.sosPressed : null,
      ledActive: typeof body.ledActive === 'boolean' ? body.ledActive : null,
      buzzerActive: typeof body.buzzerActive === 'boolean' ? body.buzzerActive : null,
      batteryPercent:
        isFiniteNumber(body.batteryPercent) && body.batteryPercent >= 0 && body.batteryPercent <= 100
          ? Math.round(body.batteryPercent)
          : null,
      rssi: isFiniteNumber(body.rssi) ? Math.round(body.rssi) : null,
      firmwareVersion: body.firmwareVersion ? sanitizeString(body.firmwareVersion, 32) : null,
    },
  };
}

export function deriveDeviceConnectivity(lastSeenAt, timeoutSeconds = DEFAULT_OFFLINE_TIMEOUT_SECONDS, nowMs = Date.now()) {
  if (!lastSeenAt) return 'unknown';
  const lastMs = Date.parse(lastSeenAt);
  if (Number.isNaN(lastMs)) return 'unknown';
  return nowMs - lastMs <= timeoutSeconds * 1000 ? 'online' : 'offline';
}

export function parseNtfyMessage(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.event && raw.event !== 'message') return null;

  const message = sanitizeString(raw.message || '', 1000);
  const title = sanitizeString(raw.title || 'FallGuard Notification', 160);
  const tags = Array.isArray(raw.tags) ? raw.tags.map((t) => sanitizeString(String(t), 40)).filter(Boolean) : [];
  const priority = Number.isInteger(raw.priority) && raw.priority >= 1 && raw.priority <= 5 ? raw.priority : 3;
  const timestamp = raw.time ? new Date(raw.time * 1000).toISOString() : new Date().toISOString();

  const lower = `${title} ${message} ${tags.join(' ')}`.toLowerCase();
  const isTest = lower.includes('[test]') || tags.includes('test');
  const isCancel = lower.includes('cancel');
  const isFall = !isTest && !isCancel && (lower.includes('fall') || lower.includes('sos') || priority >= 5);

  const type = isTest ? 'test' : isCancel ? 'cancelled' : isFall ? 'emergency' : 'info';

  // Try to extract acceleration value if mentioned in alert message (e.g., "26.4 m/s²" or "26.4 m/s2")
  const accelMatch = message.match(/(\d+(?:\.\d+)?)\s*m\/s(?:\^?2|²)/i);
  const peakAcceleration = accelMatch ? Number(accelMatch[1]) : null;

  return {
    id: sanitizeString(raw.id || crypto.randomUUID(), 80),
    timestamp,
    title,
    message: message || title,
    priority,
    tags,
    topic: sanitizeString(raw.topic || '', 64),
    type,
    status: isTest ? 'test' : isCancel ? 'cancelled' : isFall ? 'escalated' : 'received',
    peakAcceleration,
    source: 'ntfy',
    simulated: false,
  };
}
