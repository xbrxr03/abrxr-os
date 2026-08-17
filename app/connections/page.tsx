'use client';

import { useEffect, useState, useCallback } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Dot, Label, SectionHead, Badge } from '@/components/terminal';
import type { ConnectorState, ConnectorKind } from '@/lib/connectors/types';

type ConnectorStatus = {
  id: string;
  name: string;
  kind: ConnectorKind;
  state: ConnectorState;
  detail: string;
  meta?: Record<string, string | number>;
};

/* ── Kind label + colour ──────────────────────────────────────────────── */

const KIND_LABEL: Record<ConnectorKind, string> = {
  orchestration: 'Orchestration',
  brain: 'Brain',
  social: 'Social',
  local: 'Local stack',
  email: 'Email',
  calendar: 'Calendar',
  slack: 'Slack',
  payments: 'Payments',
  notion: 'Notion',
  crm: 'CRM',
  ads: 'Ads',
  creative: 'Creative',
  knowledge: 'Knowledge',
};

const KIND_ORDER: ConnectorKind[] = [
  'orchestration',
  'brain',
  'social',
  'local',
  'email',
  'calendar',
  'slack',
  'payments',
  'notion',
  'crm',
  'ads',
  'creative',
  'knowledge',
];

/* ── Card ─────────────────────────────────────────────────────────────── */

function ConnectorCard({ c }: { c: ConnectorStatus }) {
  const isOk = c.state === 'connected';
  const isErr = c.state === 'error';

  return (
    <div className="hoverable flex flex-col gap-2.5 rounded-lg-t border border-os-border bg-os-surface px-[18px] py-4">
      {/* Top row: dot + name + kind badge */}
      <div className="flex items-center gap-2">
        <Dot state={c.state} pulse={isOk} />
        <span className="flex-1 truncate text-[13px] font-semibold">{c.name}</span>
        <Badge tone={isOk ? 'ok' : isErr ? 'err' : 'warn'} ghost>
          {KIND_LABEL[c.kind] ?? c.kind}
        </Badge>
      </div>

      {/* Status line */}
      <div className="font-mono text-[11px] leading-relaxed text-os-dim">
        {c.detail}
      </div>

      {/* State bar — green / red / dim fill */}
      <StatusBar state={c.state} />
    </div>
  );
}

/* ── Tiny progress bar that fills green/red/dim ─────────────────────── */

function StatusBar({ state }: { state: ConnectorState }) {
  const pct = state === 'connected' ? 100 : state === 'error' ? 100 : state === 'available' ? 55 : 15;
  const color =
    state === 'connected'
      ? 'var(--ok)'
      : state === 'error'
        ? 'var(--err)'
        : 'var(--dim)';

  return (
    <div className="h-[3px] w-full rounded-full bg-os-border-strong">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
}

/* ── Summary count ──────────────────────────────────────────────────── */

function SummaryDot({ label, count, tone }: { label: string; count: number; tone: 'ok' | 'err' | 'dim' }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
      <span
        className={`h-[7px] w-[7px] rounded-full ${
          tone === 'ok' ? 'bg-os-ok' : tone === 'err' ? 'bg-os-err' : 'bg-os-dim'
        }`}
      />
      <span className="text-os-muted">{count}</span>
      <span className="text-os-dim">{label}</span>
    </span>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────── */

export default function ConnectionsPage() {
  const [connectors, setConnectors] = useState<ConnectorStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastPoll, setLastPoll] = useState<number | null>(null);

  const poll = useCallback(() => {
    fetch('/api/connections')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.connections) {
          setConnectors(d.connections as ConnectorStatus[]);
          setLastPoll(Date.now());
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 15_000);
    return () => clearInterval(id);
  }, [poll]);

  const connected = connectors.filter((c) => c.state === 'connected').length;
  const errored = connectors.filter((c) => c.state === 'error').length;
  const other = connectors.length - connected - errored;

  /* Group by kind */
  const groups = new Map<ConnectorKind, ConnectorStatus[]>();
  for (const c of connectors) {
    const arr = groups.get(c.kind) ?? [];
    arr.push(c);
    groups.set(c.kind, arr);
  }
  const orderedKinds = KIND_ORDER.filter((k) => groups.has(k));

  return (
    <div>
      <PageHeader eyebrow="health dashboard" title="Connections" />

      {/* Live summary */}
      <div className="-mt-3 mb-5 flex flex-wrap items-center gap-x-4 gap-y-1">
        <SummaryDot label="connected" count={connected} tone="ok" />
        <SummaryDot label="error" count={errored} tone="err" />
        <SummaryDot label="other" count={other} tone="dim" />
        {lastPoll && (
          <span className="ml-auto font-mono text-[10px] text-os-dim">
            last poll {new Date(lastPoll).toLocaleTimeString()}
          </span>
        )}
      </div>

      {/* Loading skeleton */}
      {loading && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col gap-2.5 rounded-lg-t border border-os-border bg-os-surface px-[18px] py-4 animate-pulse"
            >
              <div className="h-4 w-2/3 rounded bg-os-border-strong" />
              <div className="h-3 w-full rounded bg-os-border-strong" />
              <div className="h-[3px] w-full rounded-full bg-os-border-strong" />
            </div>
          ))}
        </section>
      )}

      {/* Grouped connector cards */}
      {!loading &&
        orderedKinds.map((kind) => {
          const items = groups.get(kind) ?? [];
          return (
            <section key={kind} className="mb-6">
              <SectionHead label={KIND_LABEL[kind]} count={items.length} />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {items.map((c) => (
                  <ConnectorCard key={c.id} c={c} />
                ))}
              </div>
            </section>
          );
        })}
    </div>
  );
}