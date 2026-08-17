/**
 * Human personnel that run departments. Panel-only data (NOT graph nodes — those
 * were intentionally kept out of the force graph). The eight Hermes agents are
 * the operators; add people here when a human joins a department.
 */
export type Personnel = { id: string; name: string; role: string; departmentId: string };

export const DEPARTMENT_HEADS: Record<string, { name: string; role: string }> = {
  'dept-orchestrator': { name: 'JARVIS', role: 'Orchestrator Agent' },
  'dept-operations': { name: 'OPS', role: 'Operations Agent' },
  'dept-creative': { name: 'CONTENT', role: 'Creative Agent' },
  'dept-engineering': { name: 'DEV', role: 'Engineering Agent' },
  'dept-intelligence': { name: 'RESEARCH', role: 'Intelligence Agent' },
  'dept-outreach': { name: 'SCOUT', role: 'Outreach Agent' },
  'dept-finance': { name: 'CHASE', role: 'Finance Agent' },
  'dept-academic': { name: 'ACE', role: 'Academic Agent' },
};

export function headForDepartment(departmentId: string): Personnel | null {
  const h = DEPARTMENT_HEADS[departmentId];
  return h ? { id: `head:${departmentId}`, name: h.name, role: h.role, departmentId } : null;
}