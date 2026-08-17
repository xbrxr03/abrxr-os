import { NextResponse } from 'next/server';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

const HOME = process.env.HOME || '/root';
const PROFILES_DIR = process.env.HERMES_PROFILES_DIR || join(HOME, '.hermes/profiles');
const HERMES_DIR = join(HOME, '.hermes');

const AGENT_PROFILES: Record<string, string> = {
  jarvis: 'default',
  ops: 'ops',
  content: 'content',
  dev: 'coding',
  research: 'research',
  scout: 'outreach',
  chase: 'chase',
  ace: 'academic',
};

interface CronJob {
  id: string;
  name: string;
  schedule: { kind: string; expr: string };
}

async function readCronJobs(dir: string): Promise<string[]> {
  try {
    const cronPath = join(dir, 'cron/jobs.json');
    if (!existsSync(cronPath)) return [];
    const raw = await readFile(cronPath, 'utf-8');
    const data = JSON.parse(raw);
    const jobs: CronJob[] = data.jobs || data;
    return jobs.map((j: CronJob) => j.name || j.id);
  } catch {
    return [];
  }
}

async function readSkills(profileDir: string): Promise<string[]> {
  try {
    const skillsDir = join(profileDir, 'skills');
    if (!existsSync(skillsDir)) return [];
    const entries = await readdir(skillsDir, { withFileTypes: true });
    return entries
      .filter((d: { isDirectory: () => boolean }) => d.isDirectory())
      .map((d: { name: string }) => d.name);
  } catch {
    return [];
  }
}

export async function GET() {
  const services: Record<string, { crons: string[]; skills: string[]; connections: string[] }> = {};

  for (const [agentId, profileName] of Object.entries(AGENT_PROFILES)) {
    const profileDir = join(PROFILES_DIR, profileName);

    // Cron jobs: JARVIS's live in ~/.hermes/cron/ (shared), others in their profile
    let crons: string[];
    if (agentId === 'jarvis') {
      // JARVIS crons are in the shared hermes cron directory
      crons = await readCronJobs(HERMES_DIR);
    } else {
      crons = await readCronJobs(profileDir);
    }

    const skills = await readSkills(profileDir);

    services[agentId] = { crons, skills, connections: [] };
  }

  return NextResponse.json(services);
}