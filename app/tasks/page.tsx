'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Badge, Dot, Label, SectionHead } from '@/components/terminal';
import { describeCron } from '@/lib/cron';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface CronJobEntry {
  id: string;
  name: string;
  schedule: string;
  scheduleHuman: string | null;
  enabled: boolean;
  state: string;
  pausedReason: string | null;
  createdAt: string;
  nextRunAt: string | null;
  lastRunAt: string | null;
  lastStatus: string | null;
  lastError: string | null;
  model: string | null;
  completedRuns: number;
  deliver: string;
  totalRuns: number;
  lastRunDuration: number | null;
  lastRunMessages: number | null;
  lastRunTokens: number | null;
}

interface ProfileCrons {
  profile: string;
  jobs: CronJobEntry[];
  jobCount: number;
  enabledCount: number;
  updated_at: string | null;
}

interface CronData {
  profiles: ProfileCrons[];
  totalJobs: number;
  totalEnabled: number;
  gatewayUp: boolean;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const PROFILE_META: Record<string, { label: string; icon: string }> = {
  outreach: { label: 'SCOUT', icon: '\ud83c\udfaf' },
  research: { label: 'RESEARCH', icon: '\ud83d\udd0d' },
  chase: { label: 'CHASE', icon: '\ud83d\udcb0' },
  ops: { label: 'OPS', icon: '\ud83d\udee0\ufe0f' },
  content: { label: 'CONTENT', icon: '\ud83c\udfa8' },
  coding: { label: 'DEV', icon: '\ud83d\udcbb' },
  default: { label: 'CONDUCTOR', icon: '\u26a1' },
  academic: { label: 'ACE', icon: '\ud83c\udf93' },
  jarvis: { label: 'JARVIS', icon: '\ud83e\udd16' },
};

function profileMeta(id: string) {
  return PROFILE_META[id] ?? { label: id.toUpperCase(), icon: '\u2726' };
}

function relTime(iso: string | null): string {
  if (!iso) return '\u2014';
  const d = new Date(iso);
  const now = Date.now();
  const diff = d.getTime() - now;
  const absDiff = Math.abs(diff);
  const suffix = diff > 0 ? 'from now' : 'ago';

  if (absDiff < 60_000) return `${Math.round(absDiff / 1000)}s ${suffix}`;
  if (absDiff < 3600_000) return `${Math.round(absDiff / 60_000)}m ${suffix}`;
  if (absDiff < 86_400_000) return `${Math.round(absDiff / 3600_000)}h ${suffix}`;
  return `${Math.round(absDiff / 86_400_000)}d ${suffix}`;
}

function fmtDuration(seconds: number | null): string {
  if (seconds == null) return '\u2014';
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

function fmtTokens(n: number | null): string {
  if (n == null) return '\u2014';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

/* ------------------------------------------------------------------ */
/* Subcomponents                                                       */
/* ------------------------------------------------------------------ */

function StatBox({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="hoverable flex flex-col gap-1.5 rounded-lg-t border border-os-border bg-os-surface px-4 py-3">
      <Label>{label}</Label>
      <div className="font-mono text-[26px] font-semibold tracking-[-0.02em]">{value}</div>
      {sub && <div className="font-mono text-[10px] text-os-dim">{sub}</div>}
    </div>
  );
}

function JobRow({ job }: { job: CronJobEntry }) {
  const statusColor = job.enabled
    ? job.lastStatus === 'ok'
      ? 'ok'
      : job.lastStatus === 'error'
        ? 'err'
        : 'warn'
    : 'off';

  const scheduleLabel = describeCron(job.schedule) ?? job.scheduleHuman ?? job.schedule;

  return (
    <div
      className={`hoverable group grid grid-cols-[1fr_auto_auto_auto_auto_auto] items-center gap-x-4 gap-y-1 rounded-lg-t border px-4 py-3 transition-colors ${
        job.enabled ? 'border-os-border bg-os-surface' : 'border-os-border bg-os-surface2 opacity-70'
      }`}
    >
      {/* Name + schedule */}
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <Dot state={job.enabled ? (job.state === 'scheduled' ? 'ok' : 'warn') : 'off'} pulse={job.state === 'scheduled' && job.enabled} />
          <span className={`truncate text-[13px] font-bold ${job.enabled ? 'text-os-text' : 'text-os-muted line-through'}`}>
            {job.name}
          </span>
          {!job.enabled && job.pausedReason && (
            <span className="shrink-0 font-mono text-[9px] text-os-dim">
              paused: {job.pausedReason}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-2 font-mono text-[10.5px] text-os-dim">
          <code>{scheduleLabel}</code>
          {job.model && <span className="text-os-dim">{job.model}</span>}
        </div>
      </div>

      {/* Last run */}
      <div className="whitespace-nowrap text-right">
        <div className="font-mono text-[11px] text-os-muted">
          {relTime(job.lastRunAt)}
        </div>
        {job.lastRunDuration != null && (
          <div className="font-mono text-[9.5px] text-os-dim">
            {fmtDuration(job.lastRunDuration)}
          </div>
        )}
      </div>

      {/* Next run */}
      <div className="whitespace-nowrap text-right font-mono text-[11px] text-os-muted">
        {job.nextRunAt ? relTime(job.nextRunAt) : '\u2014'}
      </div>

      {/* Runs completed */}
      <div className="whitespace-nowrap text-right font-mono text-[11px] text-os-dim">
        {job.completedRuns} runs
      </div>

      {/* Status badge */}
      <div className="flex items-center gap-1.5">
        <Badge tone={statusColor === 'ok' ? 'ok' : statusColor === 'err' ? 'err' : statusColor === 'warn' ? 'warn' : 'default'}>
          {job.enabled ? (job.lastStatus ?? 'pending') : 'paused'}
        </Badge>
      </div>
    </div>
  );
}

function ProfileSection({ profile }: { profile: ProfileCrons }) {
  const meta = profileMeta(profile.profile);
  const enabledJobs = profile.jobs.filter((j) => j.enabled);
  const pausedJobs = profile.jobs.filter((j) => !j.enabled);

  return (
    <section className="mb-8">
      <SectionHead label={meta.icon + ' ' + meta.label} count={`${profile.enabledCount}/${profile.jobCount} active`} />
      <div className="space-y-2.5">
        {enabledJobs.map((job) => (
          <JobRow key={job.id} job={job} />
        ))}
        {pausedJobs.map((job) => (
          <JobRow key={job.id} job={job} />
        ))}
        {profile.jobs.length === 0 && (
          <div className="rounded-lg-t border border-os-border bg-os-surface px-4 py-6 text-center text-sm text-os-dim">
            No scheduled tasks
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function TasksPage() {
  const [data, setData] = useState<CronData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/hermes/cron')
      .then((r) => r.json())
      .then((d: CronData) => {
        if (!cancelled) {
          setData(d);
          setError(null);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message ?? 'Failed to load cron data');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  // Sort profiles: those with jobs first, then alphabetically
  const sorted = data
    ? [...data.profiles].sort((a, b) => {
        if (a.jobCount > 0 && b.jobCount === 0) return -1;
        if (a.jobCount === 0 && b.jobCount > 0) return 1;
        return a.profile.localeCompare(b.profile);
      })
    : [];

  const totalJobs = data?.totalJobs ?? 0;
  const totalEnabled = data?.totalEnabled ?? 0;
  const totalRuns = data?.profiles.reduce((s, p) => s + p.jobs.reduce((js, j) => js + j.totalRuns, 0), 0) ?? 0;

  return (
    <div>
      <PageHeader eyebrow="scheduled jobs" title="Tasks" />

      {loading && (
        <div className="mt-6 px-5">
          <p className="text-sm text-os-muted">Loading cron data from Hermes...</p>
        </div>
      )}

      {error && (
        <div className="mt-6 px-5">
          <p className="text-sm text-os-err">Error: {error}</p>
        </div>
      )}

      {data && (
        <>
          {/* Summary stats */}
          <div className="mb-6 grid grid-cols-4 gap-3 max-[800px]:grid-cols-2">
            <StatBox label="Total Jobs" value={totalJobs} sub={`${totalEnabled} active`} />
            <StatBox label="Profiles" value={data.profiles.filter((p) => p.jobCount > 0).length} sub={`of ${data.profiles.length} total`} />
            <StatBox label="Recent Runs" value={totalRuns} sub="last 500 sessions" />
            <StatBox label="Gateway" value={data.gatewayUp ? 'Up' : 'Down'} />
          </div>

          {/* Per-profile sections */}
          {sorted.map((profile) => (
            <ProfileSection key={profile.profile} profile={profile} />
          ))}

          {sorted.length === 0 && !loading && (
            <div className="mt-8 text-center text-sm text-os-dim">
              No cron profiles found. Make sure Hermes profiles are configured at <code className="text-os-muted">~/.hermes/profiles/*/cron/jobs.json</code>
            </div>
          )}
        </>
      )}
    </div>
  );
}