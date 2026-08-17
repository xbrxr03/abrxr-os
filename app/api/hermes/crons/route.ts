import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const PROFILES_DIR = path.join(process.env.HOME || '/root', '.hermes', 'profiles');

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

export async function GET() {
  try {
    const profiles = fs.readdirSync(PROFILES_DIR).filter((d) => {
      try { return fs.statSync(path.join(PROFILES_DIR, d, 'cron')).isDirectory(); } catch { return false; }
    });

    const allJobs: CronJob[] = [];

    for (const profile of profiles) {
      const jobsFile = path.join(PROFILES_DIR, profile, 'cron', 'jobs.json');
      try {
        const raw = fs.readFileSync(jobsFile, 'utf-8');
        const parsed = JSON.parse(raw);
        const jobs = Array.isArray(parsed) ? parsed : parsed.jobs || [];
        for (const job of jobs) {
          allJobs.push({
            id: job.id || `${profile}-${job.name}`,
            name: job.name || 'Untitled',
            schedule: job.schedule || '',
            prompt: (job.prompt || '').slice(0, 200),
            enabled: job.enabled !== false,
            last_run: job.last_run || job.lastRun || null,
            next_run: job.next_run || job.nextRun || null,
            profile,
          });
        }
      } catch { /* no jobs file for this profile */ }
    }

    return NextResponse.json({ jobs: allJobs, total: allJobs.length });
  } catch (err) {
    return NextResponse.json({ error: 'cron_read_failed', detail: String(err) }, { status: 500 });
  }
}