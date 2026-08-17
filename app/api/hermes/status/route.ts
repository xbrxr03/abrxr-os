import { NextResponse } from 'next/server';

const HERMES_API = process.env.HERMES_API_URL || 'http://localhost:8642';
const HERMES_KEY = process.env.HERMES_API_KEY || '';

export async function GET() {
  try {
    const headers: Record<string, string> = {};
    if (HERMES_KEY) headers['Authorization'] = `Bearer ${HERMES_KEY}`;

    const [healthRes, sessionsRes] = await Promise.all([
      fetch(`${HERMES_API}/health`, { headers }).catch(() => null),
      fetch(`${HERMES_API}/api/sessions?limit=100`, { headers }).catch(() => null),
    ]);

    const health = healthRes?.ok ? await healthRes.json() : { status: 'unreachable' };
    const sessionsData = sessionsRes?.ok ? await sessionsRes.json() : { data: [] };

    // Extract agent profiles from sessions
    const sessions = sessionsData.data || [];
    const liveSessions = sessions.filter(
      (s: { ended_at: number | null; end_reason: string | null }) => s.ended_at === null,
    );

    // Map session sources to agent IDs
    const sessionToAgent: Record<string, string> = {
      '20260721_013943_15e7182c': 'jarvis',  // JARVIS intro session
      '20260721_013954_19bf76af': 'ops',      // OPS intro session
      '20260721_014028_6c574ce9': 'scout',    // SCOUT intro session
      '20260721_014054_43500b75': 'content',  // CONTENT intro session
      '20260721_014041_feee0e0f': 'chase',    // CHASE intro session
    };

    // Build agent status from live sessions + profile matching
    type Session = {
      id: string;
      source: string;
      title: string;
      started_at: number;
      ended_at: number | null;
      end_reason: string | null;
      message_count: number;
      tool_call_count: number;
      input_tokens: number;
      output_tokens: number;
      last_active: number;
      model: string;
    };
    const agentSessions: Record<string, Session[]> = {};
    for (const s of sessions) {
      // Try to match by session id prefix or title
      const title = (s.title || '').toLowerCase();
      let agentId = sessionToAgent[s.id];
      if (!agentId) {
        if (title.includes('jarvis') || title.includes('orchestrat')) agentId = 'jarvis';
        else if (title.includes('ops') || title.includes('operation')) agentId = 'ops';
        else if (title.includes('content') || title.includes('creative')) agentId = 'content';
        else if (title.includes('dev') || title.includes('cod') || title.includes('engineer')) agentId = 'dev';
        else if (title.includes('research') || title.includes('intellig') || title.includes('digest')) agentId = 'research';
        else if (title.includes('scout') || title.includes('opportunit') || title.includes('briefing')) agentId = 'scout';
        else if (title.includes('chase') || title.includes('finance') || title.includes('money')) agentId = 'chase';
        else if (title.includes('ace') || title.includes('academ')) agentId = 'ace';
      }
      if (agentId) {
        if (!agentSessions[agentId]) agentSessions[agentId] = [];
        agentSessions[agentId].push(s);
      }
    }

    // Build status for each known agent
    const agents = ['jarvis', 'ops', 'content', 'dev', 'research', 'scout', 'chase', 'ace'].map(
      (id) => {
        const all = agentSessions[id] || [];
        const latest = all[0]; // sessions are sorted by last_active desc
        const isLive = latest && latest.ended_at === null;
        return {
          id,
          status: isLive ? 'active' : all.length > 0 ? 'idle' : 'offline',
          lastActive: latest?.last_active || null,
          messageCount: all.reduce((sum: number, s: { message_count: number }) => sum + s.message_count, 0),
          toolCallCount: all.reduce((sum: number, s: { tool_call_count: number }) => sum + s.tool_call_count, 0),
          inputTokens: all.reduce((sum: number, s: { input_tokens: number }) => sum + s.input_tokens, 0),
          outputTokens: all.reduce((sum: number, s: { output_tokens: number }) => sum + s.output_tokens, 0),
          sessionCount: all.length,
          model: latest?.model || null,
        };
      },
    );

    // Cron jobs
    const cronJobs = sessions
      .filter((s: { source: string }) => s.source === 'cron')
      .map((s: { id: string; title: string; started_at: number; ended_at: number | null; end_reason: string | null; last_active: number }) => ({
        id: s.id,
        title: s.title,
        startedAt: s.started_at,
        endedAt: s.ended_at,
        endReason: s.end_reason,
        lastActive: s.last_active,
      }));

    return NextResponse.json({
      gateway: health,
      agents,
      cronJobs,
      totalSessions: sessions.length,
      liveSessions: liveSessions.length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'hermes_unreachable', detail: String(err) },
      { status: 502 },
    );
  }
}