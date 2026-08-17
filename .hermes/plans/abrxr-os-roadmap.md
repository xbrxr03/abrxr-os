# @abrxr OS — Full Roadmap

## Vision
A FounderOS-style command center for Abrar's 8-agent Hermes multiplex. Every page does something real. Live data from the gateway. No dead ends. Brain graph is the knowledge center — vault at the core, agents orbiting it.

**FounderOS reference has:**
- G-Brain radar: 3 concentric rings (brain-store dots, embedding diamonds, supabase dots) + health gauge + doctor search modal
- Knowledge graph below the radar
- Pillar radar (spider chart) for department health
- Live data layer connections (gbrain CLI, brain-store, ZeroEntropy, Supabase)
- BrainDump capture (type/talk/drop docs)
- Cluster labels around each ring

**Our @abrxr OS must match this aesthetic** — not copy it feature-for-feature (we don't have Supabase or Attio), but match the visual language: concentric rings with distinct dot shapes per layer, health gauge at center, labeled rings, and the knowledge graph below.

---

## Phase 0 — DONE ✅
- [x] Knowledge Vault at center (dot cluster)
- [x] SOP tasks removed as ring → subtitles on agents
- [x] JARVIS demoted to regular agent node (tier:lead)
- [x] Ring spacing fixed (4 rings, no overlap)
- [x] Live Hermes data on home page
- [x] Real connector health checks
- [x] Duplicate tool nodes removed
- [x] Agent subtitles with SOP tasks

---

## Phase 1 — Sidebar + Navigation Reorg
**Goal:** 8 useful routes, no dead ends. Every click goes somewhere real.

### Changes
- **Cut dead routes:** Comms, Funnel, Workflows, Social, Content, Finances, Reference Model, Personas (8 pages)
- **Keep 8 routes:**
  1. Home `/`
  2. Agents `/agents`
  3. G-Brain `/brain`
  4. Tasks `/tasks`
  5. Skills `/skills`
  6. Connections `/integrations`
  7. Cron `/cron`
  8. Settings `/settings`
- Update `lib/nav.ts` — consolidate into 3 groups: Operate (Home), Operate (Agents, G-Brain, Tasks, Skills, Cron, Connections), System (Settings)
- Update sidebar component
- Remove/redirect dead route pages
- Update command palette shortcuts

### Milestone
- Sidebar shows exactly 8 routes, correctly grouped
- All 8 pages render without 404
- Dead routes redirect to home
- Command palette (1-9) matches sidebar order

---

## Phase 2 — Brain Graph Redesign: 4-Ring Interactive Command Center
**Goal:** Transform the brain graph from a visualization into a command center. 4 concentric rings where each ring drills down with the same organic expansion animation the focus-tree already uses.

### Ring Structure (inner → outer)
- **Ring 0 — Knowledge Vault** (center): dot cluster, click to expand memory constellation
- **Ring 1 — Categories** (departments): tight radius, close to vault. Orchestrator, Operations, Creative, Engineering, etc.
- **Ring 2 — Agents**: branch from their category. Each agent shows name + SOP subtitle
- **Ring 3 — Action nodes**: 4 nodes per agent (Overview, Skills, Crons, Services) — only appear when an agent is selected/focused

### Interaction Flow
1. **Default view** — vault center → categories → agents
2. **Click an agent** — graph focuses, agent expands, 4 action nodes appear around it
3. **Click an action (e.g. "Skills")** — other action nodes push outward, Skills list fans out from that node
4. **Click away or click agent again** — collapses back to previous view

### Action Node Contents
- **Overview**: task checklist with state markers (planned, ongoing, done, blocked). No chat box — overkill.
- **Skills**: dropdown list of skills that agent uses (all skills are universal, filtered per agent)
- **Crons**: dropdown list of cron jobs assigned to that agent, organized
- **Services**: workflow tools for that agent (e.g., SCOUT → applypilot, CONTENT → opendesign)

### Visual Design
- Categories ring stays close to vault (tighter radius like 65 instead of 85)
- Action nodes feel like the natural ring expansion, not modal/popups
- Expansion uses existing focus-tree animation system (smooth push-out)
- Each action node gets a distinct icon: Overview (eye), Skills (sparkles), Crons (clock), Services (plug)
- List items fan out from the clicked action node, pushing other content

### Ring Radii (tentative)
- Ring 0: 0 (vault center)
- Ring 1: 65 (categories — closer to vault)
- Ring 2: 145 (agents)
- Ring 3: 230 (action nodes — only visible on focus)
- Ring 4: 310+ (expanded list items — only visible on drill-down)

### Milestone
- Clicking an agent shows 4 action nodes around it
- Clicking an action node expands list items, pushing other nodes outward
- Each list item is clickable (Overview shows task checklist, etc.)
- Animation feels like natural ring-to-ring zoom, not a popup
- Categories ring is visibly closer to vault

---

## Phase 3 — Brain Page Layout (FounderOS Style)
**Goal:** The /brain page layout matches FounderOS — knowledge core + knowledge graph + pillar radar.

### Changes
The current /brain page only has the knowledge graph. Add the full FounderOS layout:

**Row 1: Knowledge Core + Pillar Radar (50/50 grid)**
- Left: Pillar Radar (spider chart showing department health, agent coverage, run activity)
- Right: The BrainViz (from Phase 2) with doctor/search modal

**Row 2: Knowledge Graph (full width)**
- The existing knowledge graph stays as-is (vault center, agents, services)

**BrainDump capture:**
- Input field in the page header for typing/talking/dropping documents
- Posts to a knowledge endpoint (stub first pass)

### Milestone
- /brain has the 50/50 grid: Pillar Radar + BrainViz
- Knowledge graph below full width
- BrainDump input in header
- All 3 sections render with live data

---

## Phase 4 — Agents Page: Live Roster
**Goal:** Replace seeded data cards with live Hermes session data.

### Changes
- Fetch from `/api/hermes/status` on page load + 30s polling
- Each agent card shows: name, SOP subtitle, status badge (active/idle/offline), message count, last active time
- Click agent → detail drawer with:
  - Current session info (from `/api/sessions`)
  - Recent runs (from Hermes profiles)
  - Assigned crons (from `/api/hermes/status`)
  - Skills list (from filesystem scan)
- Org chart link stays but shows live data

### Milestone
- /agents fetches live data from Hermes gateway
- Each card shows real status
- Click opens detail drawer
- 30s auto-refresh

---

## Phase 5 — Tasks Page: Cron Dashboard
**Goal:** Replace placeholder with real Hermes cron jobs viewer.

### Changes
- Fetch all cron jobs from Hermes profiles
- Table view: job name, agent, schedule, last run, status, delivery channel
- Group by agent (collapsible sections)
- Click row → expand detail: full schedule, last output, delivery target
- Filter by status (active/paused) and agent
- Read-only first pass — pause/resume buttons show but don't act yet

### Milestone
- /tasks renders table of all 94 cron jobs
- Grouped by agent
- Expandable detail per job
- Status badges (active/paused)

---

## Phase 6 — Skills Page: Cross-Profile Browser
**Goal:** Browse all skills across all 8 agent profiles.

### Changes
- Scan `~/.hermes/profiles/*/skills/*/SKILL.md`
- Card grid: skill name, category, agent profile, description
- Filter by agent or category
- Click skill → rendered SKILL.md content
- Search bar for skill name/description
- Link to agent page from each skill

### Milestone
- /skills lists all skills across profiles
- Search/filter works
- Click → rendered skill detail

---

## Phase 7 — Connections Page: Health Dashboard
**Goal:** Live connector health dashboard with real status.

### Changes
- Use existing `allConnectorStatuses()` — already works
- 5 connector cards: Gateway, Telegram, Memory, Skills, Cron
- Each card: name, status badge (connected/available/offline), response time, last check
- Auto-refresh every 30s
- Click → detail with config summary

### Milestone
- /integrations shows 5 connector cards with live health
- Status badges are real
- Auto-refresh works

---

## Phase 8 — Cron Page: Job Management
**Goal:** Dedicated cron management page.

### Changes
- Same data as Phase 5 but with management controls
- Pause/resume jobs via Hermes API
- Create new job (stub form)
- View last output per job
- Schedule type badges (interval, cron, one-shot)
- Delivery channel info

### Milestone
- /cron renders full management dashboard
- Pause/resume buttons functional (or clearly stubbed)
- Schedule type badges

---

## Phase 9 — Settings Page
**Goal:** Theme switcher + system info.

### Changes
- Theme picker (5 themes: mono, dark, hermes, light, day) — already exists, move here
- System info card: Hermes version, gateway URL, profiles count, DB size, uptime
- Quick links to docs

### Milestone
- /settings renders with theme picker
- System info shows real data

---

## Phase 10 — Home Page Polish
**Goal:** Single pane of glass dashboard.

### Changes
- LivePulseRow: systems, agents live, communications, G-brain health (already works)
- Add: recent cron runs (last 5 across all agents)
- Add: quick action buttons (trigger cron, open agent chat)
- ConnectionStrip: live connector status (already works)
- Verify 30s refresh on all data blocks
- Remove any "never run" or placeholder text

### Milestone
- Home page shows 4+ live data blocks
- All refresh automatically
- No placeholder text

---

## Phase 11 — Brain Graph Polish
**Goal:** Production-quality knowledge graph interactions.

### Changes
- Click vault center → expand memory constellation (already works)
- Agent node click → fly to agent, show detail card with SOP + session info
- Hover edges → highlight agent↔vault reads/writes connection
- Service nodes → show cron schedule or skill description on hover
- Legend: Knowledge Vault, Department, Agent, Service
- Subtitle labels render cleanly at all zoom levels
- Directory panel: shows filtered agent/service list matching graph selection

### Milestone
- All clicks produce meaningful detail
- No overlapping labels at default zoom
- Hover highlights work
- Expanded vault shows real memory entries