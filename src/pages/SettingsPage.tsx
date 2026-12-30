import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Lock,
  Radio,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import { useFallGuard } from '../hooks/useFallGuard';
import { FIRMWARE_SPECS } from '../constants/hardware';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ErrorBanner } from '../components/ui/ErrorBanner';

export function SettingsPage() {
  const {
    preferences,
    updatePreferences,
    ntfyStatus,
    saveNtfySettings,
    capabilities,
  } = useFallGuard();

  const [deviceName, setDeviceName] = useState(preferences.deviceName);
  const [ntfyServer, setNtfyServer] = useState(ntfyStatus.server || preferences.ntfyServer);
  const [ntfyTopic, setNtfyTopic] = useState(ntfyStatus.topic || preferences.ntfyTopic);
  const [subscribeEnabled, setSubscribeEnabled] = useState(ntfyStatus.subscribeEnabled);
  const [offlineTimeout, setOfflineTimeout] = useState(preferences.offlineTimeoutSeconds);
  const [showAxes, setShowAxes] = useState(preferences.showAxesOnChart);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  useEffect(() => {
    setNtfyServer(ntfyStatus.server || preferences.ntfyServer);
    setNtfyTopic(ntfyStatus.topic || preferences.ntfyTopic);
    setSubscribeEnabled(ntfyStatus.subscribeEnabled);
  }, [ntfyStatus.server, ntfyStatus.topic, ntfyStatus.subscribeEnabled, preferences.ntfyServer, preferences.ntfyTopic]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErrorNotice(null);
    setSavedNotice(null);
    try {
      updatePreferences({
        deviceName: deviceName.trim() || 'VIGITAG Smart ID Card',
        offlineTimeoutSeconds: Math.max(10, Math.min(300, Number(offlineTimeout) || 30)),
        showAxesOnChart: showAxes,
      });
      await saveNtfySettings({
        server: ntfyServer.trim(),
        topic: ntfyTopic.trim(),
        subscribeEnabled,
      });
      setSavedNotice('Dashboard preferences and ntfy configuration saved.');
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to save settings.');
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 animate-fade-in">
      {errorNotice && (
        <ErrorBanner tone="error" message={errorNotice} onDismiss={() => setErrorNotice(null)} />
      )}
      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 border border-[#A7F3D0] border-l-[3px] border-l-[#059669] bg-[#ECFDF5] px-4 py-3 text-xs font-medium text-[#065F46]"
        >
          <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Dashboard Preferences"
            subtitle="Local browser & backend display settings (does not modify ESP32 firmware)"
            icon={<SlidersHorizontal className="h-4 w-4" />}
            action={<Badge variant="cyan">Browser / Backend</Badge>}
          />
          <div className="space-y-4 p-5 text-xs">
            <div>
              <label className="block font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                Device Display Name
              </label>
              <input
                type="text"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                className="mt-1.5 w-full border border-[#D5E2F2] bg-white px-3 py-2 text-xs text-[#14243B] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                Offline Connectivity Timeout (seconds)
              </label>
              <input
                type="number"
                min={10}
                max={300}
                value={offlineTimeout}
                onChange={(e) => setOfflineTimeout(Number(e.target.value))}
                className="mt-1.5 w-full border border-[#D5E2F2] bg-white px-3 py-2 font-mono text-xs text-[#14243B] focus:border-[#2563EB] focus:outline-none"
              />
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                Marks a previously online device as Offline after this duration without telemetry.
              </p>
            </div>

            <div className="flex items-center justify-between border border-[#D5E2F2] bg-[#F5F8FC] px-4 py-3">
              <div>
                <div className="font-semibold text-[#14243B]">Show X / Y / Z Axes on Chart</div>
                <div className="text-[11px] text-[#64748B]">
                  Overlay individual axes along with magnitude.
                </div>
              </div>
              <input
                type="checkbox"
                checked={showAxes}
                onChange={(e) => setShowAxes(e.target.checked)}
                className="h-4 w-4 accent-[#2563EB]"
              />
            </div>

            <div className="flex items-center justify-between border border-[#D5E2F2] bg-[#F5F8FC] px-4 py-3">
              <div>
                <div className="font-semibold text-[#14243B]">Interface Theme</div>
                <div className="text-[11px] text-[#64748B]">
                  Standardized high-contrast light editorial palette.
                </div>
              </div>
              <Badge variant="cyan">Light Mode</Badge>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="ntfy Server & Topic"
            subtitle="Configurable private notification endpoint"
            icon={<Radio className="h-4 w-4" />}
            action={<Badge variant="cyan">Server Relay</Badge>}
          />
          <div className="space-y-4 p-5 text-xs">
            <div>
              <label className="block font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                ntfy Server URL
              </label>
              <input
                type="url"
                value={ntfyServer}
                onChange={(e) => setNtfyServer(e.target.value)}
                placeholder="https://ntfy.sh"
                className="mt-1.5 w-full border border-[#D5E2F2] bg-white px-3 py-2 text-xs text-[#14243B] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                Notification Topic
              </label>
              <input
                type="text"
                value={ntfyTopic}
                onChange={(e) => setNtfyTopic(e.target.value)}
                placeholder="private-random-topic-name"
                className="mt-1.5 w-full border border-[#D5E2F2] bg-white px-3 py-2 font-mono text-xs text-[#14243B] focus:border-[#2563EB] focus:outline-none"
              />
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                Existing firmware reference topic: <code className="font-mono text-[#14243B]">{FIRMWARE_SPECS.referenceNtfyTopic}</code>. Replace with a private topic for real deployments.
              </p>
            </div>

            <label className="flex items-center gap-2.5 text-[#14243B] font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={subscribeEnabled}
                onChange={(e) => setSubscribeEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#2563EB]"
              />
              <span>Subscribe to this topic via the Node.js backend SSE relay</span>
            </label>

            <div className="border border-[#BFDBFE] border-l-[3px] border-l-[#2563EB] bg-[#EAF2FF] p-3.5 text-[11px] text-[#14243B] flex items-start gap-2">
              <Shield className="h-4 w-4 shrink-0 mt-0.5 text-[#2563EB]" />
              <span className="leading-relaxed">
                Wi-Fi passwords, device API keys, and ntfy access tokens are never stored in or exposed to the browser. Configure secrets strictly in the server <code className="font-mono">.env</code> file and firmware provisioning.
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Firmware Settings (Read-only) */}
      <Card>
        <CardHeader
          title="On-Device Firmware Settings (Read-Only)"
          subtitle="Distinguished from dashboard preferences — requires remote device API to edit"
          icon={<Cpu className="h-4 w-4" />}
          action={
            <Badge variant={capabilities.remoteDeviceConfigSupported ? 'green' : 'neutral'}>
              <Lock className="h-3 w-3" />
              <span>
                {capabilities.remoteDeviceConfigSupported
                  ? 'Remote API Detected'
                  : 'Remote Config Unavailable'}
              </span>
            </Badge>
          }
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#D5E2F2] bg-white text-xs">
          <div className="p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#64748B]">
              Fall Detection Threshold
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#14243B] tabular-nums">
              {FIRMWARE_SPECS.defaultFallThresholdMs2} m/s²
            </div>
            <p className="mt-1 text-[11px] text-[#64748B]">Compiled in ESP32 firmware.</p>
          </div>
          <div className="p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#64748B]">
              SOS Cancellation Window
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#14243B] tabular-nums">
              {FIRMWARE_SPECS.cancellationWindowSeconds} seconds
            </div>
            <p className="mt-1 text-[11px] text-[#64748B]">Physical button on GPIO 25.</p>
          </div>
          <div className="p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#64748B]">
              Wi-Fi Credentials
            </div>
            <div className="mt-2 font-mono text-sm font-semibold text-[#14243B]">
              Hidden / Device-Only
            </div>
            <p className="mt-1 text-[11px] text-[#64748B]">Never transmitted to or shown in browser.</p>
          </div>
        </div>
        <div className="border-t border-[#D5E2F2] bg-[#F5F8FC] px-5 py-3.5 text-[11.5px] text-[#64748B]">
          Remote device configuration is disabled because the current ESP32 firmware does not implement a remote configuration API. To change threshold or countdown duration on the wearable card, update the firmware constants and re-flash the ESP32.
        </div>
      </Card>

      <div className="flex justify-end">
        <button
          type="submit"
          className="bg-[#2563EB] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-white hover:bg-[#1D4ED8] transition-colors"
        >
          Save Dashboard Settings
        </button>
      </div>
    </form>
  );
}
