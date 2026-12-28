import { useEffect, useState } from 'react';
import {
  Bell,
  Filter,
  Send,
  ShieldAlert,
  Radio,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useFallGuard } from '../hooks/useFallGuard';
import { filterAlerts } from '../utils/eventState';
import { formatLocalDateTime, formatMs2, getUserTimeZone } from '../utils/format';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorBanner } from '../components/ui/ErrorBanner';

export function AlertCenterPage() {
  const {
    mode,
    alerts,
    ntfyStatus,
    preferences,
    saveNtfySettings,
    sendTestAlert,
    backendStatus,
  } = useFallGuard();

  const [typeFilter, setTypeFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [serverInput, setServerInput] = useState(ntfyStatus.server || preferences.ntfyServer);
  const [topicInput, setTopicInput] = useState(ntfyStatus.topic || preferences.ntfyTopic);
  const [subscribeInput, setSubscribeInput] = useState(ntfyStatus.subscribeEnabled);
  const [testMessage, setTestMessage] = useState(
    'Manual connectivity check from FallGuard dashboard.',
  );
  const [sendExternally, setSendExternally] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    setServerInput(ntfyStatus.server || preferences.ntfyServer);
    setTopicInput(ntfyStatus.topic || preferences.ntfyTopic);
    setSubscribeInput(ntfyStatus.subscribeEnabled);
  }, [ntfyStatus.server, ntfyStatus.topic, ntfyStatus.subscribeEnabled, preferences.ntfyServer, preferences.ntfyTopic]);

  const filtered = filterAlerts(alerts, { type: typeFilter, date: dateFilter });
  const emergencyAlerts = filtered.filter((a) => a.type === 'emergency');

  async function handleSaveSubscription(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setSaving(true);
    try {
      await saveNtfySettings({
        server: serverInput.trim(),
        topic: topicInput.trim(),
        subscribeEnabled: subscribeInput,
      });
      setFormSuccess('Subscription settings saved.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save subscription settings.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSendTest() {
    setFormError(null);
    setFormSuccess(null);
    setSendingTest(true);
    try {
      const res = await sendTestAlert({
        message: testMessage.trim(),
        sendToNtfy: sendExternally,
      });
      setFormSuccess(
        res.publishedToNtfy
          ? 'Low-priority [TEST] notification published to your configured ntfy topic.'
          : 'Local loopback [TEST] notification created. No external emergency alert was sent.',
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to send test alert.');
    } finally {
      setSendingTest(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {formError && (
        <ErrorBanner tone="error" message={formError} onDismiss={() => setFormError(null)} />
      )}
      {formSuccess && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          <span>{formSuccess}</span>
        </div>
      )}

      {/* Prominent emergency banner */}
      {emergencyAlerts.length > 0 && (
        <Card emergency className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-red-700 dark:text-red-300">
                  {emergencyAlerts.length} Emergency Alert{emergencyAlerts.length > 1 ? 's' : ''}
                  {emergencyAlerts[0].simulated ? ' (Simulated)' : ''}
                </h2>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-200">
                  Latest: <strong>{emergencyAlerts[0].title}</strong> — {emergencyAlerts[0].message}
                </p>
                <div className="mt-1 text-[11px] font-mono text-red-600/90 dark:text-red-300/80">
                  {formatLocalDateTime(emergencyAlerts[0].timestamp)} ({getUserTimeZone()})
                </div>
              </div>
            </div>
            <Badge variant="red">Priority {emergencyAlerts[0].priority}</Badge>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Alert Feed */}
        <Card className="xl:col-span-2">
          <CardHeader
            title="Notification Feed"
            subtitle={`Displaying ${filtered.length} of ${alerts.length} alerts (${mode === 'demo' ? 'Simulated' : 'Live & Test'})`}
            icon={<Bell className="h-4 w-4" />}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-navy-700 dark:bg-navy-900">
                  <Filter className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    aria-label="Filter alerts by type"
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="all" className="dark:bg-navy-900">All types</option>
                    <option value="emergency" className="dark:bg-navy-900">Emergency</option>
                    <option value="cancelled" className="dark:bg-navy-900">Cancelled</option>
                    <option value="test" className="dark:bg-navy-900">Test</option>
                    <option value="info" className="dark:bg-navy-900">Info</option>
                  </select>
                </div>
                <input
                  type="date"
                  aria-label="Filter alerts by date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200"
                />
                {(typeFilter !== 'all' || dateFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter('all');
                      setDateFilter('');
                    }}
                    className="text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-400"
                  >
                    Clear
                  </button>
                )}
              </div>
            }
          />

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="No matching notifications"
              description={
                alerts.length === 0
                  ? 'No ntfy notifications have been received yet. Configure a private topic on the right or send a local [TEST] alert.'
                  : 'Try clearing the date or alert type filters.'
              }
            />
          ) : (
            <ul className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
              {filtered.map((alert) => (
                <li
                  key={alert.id}
                  className={`px-5 py-4 ${
                    alert.type === 'emergency' ? 'bg-red-500/5 dark:bg-red-950/20' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {alert.title}
                        </span>
                        <Badge
                          variant={
                            alert.type === 'emergency'
                              ? 'red'
                              : alert.type === 'cancelled'
                                ? 'green'
                                : alert.type === 'test'
                                  ? 'cyan'
                                  : 'neutral'
                          }
                        >
                          {alert.type}
                        </Badge>
                        {alert.simulated && <Badge variant="amber">SIMULATED</Badge>}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {alert.message}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{formatLocalDateTime(alert.timestamp)}</span>
                        <span>Priority: {alert.priority}/5</span>
                        <span>Status: {alert.status}</span>
                        <span>Topic: {alert.topic || '—'}</span>
                        {alert.peakAcceleration !== null && (
                          <span className="font-mono">Peak: {formatMs2(alert.peakAcceleration)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Subscription & Test Notification Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="ntfy Subscription"
              subtitle="Server-side relay recommended for security"
              icon={<Radio className="h-4 w-4" />}
              action={
                <Badge
                  variant={
                    ntfyStatus.connectionStatus === 'connected'
                      ? 'green'
                      : ntfyStatus.connectionStatus === 'error'
                        ? 'red'
                        : 'neutral'
                  }
                >
                  {ntfyStatus.connectionStatus}
                </Badge>
              }
            />
            <form onSubmit={handleSaveSubscription} className="space-y-3.5 p-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  ntfy Server URL
                </label>
                <input
                  type="url"
                  required
                  value={serverInput}
                  onChange={(e) => setServerInput(e.target.value)}
                  placeholder="https://ntfy.sh"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-navy-600 dark:bg-navy-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Private Notification Topic
                </label>
                <input
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="e.g. my-private-fallguard-topic-x9k2"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-navy-600 dark:bg-navy-900 dark:text-white"
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Avoid reusing public demo topics in production. Existing firmware reference is documented in Device Details.
                </p>
              </div>
              <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={subscribeInput}
                  onChange={(e) => setSubscribeInput(e.target.checked)}
                  className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                />
                <span>Enable backend ntfy subscription</span>
              </label>

              {ntfyStatus.lastError && (
                <div className="text-[11px] text-red-600 dark:text-red-300">
                  Last error: {ntfyStatus.lastError}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50 transition-colors"
              >
                {saving ? 'Saving…' : 'Save Subscription Settings'}
              </button>

              {backendStatus !== 'connected' && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 flex items-start gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <span>Backend offline — settings are saved locally until you run `npm run server`.</span>
                </p>
              )}
            </form>
          </Card>

          <Card>
            <CardHeader
              title="[TEST] Notification"
              subtitle="Manual only — never auto-sends real alerts"
              icon={<Send className="h-4 w-4" />}
            />
            <div className="space-y-3.5 p-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Test Message
                </label>
                <textarea
                  rows={2}
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-navy-600 dark:bg-navy-900 dark:text-white"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendExternally}
                  disabled={!ntfyStatus.allowTestPublish}
                  onChange={(e) => setSendExternally(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 disabled:opacity-50"
                />
                <span>
                  Also publish as low-priority <code>[TEST]</code> to ntfy topic{' '}
                  {!ntfyStatus.allowTestPublish && (
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      (Locked on server. Set <code>ALLOW_NTFY_TEST_PUBLISH=true</code> to enable.)
                    </span>
                  )}
                </span>
              </label>

              <button
                type="button"
                disabled={sendingTest}
                onClick={() => void handleSendTest()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-700 hover:bg-cyan-500/20 dark:text-cyan-300 disabled:opacity-50 transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sendingTest ? 'Sending…' : 'Send [TEST] Notification'}</span>
              </button>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                By default this creates a safe local loopback test entry prefixed with <code>[TEST]</code>. Real emergency notifications are never sent automatically during development.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
