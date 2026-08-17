import type { Agent, Department, Person, SopTask } from '@/lib/schemas';
import { lifeAreaForDepartment } from '@/lib/life-map';

/**
 * The operating-knowledge graph that powers the /brain force graph.
 *
 * Center: Knowledge Vault — the shared brain-store every agent
 * reads from and writes to. Around it:
 *   ring 1 — department pillars (colored by life-area)
 *   ring 2 — agents (JARVIS included, lead badge)
 *   ring 3 — service nodes (crons, skills, connections per agent)
 *
 * SOP task titles become subtitles on each agent node — no separate
 * ring for tasks. Cleaner graph, same information.
 */
export type KGNodeKind = 'vault' | 'team' | 'task' | 'employee' | 'person' | 'service' | 'tool';

export type KGNode = {
  id: string;
  kind: KGNodeKind;
  label: string;
  sub?: string;
  ring: number;
  color?: string;
  tier?: string;
};

export type KGEdgeKind = 'reads' | 'writes' | 'pillar' | 'member' | 'runs' | 'has';

export type KGEdge = {
  source: string;
  target: string;
  kind: KGEdgeKind;
};

export type KnowledgeGraph = { nodes: KGNode[]; edges: KGEdge[] };

const RING: Record<KGNodeKind, number> = { vault: 0, team: 1, task: 2, employee: 2, person: 2, service: 3, tool: 3 };

export const VAULT_ID = 'vault';

/** Rank a department id for graph display order. */
export function graphDeptRank(deptId: string): number {
  const order = ['dept-orchestrator', 'dept-operations', 'dept-creative', 'dept-engineering', 'dept-intelligence', 'dept-outreach', 'dept-finance', 'dept-academic'];
  const i = order.indexOf(deptId);
  return i < 0 ? order.length + 1 : i;
}
export function orderGraphDepartments<T>(items: T[], deptIdOf: (item: T) => string): T[] {
  return [...items].sort((a, b) => graphDeptRank(deptIdOf(a)) - graphDeptRank(deptIdOf(b)));
}

/** Graph node id for a task's worker. */
export function workerNodeId(kind: SopTask['assigneeKind'], assigneeId: string): string {
  return kind === 'agent' ? `emp:${assigneeId}` : `person:${assigneeId}`;
}

/** Tool node id → tool slug. (Unused now but kept for type compat.) */
export function toolSlugOf(nodeId: string): string {
  return nodeId.replace(/^tool:/, '').split('@')[0];
}

export type DirectoryRow = { id: string; label: string; sub: string };
export type DirectoryGroup = { kind: 'employee' | 'person'; title: string; rows: DirectoryRow[] };

/**
 * The scrollable everything-index for the graph sidebar.
 */
export function graphDirectory(
  agents: Agent[],
  departments: Department[],
  people: Person[],
  _tasks: SopTask[],
  _graph: KnowledgeGraph,
): DirectoryGroup[] {
  const deptName = new Map(departments.map((d) => [d.id, d.name]));
  const byLabel = (a: DirectoryRow, b: DirectoryRow) => a.label.localeCompare(b.label);

  return [
    {
      kind: 'employee',
      title: 'AI agents',
      rows: agents
        .map((a) => ({ id: `emp:${a.id}`, label: a.name, sub: deptName.get(a.departmentId) ?? a.departmentId }))
        .sort(byLabel),
    },
    {
      kind: 'person',
      title: 'Humans',
      rows: people.map((p) => ({ id: `person:${p.id}`, label: p.name, sub: deptName.get(p.departmentId) ?? p.departmentId })).sort(byLabel),
    },
  ];
}

export function buildKnowledgeGraph(
  agents: Agent[],
  departments: Department[],
  people: Person[] = [],
  tasks: SopTask[] = [],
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

  // ── Ring 3: Service nodes — each agent's crons, skills, connections ──
  for (const a of agents) {
    const svc = agentServices[a.id];
    if (!svc) continue;
    const empId = `emp:${a.id}`;
    for (const name of svc.crons) {
      nodes.push({ id: `svc:cron:${a.id}:${name}`, kind: 'service', label: name, ring: RING.service });
      edges.push({ source: empId, target: `svc:cron:${a.id}:${name}`, kind: 'runs' });
    }
    for (const name of svc.skills) {
      nodes.push({ id: `svc:skill:${a.id}:${name}`, kind: 'service', label: name, ring: RING.service });
      edges.push({ source: empId, target: `svc:skill:${a.id}:${name}`, kind: 'has' });
    }
    for (const name of svc.connections) {
      nodes.push({ id: `svc:conn:${a.id}:${name}`, kind: 'service', label: name, ring: RING.service });
      edges.push({ source: empId, target: `svc:conn:${a.id}:${name}`, kind: 'has' });
    }
  }

  return { nodes, edges };
}