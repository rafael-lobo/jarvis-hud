# Jarvis Hub - Specification Document

**Base Commit**: `af2eb0c` - "Fix: block slash commands, TTS enabled by default"  
**Date**: 2026-08-06  
**Status**: Last known working version before feature creep broke everything

---

## 🎯 Vision

A **local-first, minimalist sci-fi HUD dashboard** that connects to:
- **Hermes Agent** (port 8000) - WebSocket terminal, voice streaming
- **Obsidian Vault** (Local REST API) - Graph visualization, document access

**Design Philosophy**: 
- Lava Sphere as **central focal point** (reactive to system state)
- Everything else **subtle/discrete but accessible**
- Terminal + Command Input on left, Graph on right
- Monospace (JetBrains Mono), dark theme #0a0a1a, cyan accent #00e5ff

---

## 📐 Layout Specification

### 3-Panel Grid (1fr / 3fr / 1fr)
```
┌─────────────────┬─────────────────────┬─────────────────┐
│   LEFT PANEL    │    CENTER PANEL     │  RIGHT PANEL    │
│  (Collapsible)  │  (Lava Sphere +     │  (Collapsible)  │
│                 │   System Resources) │                 │
│ ┌─────────────┐ │                     │ ┌─────────────┐ │
│ │  Terminal   │ │      🔴 Lava        │ │  Obsidian   │ │
│ │  (logs)     │ │      Sphere         │ │  Graph      │ │
│ ├─────────────┤ │                     │ │  (2D/3D)    │ │
│ │ Command In  │ │  ┌──────────────┐   │ │  + Filters  │ │
│ │ + Voice     │ │  │System Resources│   │ │  + Drawer   │ │
│ └─────────────┘ │  └──────────────┘   │ └─────────────┘ │
└─────────────────┴─────────────────────┴─────────────────┘
```

### Header (Minimal)
- **Left**: "JARVIS HUB" branding
- **Center**: Session Selector (prominent)
- **Right**: Feature Status Pills (HERMES/OBSIDIAN/TTS/VOICE) + System State Badge

### Collapsible Panels
- **Left**: Hotkey `T` + edge button
- **Right**: Hotkey `G` + edge button  
- **Persisted**: localStorage
- **Center expands** when sides collapsed

---

## 🔧 Core Features

### 1. Hermes Terminal (Left Panel - Top)
- **WebSocket connection** to `/api/ws` (JSON-RPC)
- **Events handled**: `gateway.ready` → `session.create` → `prompt.submit`
- **Display**: Only final responses (NO thinking, NO tool calls in terminal)
- **Streaming text** shown as it arrives
- **Auto-scroll** to bottom
- **Connection status** indicator

### 2. Command Input (Left Panel - Bottom)
- **Text input** + SEND button
- **Voice button** (mic) - starts recording
- **TTS toggle** - enables/disables audio responses
- **Slash commands blocked** (feature for later)
- **Enter** to send, **Shift+Enter** for newline

### 3. Lava Sphere (Center - Primary Focus)
- **Reactive visualizer** from uiverse.io/andrew-manzyk/young-walrus-64
- **State mapping** (color + speed):
  - `idle`: cyan→blue, slow (8s)
  - `thinking`: amber→orange, medium (4s)
  - `speaking`: green→green, medium (4s)
  - `listening`: cyan→blue, fast (2s)
  - `tool_use`: cyan→blue, medium (4s)
  - `error`: red→red, fast (2s)
- **Status label** ABOVE sphere (not overlapping)
- **Large**, dominant visual element

### 4. System Resources (Center - Below Lava Sphere)
- **Real-time** (polling 5s via `/api/system/resources`)
- **Three radial gauges**: CPU, RAM, Disk
- **Color-coded**: green <70%, amber 70-85%, red >85%
- **Horizontal bars** below gauges for detail
- **Technological aesthetic** matching HUD

### 5. Obsidian Graph (Right Panel)
**Reference**: obsidian-html project (uses force-graph)

#### 2D View (DEFAULT - matching Obsidian Interactive Graph View)
- **Calm physics**: stable nodes, minimal drift
- **No labels** by default
- **Uniform cyan nodes** (#00e5ff)
- **Node size** by connection count
- **Subtle edges** (#1a1a4e, 0.4 width)
- **Auto-center** on load (`zoomToFit(600, 0.8)`)
- **Pan/zoom** working (mouse wheel + drag)

#### 3D View (Toggleable)
- **Navigation controls** visible
- **Auto-center** on load
- **Reduced physics** aggression

#### Filters (Header)
- **Text fuzzy search** - filter nodes by name
- **Folder dropdown** - filter by folder path
- **Tag dropdown** - filter by #tag
- **Community dropdown** - filter by community
- **Min connections** - filter by degree

#### Click Interaction
- **Click node** → center on it + highlight connections
- **Open drawer** (slide-in from right) with markdown content
- **Drawer loads** via `/api/files/{path}`
- **Escape** or overlay click to close

### 6. Session Management
- **Session Selector** in header (dropdown)
- **List existing sessions** from Hermes
- **Create new session** option
- **Persist last session** in localStorage
- **Load last session** on startup
- **Switch sessions** without page reload

### 7. Voice System
- **OFF by default** (user enables via button)
- **Recording**: MediaRecorder → webm/opus
- **Transcription**: Hermes `/api/audio/transcribe`
- **TTS**: Hermes `/api/audio/speak` (edge provider)
- **Audio playback** via HTMLAudioElement
- **State management**: idle → listening → thinking → speaking → idle
- **TTS enabled by default** (responses play audio when voice mode ON)

### 8. Feature Status Indicators
Four pills in header:
- **HERMES**: green/red (connected/disconnected)
- **OBSIDIAN**: cyan/red (linked/offline)
- **TTS**: amber/gray (enabled/disabled)
- **VOICE**: cyan/gray (active/inactive)

---

## 🎨 Visual Design System

### Colors
```css
--bg-primary: #0a0a1a        /* Main background */
--bg-surface: #0d0d2b        /* Panels, cards */
--border: #1a1a4e            /* Borders, dividers */
--text-primary: #c8c8e0      /* Main text */
--text-muted: #5a5a8a        /* Secondary text */
--accent-cyan: #00e5ff       /* Primary accent */
--accent-amber: #ffab00      /* Warning/thinking */
--accent-green: #00e676      /* Success/speaking */
--accent-red: #ff1744        /* Error */
```

### Typography
- **Font**: JetBrains Mono (monospace throughout)
- **Sizes**: 8px-14px (compact, technical)
- **Tracking**: Wide (0.2-0.3em) for headers/labels

### Spacing
- **Base unit**: 4px
- **Compact**: minimal padding (py-1, py-2)
- **No glassmorphism** - clean borders only

### Animations
- **Pulse glow** on active states (2s ease-in-out)
- **Slide-in** for drawer (300ms ease-in-out)
- **Lava sphere** continuous rotation
- **Transitions**: 200-300ms for UI changes

---

## 🔌 Technical Architecture

### Frontend
- **React 19** + **Vite 8** + **TypeScript**
- **Tailwind 4** (CSS-first)
- **react-force-graph-2d** + **react-force-graph-3d**
- **No external dependencies** for core features

### Backend (Local)
- **Node.js/Express** server (`server.js`) on port 3001
- **Proxies**: Vite dev server proxies `/api` → Hermes (8000)
- **Endpoints**:
  - `/api/system/resources` - CPU, RAM, Disk
  - `/api/graph` - Obsidian graph data
  - `/api/files/{path}` - Markdown content

### Hermes Integration
- **WebSocket**: `/api/ws` (JSON-RPC 2.0)
- **Auth**: Token from `__HERMES_SESSION_TOKEN__` in dashboard HTML
- **Session management**: create, list, resume, history

### State Management
- **React hooks** for all state
- **localStorage** for persistence (panel state, last session)
- **No Redux/Zustand** - keep it simple

---

## 📋 Backlog / Implementation Order

### Phase 1: Foundation (Working Base)
- [x] Project setup (React, Vite, Tailwind, TS)
- [x] Hermes WebSocket connection
- [x] Basic 3-panel layout
- [x] Session selector
- [x] Lava Sphere integration
- [x] Basic Obsidian Graph (2D/3D)
- [x] Command input + terminal
- [x] Voice recording + transcription
- [x] TTS playback
- [x] Slash command blocking
- [x] TTS enabled by default

### Phase 2: GraphPanel Perfection (CURRENT PRIORITY)
- [ ] **Simplify GraphPanel to match Obsidian exactly**
  - [ ] Remove color-by-folder complexity
  - [ ] Ensure nodes render as simple cyan circles
  - [ ] Ensure edges visible but subtle
  - [ ] Fix ResizeObserver sizing (fit panel exactly)
  - [ ] Fix pan/zoom interactions
  - [ ] Fix click → center + highlight + drawer
  - [ ] Ensure drawer loads markdown content
  - [ ] Filters: text, folder, tag (keep simple)
- [ ] Fix 401 auth errors (fetch token before API calls)

### Phase 3: UI Polish
- [ ] Collapsible panels (T/G hotkeys + buttons)
- [ ] System resources display (real-time)
- [ ] Session persistence (localStorage)
- [ ] Feature status pills
- [ ] System state badge

### Phase 4: Voice & UX
- [ ] Voice mode OFF by default
- [ ] TTS works reliably
- [ ] State transitions smooth
- [ ] No "stuck in responding" bugs

### Phase 5: Nice to Have
- [ ] 3D graph polish
- [ ] Community detection coloring
- [ ] Graph search improvements
- [ ] Keyboard shortcuts help overlay
- [ ] README with start/restart commands

---

## 🚀 Start/Restart Commands (for README)

```bash
# Start all services
./start-all.sh

# Or manually:
# Terminal 1: Hermes backend
hermes serve --port 8000 --host 127.0.0.1

# Terminal 2: Local API server
cd /home/lobo/projects/jarvis-hud && node server.js

# Terminal 3: Frontend dev server
cd /home/lobo/projects/jarvis-hud && npm run dev

# Restart everything
./restart-all.sh
```

---

## 📁 Key Files (at base commit af2eb0c)

```
src/
├── components/
│   ├── Dashboard.tsx         # Main layout, 3-panel grid
│   ├── GraphPanel.tsx        # Obsidian graph (2D/3D, drawer, filters)
│   ├── HermesTerminal.tsx    # Terminal display
│   ├── CommandInput.tsx      # Input + voice buttons
│   ├── CommandCenter.tsx     # Lava sphere wrapper
│   ├── LavaSphere.tsx        # Reactive sphere
│   ├── SessionSelector.tsx   # Session dropdown
│   └── JarvisCore.tsx        # Center panel
├── hooks/
│   ├── useHermesWs.ts        # WS connection + session mgmt
│   ├── useHermesStream.ts    # Stream state (filters thinking)
│   ├── useAudioStream.ts     # Voice + TTS
│   └── useObsidianGraph.ts   # Graph data fetching
├── services/
│   ├── hermesApi.ts          # REST helpers
│   └── obsidianApi.ts        # Graph/files API
├── types/index.ts            # TypeScript types
├── index.css                 # Design tokens
└── main.tsx                  # Entry point

server.js                     # Local API (resources, graph, files)
package.json                  # Dependencies
vite.config.ts                # Proxy config
```

---

## ⚠️ Known Issues at Base Commit (to Fix)

1. **GraphPanel**: 
   - Nodes/edges sometimes don't render correctly
   - Pan/zoom occasionally broken
   - Click handler may not prevent default pan
   - Drawer content loading needs verification

2. **Auth**: 
   - 401 errors on initial load (token fetch timing)
   - Voice transcription 401s

3. **Voice**:
   - Stuck in "responding" state occasionally
   - TTS doesn't always play

4. **Session**:
   - "Session not found" when switching
   - No last-session persistence

5. **UI**:
   - Panels not collapsible
   - System resources not displayed
   - No feature status pills

---

## 🎯 Next Session Goal

**Start from commit `af2eb0c`**, create branch `spec-driven`, and implement **Phase 2** (GraphPanel perfection) + **Phase 3** (UI Polish) using fcc-pi with this spec as reference.

**Do NOT add features not in this spec.** Keep it focused and incremental.