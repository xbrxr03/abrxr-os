'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { Label } from '@/components/terminal';

const THEMES = [
  { id: 'mono', label: 'Mono', desc: 'Minimal grayscale', color: '#888' },
  { id: 'dark', label: 'Dark', desc: 'Phosphor green', color: '#22c55e' },
  { id: 'hermes', label: 'Hermes', desc: 'Golden #FFCC00', color: '#FFCC00' },
  { id: 'light', label: 'Light', desc: 'Warm tan', color: '#d4a574' },
  { id: 'day', label: 'Day', desc: 'Cream white', color: '#f5f0e8' },
];

export default function SettingsPage() {
  const [theme, setTheme] = useState(() => {
    if (typeof document === 'undefined') return 'mono';
    return document.documentElement.getAttribute('data-theme') ?? 'mono';
  });
  const [gatewayStatus, setGatewayStatus] = useState<'loading' | 'online' | 'offline'>('loading');
  const [version, setVersion] = useState('—');

  useEffect(() => {
    async function check() {
      try {
        const res = await fetch('/api/hermes/status');
        if (res.ok) {
          const data = await res.json();
          setGatewayStatus(data.gateway?.status === 'ok' ? 'online' : 'offline');
          setVersion(data.gateway?.version || '—');
        } else {
          setGatewayStatus('offline');
        }
      } catch {
        setGatewayStatus('offline');
      }
    }
    check();
  }, []);

  const applyTheme = (id: string) => {
    setTheme(id);
    document.documentElement.setAttribute('data-theme', id);
  };

  return (
    <div>
      <PageHeader eyebrow="system" title="Settings" />

      <div className="mt-6 space-y-8 px-5">
        {/* Theme */}
        <section>
          <h2 className="mb-3 text-sm font-semibold">Theme</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => applyTheme(t.id)}
                className={`flex items-center gap-2 rounded-sm-t border px-3 py-2.5 text-left transition-colors ${
                  theme === t.id
                    ? 'border-os-accent bg-[var(--accent-soft)] text-os-accent'
                    : 'border-os-border bg-os-surface text-os-muted hover:border-os-border-strong hover:text-os-text'
                }`}
              >
                <div className="h-4 w-4 shrink-0 rounded-full border" style={{ backgroundColor: t.color, borderColor: t.color }} />
                <div>
                  <div className="text-xs font-semibold">{t.label}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-os-dim">{t.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* System Info */}
        <section>
          <h2 className="mb-3 text-sm font-semibold">System</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="hoverable flex flex-col gap-1.5 rounded-lg-t border border-os-border bg-os-surface px-4 py-3">
              <Label>Gateway</Label>
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${gatewayStatus === 'online' ? 'bg-emerald-400' : gatewayStatus === 'offline' ? 'bg-red-400' : 'bg-yellow-400 animate-pulse'}`} />
                <span className="font-mono text-sm font-semibold">
                  {gatewayStatus === 'loading' ? 'Checking…' : gatewayStatus === 'online' ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
            <div className="hoverable flex flex-col gap-1.5 rounded-lg-t border border-os-border bg-os-surface px-4 py-3">
              <Label>Hermes version</Label>
              <div className="font-mono text-sm font-semibold">{version}</div>
            </div>
            <div className="hoverable flex flex-col gap-1.5 rounded-lg-t border border-os-border bg-os-surface px-4 py-3">
              <Label>Platform</Label>
              <div className="font-mono text-sm font-semibold">@abrxr OS</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}