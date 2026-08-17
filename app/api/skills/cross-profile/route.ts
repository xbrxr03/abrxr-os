import { NextResponse } from 'next/server';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const dynamic = 'force-dynamic';

/** Parse simple YAML frontmatter keys (name, description, category). */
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

export type ProfileSkill = {
  slug: string;
  name: string;
  description: string;
  category: string;
  profiles: string[];
  subSkills: { slug: string; name: string; description: string }[];
};

export function GET() {
  const profilesDir = path.join(os.homedir(), '.hermes', 'profiles');
  let profileNames: string[];
  try {
    profileNames = fs.readdirSync(profilesDir).filter((d) => {
      const skillsPath = path.join(profilesDir, d, 'skills');
      return fs.existsSync(skillsPath);
    });
  } catch {
    return NextResponse.json({ skills: [], profiles: [] });
  }

  const skillMap = new Map<string, ProfileSkill>();

  for (const profile of profileNames) {
    const skillsDir = path.join(profilesDir, profile, 'skills');
    let entries: string[];
    try {
      entries = fs.readdirSync(skillsDir);
    } catch {
      continue;
    }

    for (const entry of entries) {
      const skillPath = path.join(skillsDir, entry);
      if (!fs.statSync(skillPath).isDirectory()) continue;

      const skillMd = path.join(skillPath, 'SKILL.md');
      const descMd = path.join(skillPath, 'DESCRIPTION.md');

      let name = entry;
      let description = '';
      let category = '';
      const subSkills: ProfileSkill['subSkills'] = [];

      if (fs.existsSync(skillMd)) {
        const fm = parseFrontmatter(fs.readFileSync(skillMd, 'utf8'));
        name = fm.name || entry;
        description = fm.description || '';
        category = fm.category || '';
      } else if (fs.existsSync(descMd)) {
        const content = fs.readFileSync(descMd, 'utf8');
        const fm = parseFrontmatter(content);
        description = fm.description || content.split('\n')[0] || '';
        category = fm.category || '';
      }

      // Collect sub-skills
      try {
        const subs = fs.readdirSync(skillPath);
        for (const sub of subs) {
          const subPath = path.join(skillPath, sub);
          const subMd = path.join(subPath, 'SKILL.md');
          if (fs.existsSync(subMd)) {
            const fm = parseFrontmatter(fs.readFileSync(subMd, 'utf8'));
            subSkills.push({
              slug: sub,
              name: fm.name || sub,
              description: fm.description || '',
            });
          }
        }
      } catch {
        // skip
      }

      const existing = skillMap.get(entry);
      if (existing) {
        existing.profiles.push(profile);
        if (description.length > existing.description.length) existing.description = description;
        if (category && !existing.category) existing.category = category;
        // Merge sub-skills
        for (const ss of subSkills) {
          if (!existing.subSkills.some((e) => e.slug === ss.slug)) {
            existing.subSkills.push(ss);
          }
        }
      } else {
        skillMap.set(entry, {
          slug: entry,
          name,
          description,
          category: category || entry,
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