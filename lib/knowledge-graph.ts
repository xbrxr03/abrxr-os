/**
 * Knowledge graph builder for the @abrxr OS brain view.
 *
 * Ring structure:
 *   0 — Knowledge Vault (center, dot cluster)
 *   1 — Department pillars (close to vault)
 *   2 — Agent nodes (with SOP subtitles)
 *   3 — Action categories per agent (Overview, Skills, Crons, Services)
 *       Only visible when an agent is selected/focused
 *   4 — Expanded list items (only visible when an action category is drilled into)
 */
import { lifeAreaForDepartment } from '@/lib/life-map';

export const VAULT_ID = 'self';

export type KGNodeKind = 'vault' | 'team' | 'employee' | 'person' | 'action' | 'action-item';
export type KGEdgeKind = 'pillar' | 'member' | 'reads' | 'writes' | 'runs' | 'has';

export type KGNode = {
  id: string;
  kind: KGNodeKind;
  label: string;
  ring: number;
  /** SOP task subtitle for agent nodes */
  sub?: string;
  /** Tier badge — 'lead' for JARVIS */
  tier?: 'lead';
  /** Color override from department life-area */
  color?: string;
  /** For action nodes: which category (overview/skills/crons/services) */
  actionKind?: 'overview' | 'skills' | 'crons' | 'services';
  /** For action-item nodes: the parent action node id */
  parentAction?: string;
  /** For action-item nodes: short detail text */
  detail?: string;
};

export type KGEdge = {
  source: string;
  target: string;
  kind: KGEdgeKind;
};

export type KnowledgeGraph = {
  nodes: KGNode[];
  edges: KGEdge[];
};

const RING: Record<string, number> = {
  vault: 0,
  team: 1,
  employee: 2,
  person: 2,
  action: 3,
  'action-item': 4,
};

// ── Directory groups for the side panel ──

export type DirectoryGroup = {
  kind: 'employee' | 'person';
  title: string;
  rows: { id: string; label: string; sub?: string }[];
};

export function graphDeptRank(): Map<string, number> {
  const m = new Map<string, number>();
  const depts = ['orchestrator', 'operations', 'creative', 'engineering', 'intelligence', 'outreach', 'finance', 'academic'];
  depts.forEach((d, i) => m.set(d, i));
  return m;
}

export function toolSlugOf(id: string): string {
  const parts = id.split(':');
  return parts.length >= 2 ? parts.slice(2).join(':') : id;
}

export function workerNodeId(agentId: string): string {
  return `emp:${agentId}`;
}

export function buildDirectoryGroups(
  agents: { id: string; name: string; departmentId: string; tier?: string }[],
  people: { id: string; name: string; departmentId: string }[] = [],
): DirectoryGroup[] {
  const deptName = new Map(agents.map((a) => [a.departmentId, a.departmentId]));
  return [
    {
      kind: 'employee',
      title: 'Agents',
      rows: agents.map((a) => ({ id: `emp:${a.id}`, label: a.name, sub: a.tier === 'lead' ? 'lead' : undefined })).sort((a, b) => a.label.localeCompare(b.label)),
    },
    {
      kind: 'person',
      title: 'Humans',
      rows: people.map((p) => ({ id: `person:${p.id}`, label: p.name, sub: deptName.get(p.departmentId) ?? p.departmentId })).sort((a, b) => a.label.localeCompare(b.label)),
    },
  ];
}

export function buildKnowledgeGraph(
  agents: { id: string; name: string; departmentId: string; tier?: string }[],
  departments: { id: string; name: string }[],
  people: { id: string; name: string; departmentId: string }[] = [],
  tasks: { id: string; title: string; assigneeId: string; assigneeKind: string }[] = [],
  /** Per-agent runtime services: cron names, skills, connections. */
  agentServices: Record<string, { crons: string[]; skills: string[]; connections: string[] }> = {},
): KnowledgeGraph {
  const nodes: KGNode[] = [];
  const edges: KGEdge[] = [];

  // Build a map: agentId → SOP title (for subtitles on agent nodes)
  const sopOf = new Map<string, string>();
  for (const t of tasks) {
    if (t.assigneeKind === 'agent') sopOf.set(t.assigneeId, t.title);
  }

  // ── Ring 0: Knowledge Vault — the shared brain at the center ──
  nodes.push({ id: VAULT_ID, kind: 'vault', label: 'Knowledge Vault', ring: RING.vault });

  // ── Ring 1: Department pillars ──
  const usedDepts = new Set([...agents.map((a) => a.departmentId), ...people.map((p) => p.departmentId)]);
  for (const d of departments) {
    if (!usedDepts.has(d.id)) continue;
    const color = lifeAreaForDepartment(d.id)?.color;
    nodes.push({ id: `team:${d.id}`, kind: 'team', label: d.name, ring: RING.team, color });
    edges.push({ source: VAULT_ID, target: `team:${d.id}`, kind: 'pillar' });
  }

  // ── Ring 2: Agents (with SOP subtitles, no separate task ring) ──
  for (const a of agents) {
    const tier = a.tier === 'lead' ? 'lead' : undefined;
    const sub = sopOf.get(a.id) ?? '';
    nodes.push({ id: `emp:${a.id}`, kind: 'employee', label: a.name, sub, ring: RING.employee, tier });
    // Every agent reads from and writes to the vault
    edges.push({ source: `emp:${a.id}`, target: VAULT_ID, kind: 'reads' });
    edges.push({ source: `emp:${a.id}`, target: VAULT_ID, kind: 'writes' });
    // Connect to department pillar
    if (usedDepts.has(a.departmentId)) {
      edges.push({ source: `emp:${a.id}`, target: `team:${a.departmentId}`, kind: 'member' });
    }
  }

  // Human workers
  for (const p of people) {
    nodes.push({ id: `person:${p.id}`, kind: 'person', label: p.name, ring: RING.person });
    edges.push({ source: `person:${p.id}`, target: VAULT_ID, kind: 'reads' });
    if (usedDepts.has(p.departmentId)) {
      edges.push({ source: `person:${p.id}`, target: `team:${p.departmentId}`, kind: 'member' });
    }
  }

  // ── Ring 3: Action categories per agent ──
  // 4 action nodes per agent: Overview, Skills, Crons, Services
  // These are shown when the agent is focused/selected
  const ACTION_CATEGORIES: { kind: 'overview' | 'skills' | 'crons' | 'services'; label: string }[] = [
    { kind: 'overview', label: 'Overview' },
    { kind: 'skills', label: 'Skills' },
    { kind: 'crons', label: 'Crons' },
    { kind: 'services', label: 'Services' },
  ];

  for (const a of agents) {
    const empId = `emp:${a.id}`;
    for (const cat of ACTION_CATEGORIES) {
      const actionId = `action:${cat.kind}:${a.id}`;
      nodes.push({
        id: actionId,
        kind: 'action',
        label: cat.label,
        ring: RING.action,
        actionKind: cat.kind,
      });
      edges.push({ source: empId, target: actionId, kind: 'has' });
    }
  }

  // ── Ring 4: Action items (expanded lists per action category) ──
  for (const a of agents) {
    const svc = agentServices[a.id];
    if (!svc) continue;

    // Overview items: task checklist (wired later)
    // For now, just a placeholder count
    const overviewId = `action:overview:${a.id}`;
    // We don't add individual overview items yet — that comes with task data

    // Skills items
    const skillsId = `action:skills:${a.id}`;
    for (const name of svc.skills) {
      const itemId = `item:skill:${a.id}:${name}`;
      nodes.push({
        id: itemId,
        kind: 'action-item',
        label: name,
        ring: RING['action-item'],
        parentAction: skillsId,
        actionKind: 'skills',
      });
      edges.push({ source: skillsId, target: itemId, kind: 'has' });
    }

    // Crons items
    const cronsId = `action:crons:${a.id}`;
    for (const name of svc.crons) {
      const itemId = `item:cron:${a.id}:${name}`;
      nodes.push({
        id: itemId,
        kind: 'action-item',
        label: name,
        ring: RING['action-item'],
        parentAction: cronsId,
        actionKind: 'crons',
      });
      edges.push({ source: cronsId, target: itemId, kind: 'runs' });
    }

    // Services items
    const servicesId = `action:services:${a.id}`;
    for (const name of svc.connections) {
      const itemId = `item:service:${a.id}:${name}`;
      nodes.push({
        id: itemId,
        kind: 'action-item',
        label: name,
        ring: RING['action-item'],
        parentAction: servicesId,
        actionKind: 'services',
      });
      edges.push({ source: servicesId, target: itemId, kind: 'has' });
    }
  }

  return { nodes, edges };
}
export function orderGraphDepartments<T>(items: T[], deptIdOf: (item: T) => string): T[] {
  const rank = graphDeptRank();
  return [...items].sort((a, b) => (rank.get(deptIdOf(a)) ?? 0) - (rank.get(deptIdOf(b)) ?? 0));
}

/** Alias for buildDirectoryGroups — the graph component imports this name. */
export const graphDirectory = buildDirectoryGroups;
