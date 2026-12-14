# Jarvis HUB — Project Specification

**Project Root**: `/home/lobo/projects/jarvis-hud`  
**Last Updated**: 2026-08-10  
**Status**: Living document — updated as features are validated

---

## 🎯 Vision

A **lightweight, local-first wrapper** for **Hermes Agent** and **Obsidian Vault**, with:

- **Primary interaction**: Hermes native **voice streaming** (voice mode via WebSocket audio)
- **Fallback**: Text chat (always available)
- **Central visualization**: Lava Sphere (reactive to system state)
- **Knowledge access**: Obsidian graph (2D default, practical/clean), Mnemosyne memory tiers, Graphify codebase graph
- **Access**: SSH tunnel from client machine — no public exposure
- **Philosophy**: Fix broken → validate → next feature. One thing at a time.

---

## 🏗️ Architecture (Simplified)

```
jarvis-hud/
├── backend/                    # Node.js/Express (port 3001)
│   ├── server.js               # HTTP + WebSocket upgrade
│   ├── collectors/             # Data gatherers (mtime-cached)
│   │   ├── hermes.js           # Hermes state: memory, skills, sessions, cron, costs
│   │   ├── obsidian.js         # Vault graph: nodes=files, edges=wikilinks+folders
│   │   ├── system.js           # CPU, RAM, disk, load
│   │   └── memory.js           # Mnemosyne: working/episodic/semantic/persona
│   └── utils.js                # Shared helpers
├── frontend/                   # React + Vite + TS (port 5173)
│   ├── src/
│   │   ├── components/
│   │   │   ├── LavaSphere.tsx          # Three.js — central, reactive
│   │   │   ├── GraphPanel.tsx          # 2D/3D Obsidian graph (2D default)
│   │   │   ├── HermesTerminal.tsx      # Streaming terminal logs
│   │   │   ├── CommandInput.tsx        # Voice (primary) + text (fallback)
│   │   │   ├── SessionSelector.tsx     # Header dropdown
│   │   │   ├── MemoryPanel.tsx         # Mnemosyne tiers (read-only)
│   │   │   ├── ObservabilityPanel.tsx  # Token costs, health, agents
│   │   │   └── CronPanel.tsx           # Manage Hermes cron jobs
│   │   ├── hooks/                      # useHermesWs, useAudioStream, etc.
│   │   ├── services/                   # hermesApi, obsidianApi
│   │   ├── types/                      # Shared TS interfaces
│   │   └── styles/tokens.css           # Design tokens (CSS variables)
│   └── ...
├── shared/types.ts             # Shared TS types (if needed)
├── start.sh                    # Launch all services + verify Hermes
├── stop.sh                     # Stop backend/frontend
├── restart.sh                  # Restart all
└── SPEC.md                     # This file
```

---

## 🎨 Design Tokens (Single Source of Truth)

```css
/* frontend/src/styles/tokens.css */
:root {
  /* Core */
  --bg: #0a0a1a;
  --bg-elevated: #0f0f1f;
  --border: #1a1a4e;
  --fg: #c8c8e0;
  --fg-muted: #5a5a8a;

  /* Accent */
  --accent: #00e5ff;
  --accent-dim: #0088ff;
  --accent-glow: rgba(0, 229, 255, 0.15);

  /* States */
  --state-idle: var(--accent);
  --state-thinking: #ffab00;
  --state-speaking: #00e676;
  --state-listening: #ff1744;
  --state-tool: var(--accent);
  --state-error: #ff1744;

  /* Type */
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
  --text-xs: 10px; --text-sm: 12px; --text-base: 14px;
  --tracking-wide: 0.05em;

  /* Space */
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --radius: 4px;
}
```

**Rule**: No hardcoded values in components. All styling via tokens.

---

## 🧩 Features & Specifications (Prioritized)

### Phase 1: Foundation — MUST VALIDATE BEFORE PROCEEDING

#### 1.1 Separated Backend/Frontend
- Backend: `localhost:3001` (HTTP + WebSocket)
- Frontend: `localhost:5173` (Vite dev server)
- Single WebSocket for all real-time: terminal, graph updates, system metrics
- `start.sh`:
  - Verifies Hermes on port 8000 (starts if needed: `hermes dashboard --port 8000 --host 127.0.0.1`)
  - Launches backend + frontend
  - Waits for ready before exiting
- `stop.sh` / `restart.sh` manage processes cleanly

#### 1.2 Design Tokens + Base Styling
- All colors/fonts/spacing in `tokens.css`
- Single theme: **Hermes Teal** (official Nous palette) or **Neural Awakening** (cyan) — pick one, no toggle
- JetBrains Mono throughout

#### 1.3 Lava Sphere (Three.js / React Three Fiber)
- 200px diameter, 6 rings, GPU-instanced particles
- Reacts to `SystemState`: idle | thinking | speaking | listening | tool_use | error
- Voice streaming integration: receives FFT data → waveform visualization in sphere
- Status label **above** sphere (never overlapping)

#### 1.4 GraphPanel 2D (Default — Obsidian-like)
- `react-force-graph-2d` only (3D toggleable)
- Calm physics: velocityDecay 0.4, alphaDecay 0.02, alphaMin 0.001, cooldown 200 → freeze
- **No labels by default** — clean visualization
- Uniform cyan nodes (#00e5ff), subtle edges (#1a1a4e, width 0.5)
- Filters: fuzzy text, folder, tag, community, min connections
- Side drawer: click node → loads markdown via `/api/files/:path`
- Auto zoom-to-fit on load

#### 1.5 Session Selector + Header Status Pills
- Dropdown: [New Session] + [Recent 5] + [Search...]
- On select: switches Hermes session via WS RPC, reloads history
- Status pills (header): HERMES ●, OBSIDIAN ●, TTS ●, VOICE ● — green=active

#### 1.6 Footer Command Center
- **Primary**: Voice input (Hermes native streaming when available; push-to-talk as interim)
- **Fallback**: Text input + Enter to send
- Status indicator (right): animated dot + label
  - `STANDBY` | `THINKING` | `STREAMING` | `TOOL: <name>` | `LISTENING` | `ERROR`

---

### Phase 2: Memory & Observability (After Phase 1 Validated)

#### 2.1 Mnemosyne Memory Panel (Read-Only)
- Tabs: Working | Episodic | Semantic | Persona
- Paginated (20/page), searchable (FTS5 + vector hybrid)
- Backend collector queries Mnemosyne SQLite + vec_working

#### 2.2 Observability Panel (3 Tabs)
- **Token Costs**: sparklines (daily/weekly/monthly), by model/session/agent
- **System Health**: CPU/RAM/Disk charts, Hermes sessions/context, Obsidian vault stats
- **Agent Activity**: active session info; future: delegation tree

#### 2.3 Cron Job Management
- List jobs from `hermes cron list`
- Actions: Pause/Resume toggle, Run Now, Delete (2-click confirm)
- Backend maps to `hermes cron pause|resume|run|remove <id>`

---

### Phase 3: Voice & Multimodal (After Phase 2 Validated)

#### 3.1 Hermes Native Voice Streaming (PRIMARY)
- **Goal**: WebSocket audio streaming to Hermes (mic → Hermes → speaker)
- **Current interim**: Push-to-talk (MediaRecorder → Groq STT → Hermes → Edge TTS)
- **Requirements**:
  - Voice mode **ON by default** (primary interaction)
  - Low-latency streaming via Hermes `/api/ws` audio channel
  - TTS auto-plays responses (streaming chunks via Web Audio API)
  - State machine: `idle → listening → thinking → speaking → idle`
  - No echo (mic muted during TTS playback)
  - VAD (Silero) for auto-stop on silence (configurable)

#### 3.2 Basic Multimodal Input
- Paste/drop image → upload temp → Hermes vision gateway
- Drop file (PDF, code) → send as text context
- UI: thumbnail + "Attached" below input, click to remove

---

### Phase 4: Generic Agent Delegation (After Phase 3 Validated)

#### 4.1 Agent Panel (Agnostic)
- Config: `~/.jarvis-hud/agents.json`
```json
{
  "agents": [
    { "id": "fcc-pi", "name": "FCC Pi", "command": "fcc-pi", "args": [], "worktreeSupport": true },
    { "id": "codex", "name": "Codex CLI", "command": "codex", "args": ["exec"], "worktreeSupport": true },
    { "id": "claude", "name": "Claude Code", "command": "claude", "args": [], "worktreeSupport": true }
  ],
  "default": "fcc-pi"
}
```
- Panel: list active agent sessions, status (idle/planning/executing/waiting/done/error)
- "Delegate Task" modal: task description, context files, acceptance criteria, agent selector
- Spawns agent in isolated worktree (if supported), streams output to terminal panel

---

## 🔧 Technical Requirements

### Dependencies
- **Backend**: Node.js ≥18, Express, ws, chokidar, sqlite3
- **Frontend**: React 18+, TS, Vite, @react-three/fiber, three, react-force-graph-2d
- **Hermes Agent**: Installed separately, running on port 8000
- **Voice**: Groq API key (STT), Edge TTS (no key), Silero VAD (optional)

### Environment Variables
| Variable | Default | Description |
|----------|---------|-------------|
| `OBSIDIAN_VAULT_PATH` | `~/obsidian-vault` | Vault path |
| `HERMES_WS_URL` | `ws://localhost:8000` | Hermes WS |
| `HERMES_API_URL` | `http://localhost:8000` | Hermes REST |
| `HERMES_AUTH_TOKEN` | (auto) | Session token |
| `VOICE_VAD_ENABLED` | `false` | Silero VAD |
| `AGENTS_CONFIG_PATH` | `~/.jarvis-hud/agents.json` | Agent config |

### Vite Proxy (Critical for WS)
```typescript
// vite.config.ts
server: {
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:8000',
      ws: true,
      changeOrigin: true,
    },
  },
}
```

---

## 🚀 Start/Restart Commands

```bash
# From project root
./start.sh          # Starts backend (3001) + frontend (5173) + verifies Hermes (8000)
./stop.sh           # Stops backend + frontend (NOT Hermes)
./restart.sh        # Restarts backend + frontend
```

**SSH Tunnel (from Mac/client)**:
```bash
# ~/.ssh/config
Host hermes-vps
    HostName <VPS_IP>
    User lobo
    LocalForward 5173 127.0.0.1:5173
    LocalForward 3001 127.0.0.1:3001
    LocalForward 8000 127.0.0.1:8000

# Connect
ssh hermes-vps

# Access on Mac:
# Jarvis Hub:      http://localhost:5173
# Obsidian Graph:  http://localhost:3001/api/graph
# Hermes Dashboard: http://localhost:8000
```

---

## ✅ Validation Protocol

**Each feature must be validated before next begins:**

1. Agent implements feature to spec
2. Demonstrates live (screen share/recording)
3. Provides short video/GIF showing:
   - Feature in action
   - User interactions
   - Expected state changes
4. User confirms: "Feature [X] validated; proceed to next."

**Examples**:
- Lava Sphere: show state transitions during voice → listening → thinking → speaking
- GraphPanel: filter, click node → drawer opens file, 2D/3D toggle
- Voice: push-to-talk → STT → Hermes → TTS with visualizer sync
- Cron: pause/resume/run/delete via UI, verify in `hermes cron list`

---

## 🚫 Non-Goals (Explicit)

- Event-driven architecture (simple WS only)
- Docker/containers (SSH tunnel + direct processes)
- Multi-user collaboration
- Theme switching (one theme done well)
- Plugin system, MCP Hub, time-travel debugging, AI suggestions — all **future**

---

## 📝 Key Files Reference

| File | Purpose |
|------|---------|
| `src/hooks/useHermesWs.ts` | WS connection, auto-reconnect, heartbeat, session resume |
| `src/hooks/useHermesStream.ts` | Stream events (delta, tool.*, turn.*) — filters thinking |
| `src/hooks/useAudioStream.ts` | Voice: push-to-talk (interim) → native streaming (target) |
| `src/services/hermesApi.ts` | WS JSON-RPC + REST fallback |
| `src/components/LavaSphere.tsx` | Three.js sphere, 6 rings, particles, FFT reactivity |
| `src/components/GraphPanel.tsx` | 2D/3D graph, filters, side drawer |
| `src/components/CommandInput.tsx` | Voice (primary) + text (fallback) input |
| `backend/collectors/*.js` | mtime-cached data gatherers |
| `server.js` | Express API (graph, files, system) |
| `vite.config.ts` | Proxy for `/api` + WS to Hermes (8000) |

---

## 🔐 Security

- All services bind `127.0.0.1` only
- No secrets in code; auth token via Hermes session
- WS origin validation (`localhost:5173`)
- File uploads: safe extensions only, auto-cleanup

---

*End of SPEC.md — update as features are validated.*