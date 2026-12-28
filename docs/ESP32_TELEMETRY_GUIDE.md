# FallGuard ESP32 Telemetry Integration Guide

This guide documents how to extend the existing **ESP32 + MPU6050** wearable ID card firmware so it can report live telemetry, online heartbeats, 10-second countdown states, and hardware indicators to the optional FallGuard Node.js backend.

> **Current Firmware Note:** The existing ESP32 firmware only publishes urgent fall notifications to `ntfy` (`https://ntfy.sh/idclip-fall-alert-98421` as a reference). Live acceleration graphs, device online status, countdown progress, and SOS/LED/buzzer states require adding the telemetry HTTP calls described below.

---

## 1. Hardware Pin Mapping (Unchanged)

| Signal | ESP32 Pin | Notes |
| --- | --- | --- |
| SDA (I2C Data) | `GPIO 21` | MPU6050 data line |
| SCL (I2C Clock) | `GPIO 22` | MPU6050 clock line |
| SOS Button | `GPIO 25` | Physical cancellation input |
| Status LED | `GPIO 26` | Blinks every 250 ms during pending window |
| Buzzer | `GPIO 27` | Pulses every 250 ms during pending window |

**Sensor configuration:** Accelerometer `±8g`, Gyroscope `±500 °/s`, DLPF `21 Hz`, Default threshold `22 m/s²`, SOS cancel window `10 s`.

---

## 2. Security Recommendations

1. **Use a private ntfy topic** instead of the public reference topic before deployment. Optionally self-host ntfy and set `NTFY_ACCESS_TOKEN` in the backend `.env`.
2. **Never commit secrets or Wi-Fi passwords** to git or send Wi-Fi passwords to the browser dashboard.
3. **Authenticate telemetry requests:** Generate a random `DEVICE_API_KEY` on the server:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Send it from the ESP32 in the `X-API-Key` header (or `Authorization: Bearer <key>`).
4. **Use HTTPS (TLS)** when deploying the backend outside a trusted local LAN.

---

## 3. Optional Telemetry Endpoint

- **URL:** `POST https://<your-backend-host>/api/telemetry`
- **Headers:**
  - `Content-Type: application/json`
  - `X-API-Key: <DEVICE_API_KEY>`
- **Response:** `202 Accepted`

### Supported JSON Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `deviceId` | `string` | No | Device identifier (default `esp32-id-card`) |
| `deviceName` | `string` | No | Friendly display name |
| `timestamp` | `string` | No | ISO-8601 UTC timestamp (server assigns if omitted) |
| `ax`, `ay`, `az` | `number` | No* | Acceleration in m/s² (*send all three together) |
| `magnitude` | `number` | No | `sqrt(ax² + ay² + az²)` in m/s² (computed if omitted) |
| `threshold` | `number` | No | Active firmware fall threshold (`22`) |
| `eventType` | `string` | No | `telemetry`, `heartbeat`, `potential_fall`, `sos_cancelled`, `fall_escalated` |
| `state` | `string` | No | `normal`, `potential_fall`, `alert`, `cancelled`, `unknown` |
| `countdownRemaining` | `number` | No | Seconds left in the 10s SOS window (`0`–`10`) |
| `sosPressed` | `boolean` | No | Physical SOS button state (GPIO 25) |
| `ledActive` | `boolean` | No | Status LED state (GPIO 26) |
| `buzzerActive` | `boolean` | No | Buzzer state (GPIO 27) |
| `batteryPercent` | `number` | No | Optional battery percentage (`0`–`100`) |
| `rssi` | `number` | No | Optional Wi-Fi RSSI in dBm |
| `firmwareVersion` | `string` | No | Firmware version string |

See [example-telemetry-payloads.json](./example-telemetry-payloads.json) for complete payload examples.

---

## 4. Recommended Sending Cadence

- **Normal monitoring:** Every `1–2 s` (or `5–10 s` heartbeat if conserving battery).
- **During 10s countdown:** Every `500–1000 ms` with `eventType: "potential_fall"` on the first frame, then `eventType: "telemetry"` with updated `countdownRemaining`.
- **On physical SOS press:** Immediate POST with `eventType: "sos_cancelled"`, `sosPressed: true`, `state: "cancelled"`.
- **On countdown expiry:** Immediate POST with `eventType: "fall_escalated"`, `state: "alert"`, **plus** continue publishing directly to `ntfy` from the ESP32 as a fail-safe so urgent alerts do not depend solely on the dashboard backend.

---

## 5. Testing Locally with `curl`

```bash
curl -X POST http://127.0.0.1:8787/api/telemetry \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_DEVICE_API_KEY" \
  -d '{
    "deviceId": "esp32-id-card-01",
    "ax": 0.42,
    "ay": -0.18,
    "az": 9.81,
    "eventType": "telemetry",
    "state": "normal",
    "sosPressed": false,
    "ledActive": false,
    "buzzerActive": false,
    "firmwareVersion": "1.1.0-telemetry"
  }'
```

---

## 6. Remote Device Configuration & Cancellation

This dashboard **intentionally does not** expose remote fall-threshold editing or remote alert cancellation for live hardware. If you later add a secure two-way command API (for example over HTTPS or MQTT with mutual TLS / signed commands), you can wire it into `POST /api/device/config` on the backend and set `REMOTE_DEVICE_API_URL` in `.env`.
