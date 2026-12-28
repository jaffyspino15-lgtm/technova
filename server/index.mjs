import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FallGuardStore } from './store.mjs';
import { NtfySubscriber, publishTestNotification } from './ntfyClient.mjs';
import {
  DEFAULT_OFFLINE_TIMEOUT_SECONDS,
  isValidHttpUrl,
  isValidTopic,
  sanitizeString,
  timingSafeEqualsString,
  validateTelemetryPayload,
} from './validation.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const DEVICE_API_KEY = process.env.DEVICE_API_KEY || '';
const NTFY_ACCESS_TOKEN = process.env.NTFY_ACCESS_TOKEN || '';
const OFFLINE_TIMEOUT_SECONDS = Math.max(
  10,
  Number(process.env.DEVICE_OFFLINE_TIMEOUT_SECONDS || DEFAULT_OFFLINE_TIMEOUT_SECONDS),
);

const store = new FallGuardStore(DATA_DIR, OFFLINE_TIMEOUT_SECONDS);
const sseClients = new Set();

function broadcast(eventName, payload) {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(frame);
    } catch {
      sseClients.delete(res);
    }
  }
}

const ntfySubscriber = new NtfySubscriber({
  onAlert: (alert) => {
    const recorded = store.recordAlert(alert);
    if (recorded) {
      broadcast('alert', recorded);
    }
  },
  onStatus: (status) => {
    const updated = store.updateNtfyConfig(status);
    broadcast('ntfy_status', {
      connectionStatus: updated.connectionStatus,
      lastError: updated.lastError,
      lastMessageAt: updated.lastMessageAt,
      server: updated.server,
      topic: updated.topic,
      subscribeEnabled: updated.subscribeEnabled,
    });
  },
});

ntfySubscriber.configure({
  server: store.state.ntfyConfig.server,
  topic: store.state.ntfyConfig.topic,
  subscribeEnabled: store.state.ntfyConfig.subscribeEnabled,
  accessToken: NTFY_ACCESS_TOKEN,
});

// Periodically check last-seen timeout and notify connected browsers if device goes offline
setInterval(() => {
  broadcast('connectivity', {
    connectivity: store.getDeviceSnapshot().connectivity,
    lastSeenAt: store.state.device.lastSeenAt,
    offlineTimeoutSeconds: OFFLINE_TIMEOUT_SECONDS,
  });
}, 5000).unref();

// Simple in-memory rate limit map for telemetry & test notification endpoints
const rateBuckets = new Map();
function allowRate(key, limit, windowMs) {
  const now = Date.now();
  const bucket = rateBuckets.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + windowMs;
  }
  bucket.count += 1;
  rateBuckets.set(key, bucket);
  return bucket.count <= limit;
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key');
}

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let bytes = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > maxBytes) {
        req.destroy();
        reject(new Error('Request body too large.'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON body.'));
      }
    });
    req.on('error', reject);
  });
}

function extractApiKey(req) {
  const headerKey = req.headers['x-api-key'];
  if (typeof headerKey === 'string' && headerKey.trim()) return headerKey.trim();
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, {
        status: 'ok',
        timestamp: new Date().toISOString(),
        telemetryAuthConfigured: Boolean(DEVICE_API_KEY),
        ntfyConnectionStatus: store.state.ntfyConfig.connectionStatus,
      });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/state') {
      sendJson(res, 200, store.getPublicState());
      return;
    }

    if (req.method === 'GET' && pathname === '/api/events') {
      const typeFilter = parsedUrl.searchParams.get('type');
      const query = (parsedUrl.searchParams.get('q') || '').toLowerCase();
      let events = store.state.events;
      if (typeFilter && typeFilter !== 'all') {
        events = events.filter((e) => e.status === typeFilter || e.type === typeFilter);
      }
      if (query) {
        events = events.filter(
          (e) =>
            e.title.toLowerCase().includes(query) ||
            e.description.toLowerCase().includes(query),
        );
      }
      sendJson(res, 200, { events });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/alerts') {
      sendJson(res, 200, { alerts: store.state.alerts });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/stream') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.write(`event: snapshot\ndata: ${JSON.stringify(store.getPublicState())}\n\n`);
      sseClients.add(res);
      req.on('close', () => {
        sseClients.delete(res);
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/telemetry') {
      if (!DEVICE_API_KEY) {
        sendJson(res, 503, {
          error: 'Telemetry ingestion is disabled until DEVICE_API_KEY is configured on the server.',
        });
        return;
      }
      const clientIp = req.socket.remoteAddress || 'unknown';
      if (!allowRate(`telemetry:${clientIp}`, 120, 60_000)) {
        sendJson(res, 429, { error: 'Rate limit exceeded.' });
        return;
      }
      const providedKey = extractApiKey(req);
      if (!timingSafeEqualsString(providedKey, DEVICE_API_KEY)) {
        sendJson(res, 401, { error: 'Unauthorized: invalid or missing device API key.' });
        return;
      }
      const body = await readJsonBody(req);
      const validation = validateTelemetryPayload(body);
      if (!validation.ok) {
        sendJson(res, 400, { error: validation.error });
        return;
      }
      const result = store.recordTelemetry(validation.data);
      broadcast('telemetry', result);
      sendJson(res, 202, { ok: true, device: result.device });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/config/ntfy') {
      const body = await readJsonBody(req);
      const nextServer = sanitizeString(body.server || store.state.ntfyConfig.server, 200);
      const nextTopic = sanitizeString(body.topic ?? store.state.ntfyConfig.topic, 64);
      const subscribeEnabled = Boolean(body.subscribeEnabled);

      if (!isValidHttpUrl(nextServer)) {
        sendJson(res, 400, { error: 'Please provide a valid http(s) ntfy server URL.' });
        return;
      }
      if (nextTopic && !isValidTopic(nextTopic)) {
        sendJson(res, 400, {
          error: 'Topic must be 3–64 characters using letters, numbers, hyphens, or underscores.',
        });
        return;
      }

      const updated = store.updateNtfyConfig({
        server: nextServer,
        topic: nextTopic,
        subscribeEnabled,
      });

      ntfySubscriber.configure({
        server: updated.server,
        topic: updated.topic,
        subscribeEnabled: updated.subscribeEnabled,
        accessToken: NTFY_ACCESS_TOKEN,
      });

      sendJson(res, 200, { ok: true, ntfy: updated });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/alerts/test') {
      const clientIp = req.socket.remoteAddress || 'unknown';
      if (!allowRate(`test:${clientIp}`, 10, 60_000)) {
        sendJson(res, 429, { error: 'Too many test notifications. Please wait a minute.' });
        return;
      }
      const body = await readJsonBody(req);
      const message = sanitizeString(
        body.message || 'Manual low-priority test notification (not a real emergency).',
        300,
      );
      const wantPublish = Boolean(body.sendToNtfy);
      const canPublish = process.env.ALLOW_NTFY_TEST_PUBLISH === 'true';

      let publishedToNtfy = false;
      if (wantPublish) {
        if (!canPublish) {
          sendJson(res, 403, {
            error:
              'External ntfy test publishing is disabled. Set ALLOW_NTFY_TEST_PUBLISH=true on the server to enable low-priority [TEST] publishing.',
          });
          return;
        }
        await publishTestNotification({
          server: store.state.ntfyConfig.server,
          topic: store.state.ntfyConfig.topic,
          accessToken: NTFY_ACCESS_TOKEN,
          message,
        });
        publishedToNtfy = true;
      }

      const testAlert = {
        id: `test-${crypto.randomUUID()}`,
        timestamp: new Date().toISOString(),
        title: '[TEST] Manual Test Notification',
        message: publishedToNtfy
          ? `${message} (Sent as low-priority [TEST] message to ntfy.)`
          : `${message} (Local dashboard loopback only — no external alert sent.)`,
        priority: 2,
        tags: ['test', publishedToNtfy ? 'ntfy' : 'local'],
        topic: store.state.ntfyConfig.topic || 'local-only',
        type: 'test',
        status: 'test',
        peakAcceleration: null,
        source: publishedToNtfy ? 'ntfy-test' : 'local-test',
        simulated: false,
      };

      const recorded = store.recordAlert(testAlert);
      if (recorded) broadcast('alert', recorded);
      sendJson(res, 201, { ok: true, publishedToNtfy, alert: testAlert });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/device/config') {
      if (!process.env.REMOTE_DEVICE_API_URL) {
        sendJson(res, 501, {
          error:
            'Remote device configuration is not supported by the current ESP32 firmware. Configure thresholds and cancellation windows in firmware source code.',
        });
        return;
      }
      sendJson(res, 501, {
        error:
          'REMOTE_DEVICE_API_URL is set, but project firmware command signing has not been customized yet.',
      });
      return;
    }

    sendJson(res, 404, { error: 'Not found.' });
  } catch (err) {
    console.error('[server] Error:', err.message);
    sendJson(res, 400, { error: err.message || 'Bad request.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`FallGuard backend listening on http://${HOST}:${PORT}`);
  console.log(`  Data directory: ${DATA_DIR}`);
  console.log(`  ntfy subscribe: ${store.state.ntfyConfig.subscribeEnabled && store.state.ntfyConfig.topic ? 'enabled' : 'disabled (configure via .env or Alert Center)'}`);
  console.log(`  Telemetry API auth: ${DEVICE_API_KEY ? 'configured' : 'disabled (set DEVICE_API_KEY)'}`);
  console.log(`  ALLOW_NTFY_TEST_PUBLISH: ${process.env.ALLOW_NTFY_TEST_PUBLISH === 'true'}`);
});

function shutdown() {
  ntfySubscriber.stop();
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
