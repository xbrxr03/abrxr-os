'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Badge, Dot, Label } from '@/components/terminal';

type AgentStatus = {
  id: string;
  status: string;
  lastActive: number | null;
  messageCount: number;
  toolCallCount: number;
  sessionCount: number;
  model: string | null;
};

const AGENT_META: Record<string, { name: string; role: string; dept: string }> = {
  jarvis: { name: 'JARVIS', role: 'Route msgs', dept: 'Orchestrator' },
  ops: { name: 'OPS', role: 'Triage comms', dept: 'Operations' },
  content: { name: 'CONTENT', role: 'Content pipeline', dept: 'Creative' },
  dev: { name: 'DEV', role: 'Ship & monitor', dept: 'Engineering' },
  research: { name: 'RESEARCH', role: 'Knowledge search', dept: 'Intelligence' },
  scout: { name: 'SCOUT', role: 'Pipeline deals', dept: 'Outreach' },
  chase: { name: 'CHASE', role: 'Track income', dept: 'Finance' },
  ace: { name: 'ACE', role: 'Teach & synthesize', dept: 'Academic' },
};

const DEPT_COLORS: Record<string, string> = {
  Orchestrator: '#fbbf24',
  Operations: '#94a3b8',
  Creative: '#f472b6',
  Engineering: '#60a5fa',
  Intelligence: '#a78bfa',
  Outreach: '#34d399',
  Finance: '#f59e0b',
  Academic: '#2dd4bf',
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

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/hermes/status');
        if (res.ok) {
          const data = await res.json();
          setAgents(data.agents || []);
        }
      } catch { /* offline */ }
      setLoading(false);
    }
    load();
    const interval = setInterval(load, 30_000);
    return () => clearInterval(interval);
  }, []);

  const active = agents.filter((a) => a.status === 'active').length;
  const totalMessages = agents.reduce((s, a) => s + a.messageCount, 0);
  const totalTokens = agents.reduce((s, a) => s + (a as any).inputTokens + (a as any).outputTokens, 0);

  return (
    <div>
      <PageHeader eyebrow="runtime" title="Agents" />

      <div className="mb-6 grid grid-cols-4 gap-3 max-[900px]:grid-cols-2">
        {[
          ['Agents', agents.length],
          ['Active', active],
          ['Messages', formatTokens(totalMessages)],
          ['Tokens', formatTokens(totalTokens)],
        ].map(([label, value]) => (
          <div key={label as string} className="hoverable flex flex-col gap-1.5 rounded-lg-t border border-os-border bg-os-surface px-4 py-3">
            <Label>{label as string}</Label>
            <div className="font-mono text-[26px] font-semibold tracking-[-0.02em]">{value}</div>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center font-mono text-xs text-os-dim">Connecting to Hermes gateway…</div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {agents.map((agent) => {
            const meta = AGENT_META[agent.id] || { name: agent.id, role: '', dept: '' };
            const color = DEPT_COLORS[meta.dept] || 'var(--accent)';
            const isActive = agent.status === 'active';
            return (
              <article
                key={agent.id}
                className="hoverable group flex min-h-48 flex-col rounded-lg-t border bg-os-surface p-4"
                style={{ borderColor: isActive ? 'color-mix(in oklab, var(--accent) 35%, var(--border))' : 'var(--border)' }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <Dot state={agent.status} pulse={isActive} />
                      <h3 className="truncate text-[14.5px] font-bold">{meta.name}</h3>
                    </div>
                    <div className="mt-1 truncate font-mono text-[10.5px] text-os-dim">{meta.role}</div>
                  </div>
                  <Badge>{meta.dept}</Badge>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-os-dim">
                  <span>Last active: <span className="text-os-text">{relativeTime(agent.lastActive)}</span></span>
                  <span>Sessions: <span className="text-os-text">{agent.sessionCount}</span></span>
                  {agent.model && <span>Model: <span className="text-os-text">{agent.model}</span></span>}
                </div>

                <div className="mt-3 flex gap-3 font-mono text-[10px]">
                  <div className="flex flex-col">
                    <span className="text-os-dim">msgs</span>
                    <span className="text-sm font-semibold">{formatTokens(agent.messageCount)}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-os-dim">tools</span>
                    <span className="text-sm font-semibold">{agent.toolCallCount}</span>
                  </div>
                </div>

                <div className="mt-auto pt-3">
                  <div className="h-1 rounded-full bg-os-surface2">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, isActive ? 100 : agent.sessionCount > 0 ? 30 : 5)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}