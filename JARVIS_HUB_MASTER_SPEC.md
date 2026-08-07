# Jarvis Hub - Master Specification Document

**Project**: Jarvis Hub  
**Repository**: `/home/lobo/projects/jarvis-hud`  
**Branch (Last Working)**: `master` (commit `af2eb0c`)  
**Branch (Spec-Driven)**: `spec-driven`  
**Date Consolidated**: 2026-08-07  
**Status**: Documenting complete specification from inception to current state

---

## 🎯 Project Vision

A **local-first, minimalist sci-fi HUD dashboard** that serves as a visual wrapper for two systems:

1. **Hermes Agent** (port 8000) — WebSocket terminal, voice streaming, session management
2. **Obsidian Vault** (Local REST API) — Knowledge graph visualization, document access

### Design Philosophy

- **Lava Sphere** as the **central focal point** — reactive to system state (idle/thinking/speaking/listening/tool_use/error)
- **System Resources** (CPU, RAM, Disk) as **secondary focus** — always visible below Lava Sphere
- **Terminal/Chat** and **Obsidian Graph** are **discrete and enableable** — hidden by default, toggled on demand
- **Monospace typography** (JetBrains Mono throughout)
- **Dark theme** (#0a0a1a background, cyan #00e5ff accent)
- **No glassmorphism** — clean borders only

### Core Experience

Single-screen dashboard, local-first, accessed via SSH tunnels from Mac to VPS — no public exposure.

---

## 📐 Layout Specification

### 3-Panel Grid (Collapsed by Default)

```
┌─────────────────────────────────────────────────────────────┐
│                    CENTER PANEL (100%)                      │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   🔴 Lava Sphere                    │   │
│  │              (State: STANDBY/THINKING/...)          │   │
│  └─────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐          │   │
│  │  │   CPU    │  │   RAM    │  │  DISK    │          │   │
│  │  │  ████░░  │  │  ██████░ │  │ ████████ │          │   │
│  │  │  45%     │  │  62%     │  │  78%     │          │   │
│  │  └──────────┘  └──────────┘  └──────────┘          │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘

LEFT PANEL (Terminal + Chat)    │    RIGHT PANEL (Obsidian Graph)
[Collapsed - Hotkey: T]         │    [Collapsed - Hotkey: G]
▶ Expand                        │    Expand ◀
```

### Default State on Startup

| Panel | State | Hotkey |
|-------|-------|--------|
| **Center** | **Always visible, 100% width** | — |
| **Left (Terminal/Chat)** | Collapsed | `T` |
| **Right (Obsidian Graph)** | Collapsed | `G` |

### Header (Minimal, Persistent)

| Position | Content |
|----------|---------|
| **Left** | "JARVIS HUB" branding |
| **Center** | Session Selector (prominent dropdown) |
| **Right** | Feature Status Pills (HERMES/OBSIDIAN/TTS/VOICE) + System State Badge |

### Collapsible Panels

| Panel | Default | Hotkey | Mechanism | Persistence |
|-------|---------|--------|-----------|-------------|
| **Left (Terminal/Chat)** | Collapsed | `T` | Edge button + keyboard | localStorage |
| **Right (Obsidian Graph)** | Collapsed | `G` | Edge button + keyboard | localStorage |
| **Center** | — | — | **Always full width** — primary focus | — |

---

## 🔧 Core Features (Detailed)

### 1. Hermes Terminal / Chat (Left Panel — Collapsed by Default)

- **Connection**: WebSocket to `/api/ws` (JSON-RPC 2.0)
- **Default State**: **Collapsed** — expanded via hotkey `T` or edge button
- **Flow**: `gateway.ready` → `session.create` / `session.resume` → `prompt.submit`
- **Display**:
  - **Only final assistant responses** — NO thinking, NO tool calls in terminal
  - Streaming text shown live as tokens arrive
  - Tool invocations shown as status updates only
- **Auto-scroll** to bottom on new content
- **Connection status** indicator (green/red)
- **Voice input** is the **primary interaction mode** — text input secondary

### 2. Command Input (Left Panel — Bottom)

- **Text input** + SEND button
- **Voice button** (mic icon) — starts push-to-talk recording
- **TTS toggle** — enables/disables audio responses
- **Slash commands blocked** (reserved for future)
- **Enter** to send, **Shift+Enter** for newline

### 3. Lava Sphere (Center Panel — Primary Visual)

**Source**: uiverse.io/andrew-manzyk/young-walrus-64 (adapted)

| State | Ring Color | Core Color | Label | Animation Speed |
|-------|------------|------------|-------|-----------------|
| `idle` | cyan #00e5ff | blue #0088ff | STANDBY | Slow (8s) |
| `thinking` | amber #ffab00 | orange #ff6d00 | THINKING | Medium (4s) |
| `speaking` | green #00e676 | green #00c853 | RESPONDING | Medium (4s) |
| `listening` | cyan #00e5ff | cyan #00e5ff | LISTENING | Fast (2s) |
| `tool_use` | cyan #00e5ff | blue #0099ff | TOOL | Medium (4s) |
| `error` | red #ff1744 | red #d50000 | ERROR | Fast (2s) |

- **Status label** positioned ABOVE sphere (never overlapping)
- **Large, dominant** visual element — center of attention

### 4. System Resources (Center Panel — Below Lava Sphere)

- **Real-time polling** (5s interval via `/api/system/resources`)
- **Three radial gauges**: CPU, RAM, Disk
- **Color coding**:
  - Green: < 70%
  - Amber: 70–85%
  - Red: > 85%
- **Horizontal bars** below gauges for detail values
- **Technological aesthetic** matching HUD theme

### 5. Obsidian Graph (Right Panel — Collapsed by Default)

**Reference Implementation**: `obsidian-html` project (uses `force-graph`)

#### Default State
- **Collapsed** — expanded via hotkey `G` or edge button
- **Discrete** — only shown when user explicitly requests

#### 2D View (DEFAULT — Match Obsidian Interactive Graph View Exactly)

- **Calm, stable physics** — nodes settle and stay put
- **No labels** by default (clean visualization)
- **Uniform cyan nodes** (#00e5ff)
- **Node size** proportional to connection count (degree)
- **Subtle edges** (#1a1a4e, width 0.4)
- **Auto-center on load**: `zoomToFit(600, 0.8)`
- **Pan/zoom working**: mouse wheel + drag
- **No directional particles** — calmer

#### 3D View (Toggleable)

- **Navigation controls** visible (zoom/rotate buttons)
- **Auto-center on load**
- **Reduced physics aggression**

#### Filters (Header Bar)

| Filter | Type | Behavior |
|--------|------|----------|
| **Text** | Fuzzy search | Filters nodes by name (substring sequence) |
| **Folder** | Dropdown | Filter by folder path |
| **Tag** | Dropdown | Filter by #tag |
| **Community** | Dropdown | Filter by community cluster |
| **Min Connections** | Number input | Filter by degree |

#### Click Interaction

1. **Click node** → center on it (animated) + highlight connections
2. **Open drawer** (slide-in from right, 300ms ease-in-out)
3. **Drawer loads** markdown content via `/api/files/{path}`
4. **Close**: Escape key or overlay click

### 6. Session Management

- **Session Selector** in header (dropdown with search)
- **List existing sessions** from Hermes (`session.list`)
- **Create new session** option (triggers `session.create { cols: 80 }`)
- **Persist last session** in localStorage (`jarvis-hud-last-session`)
- **Load last session on startup** (auto-resume)
- **Switch sessions** without page reload (WS reconnect)
- **Session context** preserved — conversation history loads on switch

### 7. Voice System (DEFAULT MODE — Always On)

- **ON by default** — voice is the primary interaction method
- **Low-latency streaming** via Hermes native voice pipeline (WebSocket audio)
- **Recording**: MediaRecorder → webm/opus (push-to-talk)
- **Transcription**: Hermes `/api/audio/transcribe` (Groq STT) — fallback for non-streaming
- **TTS**: Hermes `/api/audio/speak` (Edge TTS provider)
- **Audio playback**: HTMLAudioElement
- **State machine**: `idle` → `listening` → `thinking` → `speaking` → `idle`
- **TTS enabled by default** — responses play audio automatically
- **Push-to-talk button** in command input (mic icon) — hold to speak, release to send

### 8. Feature Status Indicators (Header Pills)

Four pills in header showing system capabilities:

| Pill | Green/Cyan | Red/Gray | Meaning | Default |
|------|------------|----------|---------|---------|
| **HERMES** | Connected | Disconnected | WS status | — |
| **OBSIDIAN** | Linked | Offline | Graph API reachable | — |
| **TTS** | Enabled | Disabled | Audio responses | **ON** |
| **VOICE** | Active | Inactive | Voice mode | **ON** |

- TTS and Voice pills show **enabled by default** (green/cyan)
- Click to toggle (but voice stays primary)

---

## 🎨 Visual Design System

### Color Palette (CSS Variables)

```css
--bg-primary: #0a0a1a        /* Main background */
--bg-surface: #0d0d2b        /* Panels, cards, drawer */
--border: #1a1a4e            /* Borders, dividers, subtle edges */
--text-primary: #c8c8e0      /* Main text */
--text-muted: #5a5a8a        /* Secondary text, labels, placeholders */
--accent-cyan: #00e5ff       /* Primary accent, nodes, highlights */
--accent-amber: #ffab00      /* Warning, thinking state */
--accent-green: #00e676      /* Success, speaking state */
--accent-red: #ff1744        /* Error, recording */
```

### Typography

- **Font**: JetBrains Mono (monospace throughout)
- **Fallbacks**: 'Fira Code', 'Cascadia Code', 'Consolas', monospace
- **Sizes**: 8px–14px (compact, technical)
- **Tracking**: Wide (0.2–0.3em) for headers/labels

### Spacing

- **Base unit**: 4px
- **Compact**: minimal padding (py-1, py-2)
- **No glassmorphism** — clean borders only

### Animations

| Animation | Duration | Easing | Usage |
|-----------|----------|--------|-------|
| Pulse glow | 2s | ease-in-out | Active state indicators |
| Slide-in | 300ms | ease-in-out | Drawer open/close |
| Lava sphere rotation | 2s/8s | linear | Continuous |
| UI transitions | 200–300ms | ease | Panel collapse, hover |

---

## 🔌 Technical Architecture

### Frontend Stack

- **React 19** + **Vite 8** + **TypeScript**
- **Tailwind 4** (CSS-first, `@theme` config)
- **react-force-graph-2d** + **react-force-graph-3d**
- **No external state libs** — React hooks only

### Backend (Local API Server)

- **Node.js/Express** (`server.js`) on port 3001
- **Endpoints**:
  - `GET /api/system/resources` — CPU, RAM, Disk
  - `GET /api/graph` — Obsidian graph (nodes + links)
  - `GET /api/files/:path` — Markdown file content
- **Vault path**: `/home/lobo/obsidian-vault` (configurable via env)

### Vite Proxy Configuration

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

### Hermes Integration

- **WebSocket**: `ws://localhost:8000/api/ws?token=...` (JSON-RPC 2.0)
- **Auth**: Token from `__HERMES_SESSION_TOKEN__` in dashboard HTML
- **Session RPCs**: `session.create`, `session.resume`, `session.list`, `prompt.submit`
- **Auto-reconnect**: Exponential backoff (1s–30s) + heartbeat (25s)

### State Management

- **React hooks** for all local state
- **localStorage** for persistence:
  - `jarvis-hud-panel-state` — left/right collapsed state
  - `jarvis-hud-last-session` — last session ID
- **No Redux/Zustand** — keep it simple

---

## 📦 Project Structure (at base commit `af2eb0c`)

```
jarvis-hud/
├── start.sh              # Start all services
├── stop.sh               # Stop services
├── restart.sh            # Restart all services
├── server.js             # Obsidian Graph API server (port 3001)
├── src/
│   ├── components/
│   │   ├── Dashboard.tsx         # Main layout, 3-panel grid
│   │   ├── GraphPanel.tsx        # Obsidian graph (2D/3D, drawer, filters)
│   │   ├── HermesTerminal.tsx    # Terminal display
│   │   ├── CommandInput.tsx      # Input + voice buttons
│   │   ├── CommandCenter.tsx     # Lava sphere wrapper
│   │   ├── LavaSphere.tsx        # Reactive sphere
│   │   ├── SessionSelector.tsx   # Session dropdown
│   │   └── JarvisCore.tsx        # Center panel
│   ├── hooks/
│   │   ├── useHermesWs.ts        # WS connection + session mgmt
│   │   ├── useHermesStream.ts    # Stream state (filters thinking)
│   │   ├── useAudioStream.ts     # Voice + TTS
│   │   └── useObsidianGraph.ts   # Graph data fetching
│   ├── services/
│   │   ├── hermesApi.ts          # REST helpers (token fetch)
│   │   └── obsidianApi.ts        # Graph/files API client
│   ├── types/index.ts            # TypeScript types
│   ├── index.css                 # Design tokens + animations
│   └── main.tsx                  # Entry point
├── package.json
├── vite.config.ts
└── tsconfig.json
```

---

## 📋 Implementation History & Phases

### Phase 1: Foundation ✅ (Complete at base commit `af2eb0c`)

| Feature | Status |
|---------|--------|
| Project setup (React, Vite, Tailwind, TS) | ✅ |
| Hermes WebSocket connection | ✅ |
| Basic 3-panel layout | ✅ |
| Session selector | ✅ |
| Lava Sphere integration | ✅ |
| Basic Obsidian Graph (2D/3D) | ✅ |
| Command input + terminal | ✅ |
| Voice recording + transcription | ✅ |
| TTS playback | ✅ |
| Slash command blocking | ✅ |
| TTS enabled by default | ✅ |

### Phase 2: GraphPanel Perfection 🔴 (Current Priority)

| Task | Status |
|------|--------|
| Simplify GraphPanel to match Obsidian exactly | ⬜ |
| Remove color-by-folder complexity | ⬜ |
| Ensure nodes render as simple cyan circles | ⬜ |
| Ensure edges visible but subtle | ⬜ |
| Fix ResizeObserver sizing (fit panel exactly) | ⬜ |
| Fix pan/zoom interactions | ⬜ |
| Fix click → center + highlight + drawer | ⬜ |
| Ensure drawer loads markdown content | ⬜ |
| Filters: text, folder, tag (keep simple) | ⬜ |
| Fix 401 auth errors (fetch token before API calls) | ⬜ |

### Phase 3: UI Polish 🟡 (Planned)

| Task | Status |
|------|--------|
| Collapsible panels (T/G hotkeys + edge buttons) | ⬜ |
| System resources display (real-time polling) | ⬜ |
| Session persistence (localStorage load on startup) | ⬜ |
| Feature status pills in header | ⬜ |
| System state badge | ⬜ |

### Phase 4: Voice & UX 🟢 (Planned)

| Task | Status |
|------|--------|
| Voice mode **ON by default** (primary interaction) | ⬜ |
| Low-latency WebSocket audio streaming via Hermes | ⬜ |
| TTS works reliably (auto-play responses) | ⬜ |
| State transitions smooth (idle→listening→thinking→speaking→idle) | ⬜ |
| No "stuck in responding" bugs | ⬜ |
| Push-to-talk button (hold to speak, release to send) | ⬜ |

### Phase 5: Nice to Have 🔵 (Future)

- [ ] 3D graph polish
- [ ] Community detection coloring
- [ ] Graph search improvements
- [ ] Keyboard shortcuts help overlay
- [ ] README with start/restart commands

---

## 🚀 Start/Restart Commands

```bash
# Start all services (from project root)
./start.sh

# Or manually:
# Terminal 1: Hermes backend
hermes serve --port 8000 --host 127.0.0.1

# Terminal 2: Local API server
cd /home/lobo/projects/jarvis-hud && node server.js

# Terminal 3: Frontend dev server
cd /home/lobo/projects/jarvis-hud && npm run dev

# Restart everything
./restart.sh
```

### SSH Tunnel Access (from Mac)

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
```

**Access URLs on Mac**:
- **Jarvis Hub**: http://localhost:5173
- **Obsidian Graph API**: http://localhost:3001/api/graph
- **Hermes Dashboard**: http://localhost:8000

---

## ⚙️ Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OBSIDIAN_VAULT_PATH` | `~/obsidian-vault` | Path to Obsidian vault |
| `HERMES_WS_URL` | `ws://localhost:8000` | Hermes WebSocket URL |
| `HERMES_API_URL` | `http://localhost:8000` | Hermes REST API URL |
| `HERMES_AUTH_TOKEN` | (from dashboard) | Hermes session token |

### Hermes Config (`~/.hermes/config.yaml`)

```yaml
streaming:
  enabled: true
  transport: auto
```

---

## 🔐 Security

- All services bind to `127.0.0.1` only (no public exposure)
- Access via SSH tunnels from Mac
- Hermes auth token via query param (`?token=...`)
- No credentials in code (uses Hermes session token)

---

## 📝 Key Technical Files

| File | Purpose |
|------|---------|
| `src/hooks/useHermesWs.ts` | WebSocket connection with auto-reconnect, heartbeat, session resume |
| `src/hooks/useHermesStream.ts` | Streaming events (message.delta, tool.*, turn.*) — filters thinking |
| `src/hooks/useAudioStream.ts` | Push-to-talk (MediaRecorder + REST STT/TTS) |
| `src/services/hermesApi.ts` | WebSocket JSON-RPC + REST fallback |
| `src/components/JarvisCore.tsx` | 200px SVG with 6 rings, particles, states |
| `src/components/HermesTerminal.tsx` | Terminal logs with streaming text |
| `src/components/GraphPanel.tsx` | react-force-graph-2d/3d visualization |
| `server.js` | Express server for Obsidian Graph API |

---

## 🎯 Next Session Goal

**Start from commit `af2eb0c` on `master` branch**, create branch `spec-driven`, and implement **Phase 2** (GraphPanel perfection) + **Phase 3** (UI Polish) using `fcc-pi` with this spec as reference.

**Golden Rule**: Do NOT add features not in this spec. Keep it focused and incremental. One thing at a time, verify build after each.

---

## 📚 Reference Materials

### Conversations (Key Sessions)
- `20260805_022205_5e5b48a7` — Initial project kickoff, SPEC.md creation
- `20260806_191213_d7bf20f5` — Continue implementation per specs
- `20260807_...` — Rollback to master, create this master document

### External References
- **Obsidian HTML** — Graph view implementation reference
- **uiverse.io/andrew-manzyk/young-walrus-64** — Lava Sphere animation
- **Hermes Agent** — Backend API (WebSocket + REST)
- **react-force-graph-2d/3d** — Graph visualization library

---

*This document consolidates all project context from inception (2026-08-03) through current state (2026-08-07). It serves as the single source of truth for specifications, requirements, and implementation guidance.*