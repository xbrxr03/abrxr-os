'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Badge, Label } from '@/components/terminal';

type CronJob = {
  id: string;
  name: string;
  schedule: string;
  prompt: string;
  enabled: boolean;
  last_run: string | null;
  next_run: string | null;
  profile: string;
};

const PROFILE_COLORS: Record<string, string> = {
  default: '#fbbf24',
  ops: '#94a3b8',
  content: '#f472b6',
  coding: '#60a5fa',
  research: '#a78bfa',
  outreach: '#34d399',
  chase: '#f59e0b',
  academic: '#2dd4bf',
};

export default function CronPage() {
  const [jobs, setJobs] = useState<CronJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/hermes/crons');
        if (res.ok) {
          const data = await res.json();
          setJobs(data.jobs || []);
        }
      } catch { /* offline */ }
      setLoading(false);
    }
    load();
    const interval = setInterval(load, 60_000);
    return () => clearInterval(interval);
  }, []);

  const profiles = [...new Set(jobs.map((j) => j.profile))];
  const filtered = filter === 'all' ? jobs : jobs.filter((j) => j.profile === filter);

  return (
    <div>
      <PageHeader eyebrow="scheduled jobs" title="Cron" />

      <div className="mb-6 grid grid-cols-3 gap-3">
        <div className="hoverable flex flex-col gap-1.5 rounded-lg-t border border-os-border bg-os-surface px-4 py-3">
          <Label>Total jobs</Label>
          <div className="font-mono text-[26px] font-semibold tracking-[-0.02em]">{jobs.length}</div>
        </div>
        <div className="hoverable flex flex-col gap-1.5 rounded-lg-t border border-os-border bg-os-surface px-4 py-3">
          <Label>Active</Label>
          <div className="font-mono text-[26px] font-semibold tracking-[-0.02em] text-emerald-400">
            {jobs.filter((j) => j.enabled).length}
          </div>
        </div>
        <div className="hoverable flex flex-col gap-1.5 rounded-lg-t border border-os-border bg-os-surface px-4 py-3">
          <Label>Profiles</Label>
          <div className="font-mono text-[26px] font-semibold tracking-[-0.02em]">{profiles.length}</div>
        </div>
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto">
        <button
          onClick={() => setFilter('all')}
          className={`rounded-md px-3 py-1 font-mono text-xs ${filter === 'all' ? 'bg-os-surface2 text-os-text' : 'text-os-dim hover:text-os-text'}`}
        >
          All
        </button>
        {profiles.map((p) => (
          <button
            key={p}
            onClick={() => setFilter(p)}
            className={`rounded-md px-3 py-1 font-mono text-xs ${filter === p ? 'text-os-text' : 'text-os-dim hover:text-os-text'}`}
            style={filter === p ? { backgroundColor: PROFILE_COLORS[p] || 'var(--accent)', color: '#000' } : {}}
          >
            {p}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center font-mono text-xs text-os-dim">Loading cron jobs…</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center font-mono text-xs text-os-dim">No cron jobs found</div>
      ) : (
        <div className="space-y-2">
          {filtered.map((job) => (
            <div
              key={job.id}
              className="hoverable flex items-start gap-3 rounded-lg-t border border-os-border bg-os-surface px-4 py-3"
            >
              <div
                className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: job.enabled ? '#34d399' : '#6b7280' }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{job.name}</span>
                  <span
                    className="rounded px-1.5 py-0.5 font-mono text-[9px] font-medium"
                    style={{ backgroundColor: PROFILE_COLORS[job.profile] || '#888', color: '#000' }}
                  >
                    {job.profile}
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-os-dim">{job.schedule}</div>
                {job.prompt && (
                  <div className="mt-1 line-clamp-2 text-xs text-os-muted">{job.prompt}</div>
                )}
              </div>
              <div className="shrink-0 text-right font-mono text-[10px] text-os-dim">
                {job.last_run && <div>Last: {new Date(job.last_run).toLocaleDateString()}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}