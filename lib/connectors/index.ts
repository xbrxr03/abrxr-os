import { localStackStatus } from '@/lib/connectors/local-stack';
import { getBrainProvider } from '@/lib/brain';
import { resolveCred } from '@/lib/creds';
import type { ConnectorStatus } from '@/lib/connectors/types';

// --- Gateway helpers -------------------------------------------------------

const GATEWAY_URL = process.env.HERMES_API_URL ?? 'http://localhost:8642';
const GATEWAY_TIMEOUT = 3000;

/** Ping the Hermes gateway /health endpoint (no auth required). */
async function gatewayHealth(): Promise<{ ok: boolean; detail: string }> {
  try {
    const res = await fetch(`${GATEWAY_URL}/health`, {
      signal: AbortSignal.timeout(GATEWAY_TIMEOUT),
    });
    if (!res.ok) return { ok: false, detail: `gateway /health returned ${res.status}` };
    const body = await res.json().catch(() => ({}));
    return {
      ok: true,
      detail: `${(body as Record<string, unknown>).status ?? 'ok'} · v${(body as Record<string, unknown>).version ?? '?'}`,
    };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

/** Call an authenticated gateway endpoint. Resolves the API key from
 *  .env.local → process.env at runtime so a freshly-pasted key works
 *  without restarting the dev server. */
async function gatewayFetch<T>(
  path: string,
): Promise<{ ok: true; data: T } | { ok: false; detail: string }> {
  const apiKey = resolveCred('HERMES_API_KEY', []);
  if (!apiKey) return { ok: false, detail: 'HERMES_API_KEY not set' };

  try {
    const res = await fetch(`${GATEWAY_URL}${path}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(GATEWAY_TIMEOUT),
    });
    if (!res.ok) {
      return { ok: false, detail: `gateway ${path} returned ${res.status}` };
    }
    const data = (await res.json()) as T;
    return { ok: true, data };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

// --- Individual connector checks -------------------------------------------

async function gatewayConnectorStatus(): Promise<ConnectorStatus> {
  const health = await gatewayHealth();
  if (!health.ok) {
    return {
      id: 'gateway',
      name: 'Hermes Gateway',
      kind: 'orchestration',
      state: 'error',
      detail: health.detail,
    };
  }
  return {
    id: 'gateway',
    name: 'Hermes Gateway',
    kind: 'orchestration',
    state: 'connected',
    detail: `Central message bus for all agents. ${health.detail}`,
  };
}

type SessionEntry = { source?: string; ended_at?: number | null };

async function telegramConnectorStatus(): Promise<ConnectorStatus> {
  // First check that gateway is up
  const health = await gatewayHealth();
  if (!health.ok) {
    return {
      id: 'telegram',
      name: 'Hermes Telegram',
      kind: 'social',
      state: 'error',
      detail: `gateway unreachable: ${health.detail}`,
    };
  }

  // Then check for active telegram sessions
  const result = await gatewayFetch<{ data: SessionEntry[] }>('/api/sessions');
  if (result.ok === false) {
    return {
      id: 'telegram',
      name: 'Hermes Telegram',
      kind: 'social',
      state: 'available',
      detail: `gateway up but cannot list sessions: ${result.detail}`,
    };
  }

  const activeTelegram = result.data.data.filter(
    (s) => s.source === 'telegram' && s.ended_at === null,
  );

  if (activeTelegram.length > 0) {
    return {
      id: 'telegram',
      name: 'Hermes Telegram',
      kind: 'social',
      state: 'connected',
      detail: `${activeTelegram.length} active telegram session${activeTelegram.length > 1 ? 's' : ''}.`,
    };
  }

  return {
    id: 'telegram',
    name: 'Hermes Telegram',
    kind: 'social',
    state: 'available',
    detail: 'No active telegram sessions. Bot is reachable.',
  };
}

async function cronConnectorStatus(): Promise<ConnectorStatus> {
  const health = await gatewayHealth();
  if (!health.ok) {
    return {
      id: 'cron',
      name: 'Hermes Cron',
      kind: 'orchestration',
      state: 'error',
      detail: `gateway unreachable: ${health.detail}`,
    };
  }

  // Try to list cron sessions for richer detail
  const result = await gatewayFetch<{ data: SessionEntry[] }>('/api/sessions');
  const cronSessions = result.ok
    ? result.data.data.filter((s) => s.source === 'cron' && s.ended_at === null)
    : [];

  return {
    id: 'cron',
    name: 'Hermes Cron',
    kind: 'orchestration',
    state: 'connected',
    detail: `Scheduled agent runs with run history and failure alerts.${cronSessions.length > 0 ? ` ${cronSessions.length} active cron job${cronSessions.length > 1 ? 's' : ''}.` : ''}`,
  };
}

async function memoryConnectorStatus(): Promise<ConnectorStatus> {
  const health = await gatewayHealth();
  if (!health.ok) {
    return {
      id: 'memory',
      name: 'Hermes Memory',
      kind: 'brain',
      state: 'error',
      detail: `gateway unreachable: ${health.detail}`,
    };
  }

  const brain = await brainConnectorStatus();
  return {
    ...brain,
    id: 'memory',
    name: 'Hermes Memory',
    detail: brain.state === 'connected'
      ? brain.detail
      : `gateway up · brain: ${brain.detail}`,
  };
}

async function skillsConnectorStatus(): Promise<ConnectorStatus> {
  const health = await gatewayHealth();
  if (!health.ok) {
    return {
      id: 'skills',
      name: 'Hermes Skills',
      kind: 'orchestration',
      state: 'error',
      detail: `gateway unreachable: ${health.detail}`,
    };
  }

  return {
    id: 'skills',
    name: 'Hermes Skills',
    kind: 'orchestration',
    state: 'connected',
    detail: 'The capability library each agent draws on.',
  };
}

async function brainConnectorStatus(): Promise<ConnectorStatus> {
  const status = await getBrainProvider().status();
  return {
    id: 'gbrain',
    name: 'G-Brain',
    kind: 'brain',
    state: status.connected ? 'connected' : 'error',
    detail: status.detail,
    meta: { provider: status.provider },
  };
}

// --- Registry --------------------------------------------------------------

const CHECKS: [string, ConnectorStatus['kind'], () => Promise<ConnectorStatus>][] = [
  // Hermes connectors — the five pillars (all do real health checks now)
  ['gateway', 'orchestration', gatewayConnectorStatus],
  ['cron', 'orchestration', cronConnectorStatus],
  ['memory', 'brain', memoryConnectorStatus],
  ['skills', 'orchestration', skillsConnectorStatus],
  ['telegram', 'social', telegramConnectorStatus],
  // Knowledge
  ['gbrain', 'brain', brainConnectorStatus],
  // Local stack
  ['local-stack', 'local', localStackStatus],
];

export async function allConnectorStatuses(): Promise<ConnectorStatus[]> {
  return Promise.all(
    CHECKS.map(([id, kind, check]) =>
      check().catch(
        (err): ConnectorStatus => ({
          id,
          name: id,
          kind,
          state: 'error',
          detail: err instanceof Error ? err.message : String(err),
        }),
      ),
    ),
  );
}