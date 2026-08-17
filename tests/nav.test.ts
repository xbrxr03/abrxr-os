import { describe, expect, test } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { NAV_OPERATE, NAV_SYSTEM, NAV_ORDER, DIGIT_VIEWS } from '@/lib/nav';

describe('shared nav config', () => {
  test('NAV_ORDER is the visible order: Operate → System', () => {
    expect(NAV_ORDER).toEqual(
      [...NAV_OPERATE, ...NAV_SYSTEM].map((n) => n.href),
    );
  });

  test('Operate group has 7 core routes', () => {
    expect(NAV_OPERATE.map((n) => n.href)).toEqual(['/', '/agents', '/brain', '/tasks', '/skills', '/cron', '/integrations']);
  });

  test('System group has Settings', () => {
    expect(NAV_SYSTEM.map((n) => n.href)).toEqual(['/settings']);
  });

  test('digit shortcuts (1–9) map to the first 9 views in visible order', () => {
    expect(DIGIT_VIEWS).toEqual(NAV_ORDER.slice(0, 9));
    expect(DIGIT_VIEWS).toHaveLength(8); // 7 operate + 1 system
  });

  test('every digit target is a real page route', () => {
    for (const href of DIGIT_VIEWS) {
      const rel = href === '/' ? 'app/page.tsx' : `app/${href.replace(/^\//, '')}/page.tsx`;
      expect(existsSync(path.join(process.cwd(), rel)), `${href} should have a page.tsx`).toBe(true);
    }
  });

  test('CommandPalette consumes the shared DIGIT_VIEWS (no private stale copy)', () => {
    const src = readFileSync(path.join(process.cwd(), 'components', 'CommandPalette.tsx'), 'utf8');
    expect(src).toMatch(/from '@\/lib\/nav'/);
    expect(src).not.toMatch(/const DIGIT_VIEWS\s*=/); // must import, not redefine
  });
});