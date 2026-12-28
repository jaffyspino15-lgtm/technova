# FallGuard – Smart ID Card Monitoring System

A modern, responsive IoT healthcare dashboard built with **React, TypeScript, Vite, Tailwind CSS, Recharts, and Lucide React** for monitoring an **ESP32 + MPU6050** wearable ID card fall-detection prototype that sends alerts through **ntfy**.

> **Prototype Disclaimer:** FallGuard is a prototype monitoring system and **cannot guarantee fall detection, notification delivery, or emergency response**. It is not a certified medical device.

---

## Features

- **Dashboard**: Connectivity status (`Online` / `Offline` / `Unknown` via last-seen timeout), monitoring state, latest acceleration magnitude (`m/s²`), X/Y/Z readings, real-time Recharts graph with `22 m/s²` threshold line, SOS/LED/buzzer indicators, recent alerts, and last communication time.
- **Fall Detection**: Normal, potential fall, and escalated alert views with a visual **10-second cancellation countdown**, peak event acceleration, cancelled/escalated log, and explicit explanation that only the physical SOS button (`GPIO 25`) cancels a pending alert on current hardware.
- **Alert Center**: Live ntfy notification stream relayed via the optional Node.js backend, date/type filtering, prominent emergency display, subscription configuration, and a safe manual **`[TEST]`** notification feature (local loopback by default; never auto-sends real emergency alerts during development).
- **Device Details**: Complete ESP32 + MPU6050 hardware specs (`GPIO 21/22/25/26/27`, `±8g`, `±500 °/s`, `21 Hz` filter, `22 m/s²` threshold, `10s` cancellation window), reference ntfy endpoint notes, and integration constraints.
- **Event History**: Searchable log with `normal`, `cancelled`, and `escalated` filters, inspection modal, CSV export (with formula-injection escaping), and local/backend persistence strictly separated between **Live** and **Demo** data.
- **Settings**: Device display name, ntfy server/topic, offline timeout, chart axis overlay, dark/light theme toggle, clear separation between dashboard preferences and read-only firmware settings, and zero Wi-Fi passwords exposed in the browser.
- **Explicit Demo Mode**: Simulate normal movement, high acceleration, potential fall, physical SOS cancellation, countdown expiry, emergency alert, and device disconnection without contaminating live records.
- **Accessibility & Emergency UX**: Dark navy healthcare palette with cyan/teal accents, light/dark toggle, keyboard-accessible controls, tooltips, responsive mobile drawer, local timezone timestamps, and automatic suppression of decorative animations during active emergencies.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 3, Recharts, Lucide React
- **Optional Backend:** Zero-dependency Node.js HTTP/SSE server (`server/index.mjs`) for secure ntfy subscription relay, API-key-protected device telemetry ingestion, JSON persistence, and rate limiting
- **Testing:** Vitest

---

## Project Structure

```text
├── .env.example                     # Safe environment template (no secrets)
├── docs/
│   ├── ESP32_TELEMETRY_GUIDE.md     # Optional telemetry firmware integration guide
│   └── example-telemetry-payloads.json
├── server/
│   ├── index.mjs                    # Node.js backend REST + SSE server
│   ├── ntfyClient.mjs               # Server-side ntfy subscriber & manual [TEST] publisher
│   ├── store.mjs                    # Persisted JSON state store (live records only)
│   └── validation.mjs               # Payload validation, timeout & ntfy parser
└── src/
    ├── components/                  # UI primitives, layout shell, chart, countdown ring
    ├── constants/hardware.ts        # Verified ESP32 & MPU6050 specs
    ├── hooks/                       # useFallGuard context & useTheme hook
    ├── pages/                       # Dashboard, Fall Detection, Alerts, Device, History, Settings
    ├── services/                    # Backend API client & Demo Mode simulator
    ├── types/fallguard.ts           # TypeScript domain models
    └── utils/                       # State machine, formatting, storage & Vitest tests
```

---

## Installation & Startup

### 1. Install dependencies

```bash
npm install
```

### 2. Run the frontend (Development)

```bash
npm run dev
```

Open http://localhost:5173 in your browser. In **Live Mode** without the backend running, the dashboard truthfully reports `Unknown` device status and no synthetic readings. Click **Demo** in the top bar to test all simulations immediately.

### 3. Run the optional Node.js backend

Copy `.env.example` to `.env` (or pass environment variables in your shell):

```bash
# Example PowerShell startup with local telemetry auth disabled until configured
$env:PORT = "8787"
$env:NTFY_SUBSCRIBE = "false"
$env:ALLOW_NTFY_TEST_PUBLISH = "false"
npm run server
```

To enable **device telemetry ingestion** (`POST /api/telemetry`), generate and set `DEVICE_API_KEY`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

To subscribe to a **private ntfy topic** through the backend:
- Set `NTFY_SERVER=https://ntfy.sh` (or your self-hosted server)
- Set `NTFY_TOPIC=<your-private-topic>`
- Set `NTFY_SUBSCRIBE=true`
- Optionally set `NTFY_ACCESS_TOKEN=<token>` for protected topics

---

## Running Tests & Production Build

```bash
npm test          # Run Vitest unit tests (event handling & countdown state)
npm run build     # Type-check with tsc and build production bundle in dist/
npm run preview   # Preview the built production app locally
```

---

## Hardware Integration

The existing ESP32 firmware reference alert URL is:

```text
https://ntfy.sh/idclip-fall-alert-98421
```

For real deployment, configure a private topic in both firmware and backend `.env`. See [docs/ESP32_TELEMETRY_GUIDE.md](docs/ESP32_TELEMETRY_GUIDE.md) and [docs/example-telemetry-payloads.json](docs/example-telemetry-payloads.json) to add live telemetry reporting.
