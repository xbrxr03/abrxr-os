'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Dot } from '@/components/terminal';

type AgentData = {
  id: string;
  status: string;
  lastActive: number | null;
  messageCount: number;
  toolCallCount: number;
  sessionCount: number;
  model: string | null;
};

function relativeTime(epoch: number | null): string {
  if (!epoch) return 'never';
  const ms = Date.now() - epoch * 1000;
  if (!Number.isFinite(ms) || ms < 0) return 'just now';
  const m = Math.floor(ms / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const AGENT_LABELS: Record<string, string> = {
  jarvis: 'JARVIS',
  ops: 'OPS',
  content: 'CONTENT',
  dev: 'DEV',
  research: 'RESEARCH',
  scout: 'SCOUT',
  chase: 'CHASE',
  ace: 'ACE',
};

const AGENT_TIERS: Record<string, string> = {
  jarvis: 'lead',
};

export default function LiveAgentStatus() {
  const [agents, setAgents] = useState<AgentData[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function fetchStatus() {
      try {
        const res = await fetch('/api/hermes/status');
        if (!res.ok) throw new Error(`status ${res.status}`);
        const data = await res.json();
        if (mounted) {
          setAgents(data.agents ?? []);
          setError(false);
        }
      } catch {
        if (mounted) setError(true);
      }
    }

    fetchStatus();
    const interval = setInterval(fetchStatus, 30_000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  if (error) {
    return (
      <div className="flex flex-col gap-2">
        <div className="rounded-lg-t border border-os-border bg-os-surface px-3.5 py-[11px] font-mono text-[11px] text-os-dim">
          Agent status unavailable
        </div>
      </div>
    );
  }

  if (agents.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        {['jarvis', 'ops', 'content', 'dev', 'research', 'scout', 'chase', 'ace'].map((id) => (
          <div
            key={id}
            className="flex items-center gap-3 rounded-lg-t border border-os-border bg-os-surface px-3.5 py-[11px]"
          >
            <Dot state="off" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap text-[13.5px] font-semibold">{AGENT_LABELS[id] ?? id}</span>
              </div>
              <div className="mt-0.5 truncate font-mono text-[10.5px] text-os-dim">loading...</div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {agents.map((a) => {
        const label = AGENT_LABELS[a.id] ?? a.id;
        const tier = AGENT_TIERS[a.id];
        const isLive = a.status === 'active';
        const detailParts: string[] = [];
        if (a.model) detailParts.push(a.model);
        detailParts.push(`${a.messageCount} msgs`);
        detailParts.push(`${a.toolCallCount} tools`);
        if (a.lastActive) detailParts.push(`last ${relativeTime(a.lastActive)}`);
        else detailParts.push('never run');

        return (
          <Link
            key={a.id}
            href="/agents"
            className="hoverable flex items-center gap-3 rounded-lg-t border border-os-border bg-os-surface px-3.5 py-[11px]"
          >
            <Dot state={a.status} pulse={isLive} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap text-[13.5px] font-semibold">{label}</span>
                {tier === 'lead' && <Badge>lead</Badge>}
              </div>
              <div className="mt-0.5 truncate font-mono text-[10.5px] text-os-dim">{detailParts.join(' · ')}</div>
            </div>
            <span
              className={`shrink-0 rounded-sm-t border px-2.5 py-[3px] font-mono text-[11px] font-semibold ${
                isLive
                  ? 'border-[var(--accent-line)] bg-[var(--accent-soft)] text-os-accent'
                  : a.status === 'idle'
                    ? 'border-os-border text-os-dim'
                    : 'border-os-border text-os-dim'
              }`}
            >
              {isLive ? 'Live' : a.status === 'idle' ? 'Idle' : 'Offline'}
            </span>
          </Link>
        );
      })}
    </div>
  );
}