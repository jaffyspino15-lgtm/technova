import { useState } from 'react';
import { Download, History, Search, Trash2, X } from 'lucide-react';
import { useFallGuard } from '../hooks/useFallGuard';
import type { FallEvent } from '../types/fallguard';
import { eventsToCsv, filterEvents } from '../utils/eventState';
import { downloadTextFile, formatLocalDateTime, formatMs2 } from '../utils/format';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

export function EventHistoryPage() {
  const { mode, events, clearDemoHistory, liveEventsCount, demoEventsCount } = useFallGuard();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<FallEvent | null>(null);

  const filtered = filterEvents(events, { status: statusFilter, query });

  function handleExportCsv() {
    if (filtered.length === 0) return;
    const csv = eventsToCsv(filtered);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`fallguard-${mode}-events-${stamp}.csv`, csv);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <Card>
        <CardHeader
          title="Event History Log"
          subtitle={`Persisted ${mode === 'demo' ? 'simulated demo' : 'live'} events — Live: ${liveEventsCount} | Demo: ${demoEventsCount} (kept strictly separate)`}
          icon={<History className="h-4 w-4" />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              {mode === 'demo' && events.length > 0 && (
                <button
                  type="button"
                  onClick={clearDemoHistory}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-500/20 dark:text-red-300 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Demo Log</span>
                </button>
              )}
              <button
                type="button"
                disabled={filtered.length === 0}
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          }
        />

        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200/80 dark:border-navy-700/70 px-5 py-3.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Search event history"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, description, source, or acceleration…"
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 dark:border-navy-600 dark:bg-navy-900 dark:text-white"
            />
          </div>

          <div role="group" aria-label="Filter events by status" className="flex flex-wrap gap-1.5">
            {(['all', 'normal', 'cancelled', 'escalated'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  statusFilter === status
                    ? 'bg-cyan-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300 dark:hover:bg-navy-800'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title="No events found"
            description={
              events.length === 0
                ? mode === 'demo'
                  ? 'Simulate events using the Demo Mode toolbar above to populate the demo log.'
                  : 'Real device events and ntfy fall alerts will be recorded here automatically.'
                : 'No events matched your search or status filter.'
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-navy-700 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Timestamp (Local)</th>
                  <th className="px-5 py-3 font-semibold">Title</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Peak Accel</th>
                  <th className="px-5 py-3 font-semibold">Source</th>
                  <th className="px-5 py-3 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                {filtered.map((ev) => (
                  <tr
                    key={ev.id}
                    className="hover:bg-slate-50 dark:hover:bg-navy-800/40 cursor-pointer"
                    onClick={() => setSelected(ev)}
                  >
                    <td className="px-5 py-3 font-mono whitespace-nowrap">
                      {formatLocalDateTime(ev.timestamp)}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      {ev.title}
                    </td>
                    <td className="px-5 py-3">
                      <Badge
                        variant={
                          ev.status === 'escalated'
                            ? 'red'
                            : ev.status === 'cancelled'
                              ? 'green'
                              : ev.status === 'pending'
                                ? 'amber'
                                : 'cyan'
                        }
                      >
                        {ev.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 font-mono whitespace-nowrap">
                      {formatMs2(ev.peakAcceleration)}
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={ev.simulated ? 'amber' : 'neutral'}>
                        {ev.simulated ? 'SIMULATED' : ev.source.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(ev);
                        }}
                        className="font-semibold text-cyan-600 hover:underline dark:text-cyan-400"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Event detail modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-navy-600 dark:bg-navy-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-navy-700 px-5 py-4">
              <h3 id="event-detail-title" className="text-sm font-bold text-slate-900 dark:text-white">
                {selected.title}
              </h3>
              <button
                type="button"
                aria-label="Close event details"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3.5 p-5 text-xs">
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant={
                    selected.status === 'escalated'
                      ? 'red'
                      : selected.status === 'cancelled'
                        ? 'green'
                        : 'cyan'
                  }
                >
                  {selected.status}
                </Badge>
                <Badge variant={selected.simulated ? 'amber' : 'neutral'}>
                  {selected.simulated ? 'SIMULATED DATA' : `LIVE (${selected.source})`}
                </Badge>
              </div>
              <p className="leading-relaxed text-slate-600 dark:text-slate-300">
                {selected.description}
              </p>
              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/60 p-3.5">
                <div>
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">Timestamp</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {formatLocalDateTime(selected.timestamp)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">Peak Magnitude</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {formatMs2(selected.peakAcceleration)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">Threshold</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {selected.threshold} m/s²
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">X / Y / Z</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {selected.ax !== null ? `${selected.ax} / ${selected.ay} / ${selected.az}` : 'Not reported'}
                  </dd>
                </div>
              </dl>
              <div className="font-mono text-[10px] text-slate-400 break-all">ID: {selected.id}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
