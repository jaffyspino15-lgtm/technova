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
    downloadTextFile(`vigitag-${mode}-events-${stamp}.csv`, csv);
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
                  className="inline-flex items-center gap-1.5 border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Demo Log</span>
                </button>
              )}
              <button
                type="button"
                disabled={filtered.length === 0}
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          }
        />

        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-[#D5E2F2] bg-white px-5 py-3.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              aria-label="Search event history"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, description, source, or acceleration…"
              className="w-full border border-[#D5E2F2] bg-[#F5F8FC] pl-9 pr-3 py-2 text-xs text-[#14243B] placeholder:text-[#64748B] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filter events by status"
            className="inline-flex border border-[#D5E2F2] bg-[#F5F8FC] divide-x divide-[#D5E2F2]"
          >
            {(['all', 'normal', 'cancelled', 'escalated'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] transition-colors ${
                  statusFilter === status
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#64748B] hover:bg-[#EAF2FF] hover:text-[#14243B]'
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
              <thead className="border-b border-[#D5E2F2] bg-[#F5F8FC] font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Timestamp (Local)</th>
                  <th className="px-5 py-3 font-semibold">Title</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Peak Accel</th>
                  <th className="px-5 py-3 font-semibold">Source</th>
                  <th className="px-5 py-3 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5E2F2]">
                {filtered.map((ev) => (
                  <tr
                    key={ev.id}
                    className="hover:bg-[#F5F8FC] cursor-pointer transition-colors"
                    onClick={() => setSelected(ev)}
                  >
                    <td className="px-5 py-3.5 font-mono text-[#64748B] whitespace-nowrap">
                      {formatLocalDateTime(ev.timestamp)}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#14243B]">
                      {ev.title}
                    </td>
                    <td className="px-5 py-3.5">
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
                    <td className="px-5 py-3.5 font-mono text-[#14243B] whitespace-nowrap tabular-nums">
                      {formatMs2(ev.peakAcceleration)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={ev.simulated ? 'amber' : 'neutral'}>
                        {ev.simulated ? 'SIMULATED' : ev.source.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(ev);
                        }}
                        className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#2563EB] hover:underline"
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

      {/* Sharp architectural event detail modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14243B]/50 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg border border-[#14243B] bg-white shadow-elevated"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-[2px] w-full bg-gradient-to-r from-[#2563EB] to-[#38BDF8]" />
            <div className="flex items-center justify-between border-b border-[#D5E2F2] bg-[#F5F8FC] px-5 py-4">
              <h3 id="event-detail-title" className="text-[14px] font-bold text-[#14243B]">
                {selected.title}
              </h3>
              <button
                type="button"
                aria-label="Close event details"
                onClick={() => setSelected(null)}
                className="p-1 text-[#64748B] hover:bg-[#EAF2FF] hover:text-[#14243B] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5 text-xs">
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
              <p className="leading-relaxed text-[#64748B]">
                {selected.description}
              </p>
              <dl className="grid grid-cols-2 border border-[#D5E2F2] bg-[#F5F8FC]">
                <div className="p-3.5 border-b border-r border-[#D5E2F2]">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#64748B]">Timestamp</dt>
                  <dd className="mt-1 font-mono font-medium text-[#14243B]">
                    {formatLocalDateTime(selected.timestamp)}
                  </dd>
                </div>
                <div className="p-3.5 border-b border-[#D5E2F2]">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#64748B]">Peak Magnitude</dt>
                  <dd className="mt-1 font-mono font-semibold text-[#14243B] tabular-nums">
                    {formatMs2(selected.peakAcceleration)}
                  </dd>
                </div>
                <div className="p-3.5 border-r border-[#D5E2F2]">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#64748B]">Threshold</dt>
                  <dd className="mt-1 font-mono font-medium text-[#14243B]">
                    {selected.threshold} m/s²
                  </dd>
                </div>
                <div className="p-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#64748B]">X / Y / Z</dt>
                  <dd className="mt-1 font-mono font-medium text-[#14243B]">
                    {selected.ax !== null ? `${selected.ax} / ${selected.ay} / ${selected.az}` : 'Not reported'}
                  </dd>
                </div>
              </dl>
              <div className="font-mono text-[10px] text-[#64748B] break-all">ID: {selected.id}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
