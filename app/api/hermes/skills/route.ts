import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const dynamic = 'force-dynamic';

const PROFILES_DIR = path.join(os.homedir(), '.hermes', 'profiles');

type SubSkill = { slug: string; name: string; description: string };
type SkillGroup = {
  slug: string;
  name: string;
  description: string;
  category: string;
  profiles: string[];
  subSkills: SubSkill[];
};

function parseFrontmatter(md: string): { name?: string; description?: string; category?: string } {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const fm = m[1];
  const out: { name?: string; description?: string; category?: string } = {};
  for (const line of fm.split('\n')) {
    const kv = line.match(/^(\w[\w-]*):\s*(.*)/);
    if (kv) {
      const [, key, val] = kv;
      const v = val.trim().replace(/^["']|["']$/g, '');
      if (key === 'name') out.name = v;
      if (key === 'description') out.description = v;
      if (key === 'category') out.category = v;
    }
    const nested = line.match(/^\s+category:\s*(.*)/);
    if (nested) out.category = nested[1].trim();
  }
  return out;
}

export function GET() {
  let profileNames: string[];
  try {
    profileNames = fs.readdirSync(PROFILES_DIR).filter((d) => {
      try {
        return fs.statSync(path.join(PROFILES_DIR, d)).isDirectory();
      } catch {
        return false;
      }
    });
  } catch {
    return NextResponse.json({ skills: [], profiles: [] });
  }

  const skillMap = new Map<string, SkillGroup>();

  for (const profile of profileNames) {
    const skillsDir = path.join(PROFILES_DIR, profile, 'skills');
    try {
      if (!fs.statSync(skillsDir).isDirectory()) continue;
    } catch {
      continue;
    }

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(skillsDir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const skillPath = path.join(skillsDir, entry.name);
      const skillMd = path.join(skillPath, 'SKILL.md');
      const descMd = path.join(skillPath, 'DESCRIPTION.md');

      let name = entry.name;
      let description = '';
      let category = '';
      const subSkills: SubSkill[] = [];

      if (fs.existsSync(skillMd)) {
        const fm = parseFrontmatter(fs.readFileSync(skillMd, 'utf8'));
        name = fm.name || entry.name;
        description = fm.description || '';
        category = fm.category || '';
      } else if (fs.existsSync(descMd)) {
        const content = fs.readFileSync(descMd, 'utf8');
        const fm = parseFrontmatter(content);
        description = fm.description || content.split('\n')[0] || '';
        category = fm.category || '';
      }

      // Collect sub-skills (subdirectories with SKILL.md)
      try {
        const subs = fs.readdirSync(skillPath, { withFileTypes: true });
        for (const sub of subs) {
          if (!sub.isDirectory()) continue;
          const subMd = path.join(skillPath, sub.name, 'SKILL.md');
          if (fs.existsSync(subMd)) {
            const fm = parseFrontmatter(fs.readFileSync(subMd, 'utf8'));
            subSkills.push({
              slug: sub.name,
              name: fm.name || sub.name,
              description: fm.description || '',
            });
          }
        }
      } catch {
        // skip unreadable
      }

      const existing = skillMap.get(entry.name);
      if (existing) {
        existing.profiles.push(profile);
        if (description.length > existing.description.length) existing.description = description;
        if (category && !existing.category) existing.category = category;
        // Merge sub-skills (deduplicate by slug)
        for (const ss of subSkills) {
          if (!existing.subSkills.some((e) => e.slug === ss.slug)) {
            existing.subSkills.push(ss);
          }
        }
      } else {
        skillMap.set(entry.name, {
          slug: entry.name,
          name,
          description,
          category: category || entry.name,
          profiles: [profile],
          subSkills,
        });
      }
    }
  }

  const skills = [...skillMap.values()].sort((a, b) =>
    a.category.localeCompare(b.category) || a.name.localeCompare(b.name)
  );

  return NextResponse.json({ skills, profiles: profileNames.sort() });
}