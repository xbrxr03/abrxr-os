/**
 * Single source of truth for the app's primary navigation. The Sidebar renders
 * these groups in order; the CommandPalette derives its digit (1–9) shortcuts
 * from the same visible order, so the two can never drift apart again.
 *
 * 8 routes, 2 groups: Operate (the command center) and System (infrastructure).
 */
import {
  Home,
  Users,
  Brain,
  ListChecks,
  Sparkles,
  Clock,
  Plug,
  Settings,
} from 'lucide-react';

export type NavItem = { href: string; label: string; icon: typeof Home };

/** Command center — the main operational views. */
export const NAV_OPERATE: NavItem[] = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/agents', label: 'Agents', icon: Users },
  { href: '/brain', label: 'G-Brain', icon: Brain },
  { href: '/tasks', label: 'Tasks', icon: ListChecks },
  { href: '/skills', label: 'Skills', icon: Sparkles },
  { href: '/cron', label: 'Cron', icon: Clock },
  { href: '/integrations', label: 'Connections', icon: Plug },
];

/** System — settings and configuration. */
export const NAV_SYSTEM: NavItem[] = [
  { href: '/settings', label: 'Settings', icon: Settings },
];

/** Visible top-to-bottom order across all groups. */
export const NAV_ORDER: string[] = [
  ...NAV_OPERATE,
  ...NAV_SYSTEM,
].map((n) => n.href);

/** Digit keys 1–9 jump to the first nine views in visible order. */
export const DIGIT_VIEWS: string[] = NAV_ORDER.slice(0, 9);