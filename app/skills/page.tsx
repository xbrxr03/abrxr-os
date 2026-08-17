'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { SectionHead } from '@/components/terminal';
import {
  Sparkles,
  Code2,
  Cog,
  Search,
  FileSignature,
  Target,
  Plug as PlugIcon,
  Hammer,
  Mail,
  BookOpen,
  PenTool,
  Home,
  Share2,
  Bot,
  Briefcase,
  MonitorSmartphone,
  X,
  type LucideIcon,
} from 'lucide-react';

type SubSkill = { slug: string; name: string; description: string };
type SkillGroup = {
  slug: string;
  name: string;
  description: string;
  category: string;
  profiles: string[];
  subSkills: SubSkill[];
};

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'autonomous-ai-agents': Bot,
  github: Code2,
  productivity: FileSignature,
  'software-development': Hammer,
  research: Search,
  email: Mail,
  media: MonitorSmartphone,
  mlops: Cog,
  'note-taking': BookOpen,
  creative: PenTool,
  'smart-home': Home,
  'social-media': Share2,
  marketing: Target,
  outreach: Target,
  apple: MonitorSmartphone,
  'openclaw-imports': PlugIcon,
  income: Briefcase,
  content: PenTool,
  'hermes-desktop-plugins': PlugIcon,
  applypilot: Briefcase,
};

const CATEGORY_ORDER = [
  'autonomous-ai-agents',
  'software-development',
  'productivity',
  'github',
  'research',
  'creative',
  'content',
  'openclaw-imports',
  'email',
  'media',
  'mlops',
  'note-taking',
  'smart-home',
  'social-media',
  'marketing',
  'outreach',
  'income',
  'apple',
  'hermes-desktop-plugins',
  'applypilot',
];

const PROFILE_COLORS: Record<string, string> = {
  academic: '#8b7cff',
  chase: '#f096c8',
  coding: '#3df08c',
  content: '#5ec9f8',
  ops: '#ffc53d',
  outreach: '#ff6259',
  research: '#2dd4bf',
};

const PROFILE_LABELS: Record<string, string> = {
  academic: 'Academic',
  chase: 'Chase',
  coding: 'Coding',
  content: 'Content',
  ops: 'Ops',
  outreach: 'Outreach',
  research: 'Research',
};

const GROUP_ORDER = [
  'autonomous-ai-agents',
  'software-development',
  'productivity',
  'github',
  'research',
  'creative',
  'content',
  'openclaw-imports',
  'email',
  'media',
  'mlops',
  'note-taking',
  'smart-home',
  'social-media',
  'marketing',
  'outreach',
  'income',
  'apple',
  'hermes-desktop-plugins',
  'applypilot',
];

export default function SkillsPage() {
  const [skills, setSkills] = useState<SkillGroup[]>([]);
  const [profiles, setProfiles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/hermes/skills')
      .then((r) => r.json())
      .then((data) => {
        setSkills(data.skills ?? []);
        setProfiles(data.profiles ?? []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setExpanded(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="capability library" title="Skills" />
        <div className="mt-6 px-5">
          <p className="animate-pulse font-mono text-[11px] text-os-dim">Scanning profiles…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader eyebrow="capability library" title="Skills" />
        <div className="mt-6 px-5">
          <p className="font-mono text-[11px] text-os-err">Error: {error}</p>
        </div>
      </div>
    );
  }

  const totalSubs = skills.reduce((sum, s) => sum + s.subSkills.length, 0);
  const sourceNote = `${skills.length} skill groups across ${profiles.length} profiles${totalSubs ? ` · ${totalSubs} sub-skills` : ''}`;

  const groups = [...new Set(skills.map((s) => s.category))].sort((a, b) => {
    const ia = GROUP_ORDER.indexOf(a);
    const ib = GROUP_ORDER.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.localeCompare(b);
  });

  const expandedSkill = skills.find((s) => s.slug === expanded);

  return (
    <div>
      <PageHeader eyebrow="capability library" title="Skills" />
      <p className="mb-4 font-mono text-[11px] text-os-dim">{sourceNote}</p>

      {/* Profile legend */}
      <div className="mb-5 flex flex-wrap gap-3">
        {profiles.map((p) => (
          <span key={p} className="flex items-center gap-1.5 font-mono text-[10px] text-os-dim">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: PROFILE_COLORS[p] ?? 'var(--accent)' }}
            />
            {PROFILE_LABELS[p] ?? p}
          </span>
        ))}
      </div>

      {/* Skill groups by category */}
      {groups.map((group) => {
        const inGroup = skills.filter((s) => s.category === group);
        return (
          <section key={group} className="mb-6">
            <SectionHead label={group} count={inGroup.length} />
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
              {inGroup.map((s) => {
                const SkillIcon = CATEGORY_ICONS[s.category] ?? Sparkles;
                return (
                  <button
                    key={s.slug}
                    onClick={() => setExpanded(s.slug)}
                    title={`${s.name} — ${s.profiles.length} profile${s.profiles.length !== 1 ? 's' : ''}`}
                    className="group flex flex-col gap-1.5 rounded-lg border border-os-border bg-os-surface p-2.5 text-left transition-colors hover:border-os-border-strong hover:bg-os-surface2"
                  >
                    <div className="flex items-center gap-1.5">
                      <SkillIcon className="h-[15px] w-[15px] shrink-0 text-os-accent" strokeWidth={1.8} />
                      <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-semibold group-hover:text-os-text">
                        {s.name}
                      </span>
                      {s.subSkills.length > 0 && (
                        <span className="shrink-0 rounded-sm bg-os-surface2 px-1 font-mono text-[9px] text-os-dim">
                          {s.subSkills.length}
                        </span>
                      )}
                    </div>
                    <p className="line-clamp-2 text-[10px] leading-snug text-os-dim">
                      {s.description || 'No description'}
                    </p>
                    {/* Profile dots */}
                    <div className="flex flex-wrap gap-1">
                      {s.profiles.map((p) => (
                        <span
                          key={p}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: PROFILE_COLORS[p] ?? 'var(--accent)' }}
                          title={PROFILE_LABELS[p] ?? p}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Expanded detail overlay */}
      {expandedSkill && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm"
          onClick={() => setExpanded(null)}
        >
          <div
            className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-os-border-strong bg-os-surface"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-os-border px-5 py-3">
              <div className="flex min-w-0 items-center gap-2">
                {(() => {
                  const Icon = CATEGORY_ICONS[expandedSkill.category] ?? Sparkles;
                  return <Icon className="h-4 w-4 shrink-0 text-os-accent" strokeWidth={1.8} />;
                })()}
                <span className="truncate font-mono text-[11px] font-semibold">{expandedSkill.name}</span>
                <span className="font-mono text-[10px] text-os-dim">· {expandedSkill.category}</span>
              </div>
              <button
                onClick={() => setExpanded(null)}
                aria-label="Close"
                className="shrink-0 text-os-dim transition-colors hover:text-os-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto px-5 py-4">
              {expandedSkill.description && (
                <p className="mb-4 text-[12.5px] leading-relaxed text-os-muted">{expandedSkill.description}</p>
              )}

              {/* Profiles */}
              <div className="mb-4">
                <h3 className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-os-dim">
                  Profiles
                </h3>
                <div className="flex flex-wrap gap-2">
                  {expandedSkill.profiles.map((p) => (
                    <span
                      key={p}
                      className="flex items-center gap-1.5 rounded-md border border-os-border bg-os-surface2 px-2 py-1 font-mono text-[10px] text-os-muted"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: PROFILE_COLORS[p] ?? 'var(--accent)' }}
                      />
                      {PROFILE_LABELS[p] ?? p}
                    </span>
                  ))}
                </div>
              </div>

              {/* Sub-skills */}
              {expandedSkill.subSkills.length > 0 && (
                <div>
                  <h3 className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-os-dim">
                    Sub-skills ({expandedSkill.subSkills.length})
                  </h3>
                  <div className="flex flex-col gap-1.5">
                    {expandedSkill.subSkills.map((ss) => (
                      <div
                        key={ss.slug}
                        className="rounded-md border border-os-border bg-os-surface2 px-3 py-2"
                      >
                        <span className="font-mono text-[11px] font-semibold text-os-text">{ss.name}</span>
                        {ss.description && (
                          <p className="mt-0.5 text-[10px] leading-snug text-os-dim">{ss.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}