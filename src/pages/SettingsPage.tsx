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

export function SettingsPage({
  theme,
  onToggleTheme,
}: {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}) {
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
        deviceName: deviceName.trim() || 'FallGuard Smart ID Card',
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
          className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Dashboard Preferences */}
        <Card>
          <CardHeader
            title="Dashboard Preferences"
            subtitle="Local browser & backend display settings (does not modify ESP32 firmware)"
            icon={<SlidersHorizontal className="h-4 w-4" />}
            action={<Badge variant="cyan">Browser / Backend</Badge>}
          />
          <div className="space-y-4 p-5 text-xs">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300">
                Device Display Name
              </label>
              <input
                type="text"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-navy-600 dark:bg-navy-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300">
                Offline Connectivity Timeout (seconds)
              </label>
              <input
                type="number"
                min={10}
                max={300}
                value={offlineTimeout}
                onChange={(e) => setOfflineTimeout(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-navy-600 dark:bg-navy-900 dark:text-white"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Marks a previously online device as Offline after this duration without telemetry.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-navy-700 px-3.5 py-2.5">
              <div>
                <div className="font-medium text-slate-900 dark:text-white">Show X / Y / Z Axes on Chart</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Overlay individual axes along with magnitude.
                </div>
              </div>
              <input
                type="checkbox"
                checked={showAxes}
                onChange={(e) => setShowAxes(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-navy-700 px-3.5 py-2.5">
              <div>
                <div className="font-medium text-slate-900 dark:text-white">Appearance Theme</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Currently using {theme === 'dark' ? 'Dark Navy' : 'Light'} mode.
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-navy-600 dark:text-slate-200 dark:hover:bg-navy-800"
              >
                Toggle to {theme === 'dark' ? 'Light' : 'Dark'}
              </button>
            </div>
          </div>
        </Card>

        {/* ntfy Configuration */}
        <Card>
          <CardHeader
            title="ntfy Server & Topic"
            subtitle="Configurable private notification endpoint"
            icon={<Radio className="h-4 w-4" />}
            action={<Badge variant="cyan">Server Relay</Badge>}
          />
          <div className="space-y-4 p-5 text-xs">
            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300">
                ntfy Server URL
              </label>
              <input
                type="url"
                value={ntfyServer}
                onChange={(e) => setNtfyServer(e.target.value)}
                placeholder="https://ntfy.sh"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-navy-600 dark:bg-navy-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 dark:text-slate-300">
                Notification Topic
              </label>
              <input
                type="text"
                value={ntfyTopic}
                onChange={(e) => setNtfyTopic(e.target.value)}
                placeholder="private-random-topic-name"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-navy-600 dark:bg-navy-900 dark:text-white"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Existing firmware reference topic: <code>{FIRMWARE_SPECS.referenceNtfyTopic}</code>. Replace with a private topic for real deployments.
              </p>
            </div>

            <label className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={subscribeEnabled}
                onChange={(e) => setSubscribeEnabled(e.target.checked)}
                className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
              />
              <span>Subscribe to this topic via the Node.js backend SSE relay</span>
            </label>

            <div className="rounded-xl border border-teal-500/30 bg-teal-500/8 p-3.5 text-[11px] text-teal-900 dark:text-teal-200 flex items-start gap-2">
              <Shield className="h-4 w-4 shrink-0 mt-0.5 text-teal-500" />
              <span>
                Wi-Fi passwords, device API keys, and ntfy access tokens are never stored in or exposed to the browser. Configure secrets strictly in the server <code>.env</code> file and firmware provisioning.
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* Firmware Settings (Read-only unless supported remote API exists) */}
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
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3 text-xs">
          <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/60 p-4">
            <div className="text-slate-500 dark:text-slate-400">Fall Detection Threshold</div>
            <div className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-white">
              {FIRMWARE_SPECS.defaultFallThresholdMs2} m/s²
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Compiled in ESP32 firmware.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/60 p-4">
            <div className="text-slate-500 dark:text-slate-400">SOS Cancellation Window</div>
            <div className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-white">
              {FIRMWARE_SPECS.cancellationWindowSeconds} seconds
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Physical button on GPIO 25.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/60 p-4">
            <div className="text-slate-500 dark:text-slate-400">Wi-Fi Credentials</div>
            <div className="mt-1.5 font-mono text-sm font-semibold text-slate-700 dark:text-slate-300">
              Hidden / Device-Only
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Never transmitted to or shown in the browser.
            </p>
          </div>
        </div>
        <div className="border-t border-slate-200/80 dark:border-navy-700/70 px-5 py-3.5 text-[11px] text-slate-500 dark:text-slate-400">
          Remote device configuration is disabled because the current ESP32 firmware does not implement a remote configuration API. To change threshold or countdown duration on the wearable card, update the firmware constants and re-flash the ESP32.
        </div>
      </Card>

      <div className="flex justify-end">
        <button
          type="submit"
          className="rounded-xl bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-500 shadow-glow transition-colors"
        >
          Save Dashboard Settings
        </button>
      </div>
    </form>
  );
}
