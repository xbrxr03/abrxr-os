import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';

const PROFILES_DIR = path.join(process.env.HOME || '/root', '.hermes', 'profiles');

type Skill = {
  name: string;
  description: string;
  profile: string;
  category: string;
  file_path: string;
};

function parseFrontmatter(content: string): Record<string, string> {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const meta: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return meta;
}

export async function GET() {
  try {
    const profiles = fs.readdirSync(PROFILES_DIR).filter((d) => {
      try { return fs.statSync(path.join(PROFILES_DIR, d)).isDirectory(); } catch { return false; }
    });

    const allSkills: Skill[] = [];
    const seen = new Set<string>();

    for (const profile of profiles) {
      const skillsDir = path.join(PROFILES_DIR, profile, 'skills');
      try {
        if (!fs.statSync(skillsDir).isDirectory()) continue;
      } catch { continue; }

      const walk = (dir: string, category: string) => {
        try {
          const entries = fs.readdirSync(dir, { withFileTypes: true });
          for (const entry of entries) {
            if (entry.name.startsWith('.') || entry.name === 'references') continue;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              walk(full, entry.name);
            } else if (entry.name === 'SKILL.md' || entry.name.endsWith('.md')) {
              try {
                const content = fs.readFileSync(full, 'utf-8');
                const meta = parseFrontmatter(content);
                const name = path.basename(path.dirname(full));
                const key = `${profile}:${name}`;
                if (!seen.has(key)) {
                  seen.add(key);
                  allSkills.push({
                    name: meta.name || name,
                    description: meta.description || content.split('\n').find((l) => l.trim() && !l.startsWith('#') && !l.startsWith('---'))?.trim() || '',
                    profile,
                    category: meta.category || category,
                    file_path: full,
                  });
                }
              } catch { /* skip unreadable */ }
            }
          }
        } catch { /* skip unreadable dirs */ }
      };
      walk(skillsDir, '');
    }

    return NextResponse.json({ skills: allSkills, total: allSkills.length });
  } catch (err) {
    return NextResponse.json({ error: 'skills_read_failed', detail: String(err) }, { status: 500 });
  }
}