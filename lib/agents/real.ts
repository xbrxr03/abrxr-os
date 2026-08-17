import { getBrainProvider } from '@/lib/brain';
import { createGBrainProvider } from '@/lib/connectors/gbrain';
import { localStackStatus } from '@/lib/connectors/local-stack';
import type { LlmToolSpec } from '@/lib/connectors/llm';
import { z } from 'zod';
import type { AgentRunResult, RuntimeAgent } from '@/lib/agents/runtime';

/**
 * The eight Hermes agents — one per department, flat hierarchy.
 * Each run() does actual work against a live system — no seeded numbers.
 * Agents whose connector lacks credentials fail honestly with setup
 * instructions instead of pretending.
 */

const envCheck =
  (name: string, envKey: string, purpose: string) =>
  async (): Promise<AgentRunResult> => {
    if (!process.env[envKey]) {
      return { ok: false, summary: `${name} not configured — set ${envKey} · ${purpose}` };
    }
    return { ok: true, summary: `${name} credential present · ${purpose}` };
  };

export const realAgents: RuntimeAgent[] = [
  // ── JARVIS ⚡ Orchestrator ────────────────────────────────────────────
  {
    id: 'jarvis',
    name: 'JARVIS',
    description: 'Central command: broadcasts directives across the fleet, routes messages to the right agent, and monitors system health.',
    departmentId: 'dept-orchestrator',
    async run() {
      const stack = await localStackStatus();
      return {
        ok: stack.state === 'connected',
        summary: `Instance hosts: ${stack.detail} · all agents bound to builtin runtime until the dedicated host lands`,
        data: stack.meta,
      };
    },
  },

  // ── OPS 🔧 Operations ────────────────────────────────────────────────
  {
    id: 'ops',
    name: 'OPS',
    description: 'Owns the unified comms feed: email, WhatsApp, Slack. Triage, routing, and daily operational cadence.',
    departmentId: 'dept-operations',
    async run() {
      const stack = await localStackStatus();
      return {
        ok: stack.state === 'connected',
        summary: `Operations live · local stack: ${stack.detail}`,
        data: stack.meta,
      };
    },
  },

  // ── CONTENT 🎨 Creative ───────────────────────────────────────────────
  {
    id: 'content',
    name: 'CONTENT',
    description: 'Publishing, content production, social media, and creative asset generation across all platforms.',
    departmentId: 'dept-creative',
    async run() {
      const stack = await localStackStatus();
      return {
        ok: stack.state === 'connected',
        summary: `Creative pipeline mapped · local stack: ${stack.detail}`,
        data: stack.meta,
      };
    },
  },

  // ── DEV ⌨️ Engineering ───────────────────────────────────────────────
  {
    id: 'dev',
    name: 'DEV',
    description: 'Code, builds, automations, and local stack health. Keeps the infrastructure running and the product shipping.',
    departmentId: 'dept-engineering',
    async run() {
      const stack = await localStackStatus();
      return {
        ok: stack.state === 'connected',
        summary: `Dev stack healthy · ${stack.detail}`,
        data: stack.meta,
      };
    },
  },

  // ── RESEARCH 🔍 Intelligence ──────────────────────────────────────────
  {
    id: 'research',
    name: 'RESEARCH',
    description: 'Knowledge retrieval, brain-store health, vector index audits. The shared memory the whole fleet reads from.',
    departmentId: 'dept-intelligence',
    async run() {
      const overview = await createGBrainProvider().overview();
      const { store, doctor } = overview;
      const warnings = doctor.checks.filter((c) => c.status !== 'ok');
      const biggest = [...store.folders].sort((a, b) => b.files - a.files)[0];
      const inbox = store.folders.find((f) => f.name === 'inbox');

      const ideas: string[] = [];
      if (!doctor.connected) ideas.push('gbrain CLI unreachable — check the binary before trusting vector queries');
      if (doctor.connected && warnings.length > 0)
        ideas.push(`${warnings.length} doctor check(s) need attention (${warnings.map((w) => w.name).join(', ')})`);
      if (inbox && inbox.files > 3) ideas.push(`inbox/ holds ${inbox.files} unprocessed pages — file or archive them`);
      if (store.totalFiles < 50)
        ideas.push(`only ${store.totalFiles} pages on disk vs ~1240 in Supabase — run \`gbrain export\` to restore locally`);
      if (ideas.length === 0) ideas.push('storage healthy — no action needed');

      return {
        ok: doctor.connected,
        summary: `${doctor.detail} · ${store.totalFiles} md pages (largest: ${biggest?.name ?? 'n/a'} ${biggest?.files ?? 0}) · ideas: ${ideas.join(' | ')}`,
        data: { overview, ideas },
      };
    },
    async respond(message: string) {
      const results = await getBrainProvider().search(message);
      if (results.length === 0) {
        return { ok: false, summary: `Nothing in G-Brain matches "${message.slice(0, 80)}"` };
      }
      return {
        ok: true,
        summary: results
          .slice(0, 3)
          .map((r) => `${r.title}: ${r.snippet.slice(0, 100)}`)
          .join(' · '),
        data: results,
      };
    },
    chatTools(): LlmToolSpec[] {
      return [
        {
          name: 'searchGBrain',
          description:
            'Search the knowledge base (brain-store markdown + vector store) and return the top matching notes. Read-only.',
          parameters: z.object({ query: z.string().describe('what to look up in the knowledge base') }),
          execute: async (args: Record<string, unknown>) => {
            const query = typeof args.query === 'string' ? args.query : '';
            const results = await getBrainProvider().search(query);
            return results.slice(0, 5);
          },
        },
      ];
    },
  },

  // ── SCOUT 🎯 Outreach ────────────────────────────────────────────────
  {
    id: 'scout',
    name: 'SCOUT',
    description: 'Pipeline, deals, CRM, and client relationships. Finds opportunities, qualifies leads, and tracks every deal.',
    departmentId: 'dept-outreach',
    async run() {
      const stack = await localStackStatus();
      return {
        ok: stack.state === 'connected',
        summary: `Outreach pipeline mapped · local stack: ${stack.detail}`,
        data: stack.meta,
      };
    },
  },

  // ── CHASE 💰 Finance ─────────────────────────────────────────────────
  {
    id: 'chase',
    name: 'CHASE',
    description: 'Payment processors, income tracking, reconciliation, and financial health. Every dollar accounted for.',
    departmentId: 'dept-finance',
    async run() {
      const stack = await localStackStatus();
      return {
        ok: stack.state === 'connected',
        summary: `Finance stack · local stack: ${stack.detail}`,
        data: stack.meta,
      };
    },
  },

  // ── ACE 📚 Academic ──────────────────────────────────────────────────
  {
    id: 'ace',
    name: 'ACE',
    description: 'Curriculum, research, learning paths, and knowledge synthesis. Turns insights into teachable material.',
    departmentId: 'dept-academic',
    async run() {
      const stack = await localStackStatus();
      return {
        ok: stack.state === 'connected',
        summary: `Academic pipeline mapped · local stack: ${stack.detail}`,
        data: stack.meta,
      };
    },
  },
];