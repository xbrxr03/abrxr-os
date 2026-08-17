'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Label } from '@/components/terminal';

interface HermesStatus {
  gateway: {
    status?: string;
    connected?: number;
    total?: number;
    [key: string]: unknown;
  };
  agents: {
    id: string;
    status: 'active' | 'idle' | 'offline';
    lastActive: number | null;
    messageCount: number;
    sessionCount: number;
  }[];
  totalSessions: number;
  liveSessions: number;
  cronJobs: unknown[];
}

function StatTile({
  href,
  label,
  value,
  unit,
  foot,
  valueClass = '',
}: {
  href: string;
  label: string;
  value: React.ReactNode;
  unit: string;
  foot: React.ReactNode;
  valueClass?: string;
}) {
  return (
    <Link
      href={href}
      className="hoverable group flex flex-col gap-2 rounded-lg-t border border-os-border bg-os-surface px-[18px] py-4"
    >
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <ArrowUpRight className="h-3.5 w-3.5 text-os-dim opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      <div className={`flex items-baseline gap-[7px] font-mono text-[26px] font-semibold tracking-[-0.02em] ${valueClass}`}>
        {value}
        <small className="whitespace-nowrap text-xs font-normal text-os-dim">{unit}</small>
      </div>
      {foot}
    </Link>
  );
}

function HealthMeter({ value }: { value: number | null }) {
  const w = 72;
  const h = 22;
  const barH = 5;
  const y = (h - barH) / 2;
  const pct = value == null ? 0 : Math.max(0, Math.min(100, value)) / 100;
  const color =
    value == null
      ? 'var(--dim)'
      : value >= 70
        ? 'var(--accent)'
        : value >= 40
          ? 'var(--warn)'
          : 'var(--err)';
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <rect x="0" y={y} width={w} height={barH} fill="var(--border-strong)" />
      <rect x="0" y={y} width={(w * pct).toFixed(1)} height={barH} fill={color} />
    </svg>
  );
}

function ConnectorBars({ connections }: { connections: { id: string; state: string }[] }) {
  const w = 72;
  const h = 22;
  const gap = 2;
  const items = connections.slice(0, 16);
  const bw = Math.max(2, (w - gap * (items.length - 1)) / Math.max(1, items.length));
  const color = (s: string) =>
    s === 'connected' ? 'var(--ok)' : s === 'error' ? 'var(--err)' : 'var(--dim)';
  const barH = (s: string) =>
    s === 'connected' ? h - 4 : s === 'error' ? h - 9 : 6;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {items.map((c, i) => {
        const bh = barH(c.state);
        return (
          <rect
            key={c.id}
            x={(i * (bw + gap)).toFixed(1)}
            y={(h - bh).toFixed(1)}
            width={bw.toFixed(1)}
            height={bh}
            fill={color(c.state)}
            opacity={c.state === 'connected' ? 1 : 0.75}
          />
        );
      })}
    </svg>
  );
}

export default function LivePulseRow() {
  const [data, setData] = useState<HermesStatus | null>(null);

  useEffect(() => {
    let mounted = true;
    const poll = () => {
      fetch('/api/hermes/status')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (mounted && d) setData(d);
        })
        .catch(() => {});
    };
    poll();
    const id = setInterval(poll, 30_000);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  if (!data) {
    // Skeleton placeholders while loading
    return (
      <section className="mb-[18px] grid grid-cols-4 gap-3 max-[1100px]:grid-cols-2">
        {['Systems', 'Agents live', 'Communications', 'G-Brain health'].map((label) => (
          <div
            key={label}
            className="flex flex-col gap-2 rounded-lg-t border border-os-border bg-os-surface px-[18px] py-4 animate-pulse"
          >
            <Label>{label}</Label>
            <div className="h-[34px] bg-os-border-strong rounded" />
          </div>
        ))}
      </section>
    );
  }

  const { gateway, agents } = data;
  const connected = typeof gateway.connected === 'number' ? gateway.connected : 0;
  const total = typeof gateway.total === 'number' ? gateway.total : connected;
  const liveAgents = agents.filter((a) => a.status === 'active' || a.status === 'idle').length;
  const totalMessages = agents.reduce((sum, a) => sum + (a.messageCount ?? 0), 0);
  const healthScore =
    typeof (gateway as Record<string, unknown>).healthScore === 'number'
      ? (gateway as Record<string, unknown>).healthScore as number
      : null;
  const gatewayConnected = gateway.status === 'connected' || gateway.status === 'ok';

  // Build connector bars from gateway data if available
  const connections: { id: string; state: string }[] = Array.isArray(
    (gateway as Record<string, unknown>).connections,
  )
    ? ((gateway as Record<string, unknown>).connections as { id: string; state: string }[])
    : [];

  return (
    <section className="mb-[18px] grid grid-cols-4 gap-3 max-[1100px]:grid-cols-2">
      <StatTile
        href="/integrations"
        label="Systems"
        value={connected}
        unit={`/ ${total} connected`}
        foot={
          connections.length > 0 ? (
            <ConnectorBars connections={connections} />
          ) : (
            <HealthMeter value={total > 0 ? Math.round((connected / total) * 100) : 0} />
          )
        }
      />
      <StatTile
        href="/agents"
        label="Agents live"
        value={liveAgents}
        unit={`/ ${agents.length} roster`}
        foot={<HealthMeter value={agents.length > 0 ? Math.round((liveAgents / agents.length) * 100) : 0} />}
      />
      <StatTile
        href="/comms"
        label="Communications"
        value={totalMessages}
        unit="total messages"
        foot={<HealthMeter value={null} />}
      />
      <StatTile
        href="/brain"
        label="G-Brain health"
        value={healthScore ?? '—'}
        unit={`/ 100${gatewayConnected ? ' · connected' : ' · offline'}`}
        valueClass="text-os-accent"
        foot={<HealthMeter value={healthScore} />}
      />
    </section>
  );
}