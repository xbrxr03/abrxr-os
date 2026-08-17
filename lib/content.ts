import type { Agent } from '@/lib/schemas';

/**
 * The creative crew: the CONTENT agent lives in the Creative department.
 * The lead comes first, then the workers alphabetically.
 */
export const CONTENT_DEPT_ID = 'dept-creative';

export function contentAgents(agents: Agent[]): Agent[] {
  const isLead = (a: Agent) => (a.tier === 'lead' || a.parentId === null ? 0 : 1);
  return agents
    .filter((a) => a.departmentId === CONTENT_DEPT_ID)
    .sort((a, b) => isLead(a) - isLead(b) || a.name.localeCompare(b.name));
}