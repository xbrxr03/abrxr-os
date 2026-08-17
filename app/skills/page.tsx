'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Label } from '@/components/terminal';

type Skill = {
  name: string;
  description: string;
  profile: string;
  category: string;
  file_path: string;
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

export default function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/hermes/skills');
        if (res.ok) {
          const data = await res.json();
          setSkills(data.skills || []);
        }
      } catch { /* offline */ }
      setLoading(false);
    }
    load();
    const interval = setInterval(load, 60_000);
    return () => clearInterval(interval);
  }, []);

  const categories = [...new Set(skills.map((s) => s.category).filter(Boolean))];
  const profiles = [...new Set(skills.map((s) => s.profile))];
  const filtered = filter === 'all' ? skills : skills.filter((s) => s.profile === filter);

  return (
    <div>
      <PageHeader eyebrow="capabilities" title="Skills" />

      <div className="mb-6 grid grid-cols-3 gap-3">
        <div className="hoverable flex flex-col gap-1.5 rounded-lg-t border border-os-border bg-os-surface px-4 py-3">
          <Label>Total skills</Label>
          <div className="font-mono text-[26px] font-semibold tracking-[-0.02em]">{skills.length}</div>
        </div>
        <div className="hoverable flex flex-col gap-1.5 rounded-lg-t border border-os-border bg-os-surface px-4 py-3">
          <Label>Categories</Label>
          <div className="font-mono text-[26px] font-semibold tracking-[-0.02em]">{categories.length}</div>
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
        <div className="py-12 text-center font-mono text-xs text-os-dim">Loading skills…</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center font-mono text-xs text-os-dim">No skills found</div>
      ) : (
        <div className="space-y-2">
          {filtered.map((skill, i) => (
            <div
              key={`${skill.profile}-${skill.name}-${i}`}
              className="hoverable flex items-start gap-3 rounded-lg-t border border-os-border bg-os-surface px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{skill.name}</span>
                  {skill.category && (
                    <span className="rounded bg-os-surface2 px-1.5 py-0.5 font-mono text-[9px] text-os-dim">
                      {skill.category}
                    </span>
                  )}
                  <span
                    className="rounded px-1.5 py-0.5 font-mono text-[9px] font-medium"
                    style={{ backgroundColor: PROFILE_COLORS[skill.profile] || '#888', color: '#000' }}
                  >
                    {skill.profile}
                  </span>
                </div>
                {skill.description && (
                  <div className="mt-1 line-clamp-2 text-xs text-os-muted">{skill.description}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}