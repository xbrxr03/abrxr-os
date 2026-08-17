'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/PageHeader';

const THEMES = [
  { id: 'mono', label: 'Mono', desc: 'Minimal grayscale' },
  { id: 'dark', label: 'Dark', desc: 'Phosphor green' },
  { id: 'hermes', label: 'Hermes', desc: 'Golden #FFCC00' },
  { id: 'light', label: 'Light', desc: 'Warm tan' },
  { id: 'day', label: 'Day', desc: 'Cream white' },
];

export default function SettingsPage() {
  const [theme, setTheme] = useState(() => {
    if (typeof document === 'undefined') return 'mono';
    return document.documentElement.getAttribute('data-theme') ?? 'mono';
  });

  const applyTheme = (id: string) => {
    setTheme(id);
    document.documentElement.setAttribute('data-theme', id);
  };

  return (
    <div>
      <PageHeader eyebrow="system" title="Settings" />
      <div className="mt-6 space-y-6 px-5">
        <section>
          <h2 className="mb-3 text-sm font-semibold">Theme</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => applyTheme(t.id)}
                className={`rounded-sm-t border px-3 py-2.5 text-left transition-colors ${
                  theme === t.id
                    ? 'border-os-accent bg-[var(--accent-soft)] text-os-accent'
                    : 'border-os-border bg-os-surface text-os-muted hover:border-os-border-strong hover:text-os-text'
                }`}
              >
                <div className="text-xs font-semibold">{t.label}</div>
                <div className="mt-0.5 font-mono text-[10px] text-os-dim">{t.desc}</div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}