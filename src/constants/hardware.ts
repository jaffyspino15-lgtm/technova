export const FIRMWARE_SPECS = {
  mcu: 'ESP32',
  sensor: 'MPU6050 (6-Axis IMU)',
  pins: [
    { signal: 'SDA (I2C Data)', gpio: 'GPIO 21', role: 'MPU6050 data line' },
    { signal: 'SCL (I2C Clock)', gpio: 'GPIO 22', role: 'MPU6050 clock line' },
    { signal: 'SOS Button', gpio: 'GPIO 25', role: 'Physical cancellation input (active during 10s window)' },
    { signal: 'Status LED', gpio: 'GPIO 26', role: 'Blinks every 250 ms during pending alert window' },
    { signal: 'Buzzer', gpio: 'GPIO 27', role: 'Pulses every 250 ms during pending alert window' },
  ],
  accelerometerRange: '±8g',
  gyroscopeRange: '±500 °/s',
  sensorFilterBandwidth: '21 Hz',
  defaultFallThresholdMs2: 22,
  cancellationWindowSeconds: 10,
  alertBlinkPulseIntervalMs: 250,
  magnitudeFormula: 'sqrt(ax² + ay² + az²)',
  referenceNtfyEndpoint: 'https://ntfy.sh/idclip-fall-alert-98421',
  referenceNtfyServer: 'https://ntfy.sh',
  referenceNtfyTopic: 'idclip-fall-alert-98421',
} as const;

export const HARDWARE_CONSTRAINTS = [
  'Existing ESP32 firmware only publishes fall alerts to ntfy when the 10-second cancellation window expires.',
  'Live X/Y/Z acceleration, device online heartbeats, countdown progress, LED/buzzer state, and SOS button status require adding the optional telemetry firmware.',
  'The dashboard cannot physically cancel a pending fall alert on the ID card unless firmware adds a supported command endpoint.',
  'Replace the public reference topic with a private, unguessable topic (and access token where supported) before real deployment.',
  'Wi-Fi credentials must stay inside secure device provisioning and are never stored or exposed in the browser.',
] as const;

export const PROTOTYPE_DISCLAIMER =
  'Prototype monitoring system: FallGuard is a demonstration and research dashboard for an ESP32/MPU6050 wearable prototype. It is not a medical device and cannot guarantee fall detection, delivery of alerts, or emergency response.';
