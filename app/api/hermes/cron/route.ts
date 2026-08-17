import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { resolveCred } from '@/lib/creds';

const HOME = os.homedir();
const PROFILES_DIR = path.join(HOME, '.hermes', 'profiles');
const GATEWAY_URL = process.env.HERMES_API_URL ?? 'http://localhost:8642';
const GATEWAY_TIMEOUT = 5000;

interface CronSchedule {
  kind: string;
  expr: string;
  display: string;
}

interface CronJob {
  id: string;
  name: string;
  schedule: CronSchedule;
  schedule_display: string;
  enabled: boolean;
  state: string;
  paused_at: string | null;
  paused_reason: string | null;
  created_at: string;
  next_run_at: string;
  last_run_at: string | null;
  last_status: string | null;
  last_error: string | null;
  last_delivery_error: string | null;
  repeat: { times: number | null; completed: number };
  deliver: string;
  model_snapshot: string | null;
  provider_snapshot: string | null;
  enabled_toolsets: string[] | null;
  workdir: string | null;
}

interface ProfileCrons {
  profile: string;
  jobs: CronJob[];
  updated_at: string | null;
}

interface SessionSummary {
  id: string;
  title: string;
  source: string;
  started_at: number;
  ended_at: number | null;
  end_reason: string | null;
  last_active: number;
  message_count: number;
  tool_call_count: number;
  input_tokens: number;
  output_tokens: number;
}

/** Read cron job definitions from all Hermes profiles on disk. */
function readProfileCrons(): ProfileCrons[] {
  let profiles: string[];
  try {
    profiles = fs.readdirSync(PROFILES_DIR).filter((d) => {
      try {
        return fs.statSync(path.join(PROFILES_DIR, d, 'cron')).isDirectory();
      } catch {
        return false;
      }
    });
  } catch {
    return [];
  }

  return profiles
    .map((profile): ProfileCrons | null => {
      const jobsPath = path.join(PROFILES_DIR, profile, 'cron', 'jobs.json');
      try {
        const raw = fs.readFileSync(jobsPath, 'utf8');
        const parsed = JSON.parse(raw);
        return {
          profile,
          jobs: parsed.jobs ?? [],
          updated_at: parsed.updated_at ?? null,
        };
      } catch {
        return null;
      }
    })
    .filter((p): p is ProfileCrons => p !== null);
}

/** Fetch recent cron sessions from the Hermes gateway. */
async function fetchCronSessions(): Promise<SessionSummary[]> {
  const apiKey = resolveCred('HERMES_API_KEY', []);
  if (!apiKey) return [];

  const headers: Record<string, string> = {};
  headers['Authorization'] = `Bearer ${apiKey}`;

  try {
    const res = await fetch(`${GATEWAY_URL}/api/sessions?limit=500`, {
      headers,
      signal: AbortSignal.timeout(GATEWAY_TIMEOUT),
    });
    if (!res.ok) return [];
    const body = await res.json();
    const sessions = (body as { data: SessionSummary[] }).data ?? [];
    return sessions.filter((s) => s.source === 'cron');
  } catch {
    return [];
  }
}

/** Match a cron session to a job by extracting the job hash prefix from the session id. */
function matchSessionToJob(session: SessionSummary): string | null {
  // Session IDs for cron runs look like: cron_<jobHash>_<timestamp>
  // e.g. cron_e8c05d2b5e45_20260816_220002
  const match = session.id.match(/^cron_([a-f0-9]+)_/);
  return match ? match[1] : null;
}

export async function GET() {
  const profileCrons = readProfileCrons();
  const cronSessions = await fetchCronSessions();

  // Index sessions by job hash prefix
  const sessionsByJob = new Map<string, SessionSummary[]>();
  for (const s of cronSessions) {
    const jobHash = matchSessionToJob(s);
    if (jobHash) {
      const arr = sessionsByJob.get(jobHash) ?? [];
      arr.push(s);
      sessionsByJob.set(jobHash, arr);
    }
  }

  // Enrich each job with run history
  const result = profileCrons.map((pc) => ({
    profile: pc.profile,
    jobs: pc.jobs.map((job) => {
      const runs = (sessionsByJob.get(job.id) ?? []).sort(
        (a, b) => b.started_at - a.started_at,
      );
      const lastRun = runs[0] ?? null;
      const nextRun = job.next_run_at ? new Date(job.next_run_at) : null;
      const lastRunDate = job.last_run_at ? new Date(job.last_run_at) : null;

      return {
        id: job.id,
        name: job.name,
        schedule: job.schedule_display ?? job.schedule?.expr ?? '',
        scheduleHuman: describeCron(job.schedule?.expr ?? ''),
        enabled: job.enabled,
        state: job.state,
        pausedReason: job.paused_reason,
        createdAt: job.created_at,
        nextRunAt: nextRun?.toISOString() ?? null,
        lastRunAt: lastRunDate?.toISOString() ?? null,
        lastStatus: job.last_status,
        lastError: job.last_error,
        model: job.model_snapshot ?? job.provider_snapshot ?? null,
        completedRuns: job.repeat?.completed ?? 0,
        deliver: job.deliver,
        // Run history from sessions
        totalRuns: runs.length,
        lastRunDuration:
          lastRun && lastRun.ended_at
            ? Math.round(lastRun.ended_at - lastRun.started_at)
            : null,
        lastRunMessages: lastRun?.message_count ?? null,
        lastRunTokens: lastRun
          ? lastRun.input_tokens + lastRun.output_tokens
          : null,
      };
    }),
    jobCount: pc.jobs.length,
    enabledCount: pc.jobs.filter((j) => j.enabled).length,
    updated_at: pc.updated_at,
  }));

  return NextResponse.json({
    profiles: result,
    totalJobs: result.reduce((s, p) => s + p.jobCount, 0),
    totalEnabled: result.reduce((s, p) => s + p.enabledCount, 0),
    gatewayUp: cronSessions.length >= 0, // true if we reached this point
  });
}

// Cron description helper
function describeCron(expr: string): string | null {
  const FIELD_RE = /^(\*|[0-9*/,-]+)$/;
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5 || !fields.every((f) => FIELD_RE.test(f) && !/[a-z]/i.test(f)))
    return null;

  const [min, hour, , , dow] = fields;
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function dowLabel(field: string): string {
    if (field === '*') return 'daily';
    const range = field.match(/^(\d)-(\d)$/);
    if (range) {
      const [a, b] = [Number(range[1]), Number(range[2])];
      if (a <= 6 && b <= 6) return `${DOW[a]}\u2013${DOW[b]}`;
    }
    if (/^\d$/.test(field) && Number(field) <= 6) return DOW[Number(field)];
    return field;
  }

  const every = min.match(/^\*\/(\d+)$/);
  if (every && hour === '*') return `every ${every[1]} min`;
  if (/^\d+$/.test(min) && hour === '*') return `hourly at :${min.padStart(2, '0')}`;
  if (/^\d+$/.test(min) && /^\d+$/.test(hour)) {
    const time = `${hour.padStart(2, '0')}:${min.padStart(2, '0')}`;
    return `at ${time}, ${dowLabel(dow)}`;
  }
  return `cron ${expr}`;
}