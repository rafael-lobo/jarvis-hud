# Jarvis Hub

A local-first "Jarvis Hub" application featuring a single-screen dashboard with a minimalist, glowing sci-fi HUD aesthetic. This application acts as a visual wrapper for Hermes Agent and an Obsidian vault.

## 🎯 Features

- **Central Command & Voice Streaming**: Hermes native voice streaming (primary) + push-to-talk (interim) + text chat fallback
- **Hermes HUD Terminal**: Real-time terminal output, execution logs, and conversational responses via WebSocket
- **Interactive Obsidian Graph View**: Dynamic knowledge graph (nodes = markdown files, edges = wikilinks/folder structure)
- **Visual "Jarvis Core"**: Animated Lava Sphere (Three.js) that transitions states (idle/thinking/speaking/listening/tool_use/error)

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Hermes Agent running on port 8000 (`hermes dashboard --port 8000 --host 127.0.0.1`)
- Obsidian vault at `~/obsidian-vault` (or configure `OBSIDIAN_VAULT_PATH`)

### Start All Services

```bash
cd /home/lobo/projects/jarvis-hud
./start.sh
```

This starts:
- **Backend API Server** (port 3001) - serves Obsidian graph, system metrics, Hermes data
- **Frontend Dev Server** (port 5173) - Vite + React dashboard
- **Hermes Dashboard** (port 8000) - if not already running

### Access from Mac (via SSH Tunnel)

```bash
# On your Mac, add to ~/.ssh/config:
Host hermes-vps
    HostName <VPS_IP>
    User lobo
    LocalForward 5173 127.0.0.1:5173
    LocalForward 3001 127.0.0.1:3001
    LocalForward 8000 127.0.0.1:8000

# Then connect:
ssh hermes-vps
```

**Access URLs on Mac:**
- **Jarvis Hub**: http://localhost:5173
- **Obsidian Graph API**: http://localhost:3001/api/graph
- **Hermes Dashboard**: http://localhost:8000

## 🛑 Stop / Restart

```bash
./stop.sh      # Stop Jarvis Hub services (Backend + Frontend)
./restart.sh   # Restart all services
```

> Note: `stop.sh` does NOT stop Hermes Dashboard (port 8000) as it may be used by other clients. Use `hermes dashboard --stop` to stop it.

## 📁 Project Structure

```
jarvis-hud/
├── start.sh              # Start all services
├── stop.sh               # Stop services
├── restart.sh            # Restart all services
├── SPEC.md               # Full project specification
├── backend/              # Node.js/Express API server
│   ├── server.js         # HTTP + WebSocket server (port 3001)
│   ├── collectors/       # Data gatherers (mtime-cached)
│   │   ├── hermes.js     # Hermes state: memory, skills, sessions, cron, costs
│   │   ├── obsidian.js   # Vault graph: nodes=files, edges=wikilinks+folders
│   │   ├── system.js     # CPU, RAM, disk, load
│   │   └── memory.js     # Mnemosyne: working/episodic/semantic/persona
│   └── utils.js          # Shared helpers
├── frontend/             # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/
│   │   │   ├── LavaSphere.tsx          # Three.js central visualizer
│   │   │   ├── GraphPanel.tsx          # 2D/3D Obsidian graph
│   │   │   ├── HermesTerminal.tsx      # Streaming terminal logs
│   │   │   ├── CommandInput.tsx        # Voice + text input
│   │   │   ├── SessionSelector.tsx     # Header dropdown
│   │   │   ├── MemoryPanel.tsx         # Mnemosyne tiers
│   │   │   ├── ObservabilityPanel.tsx  # Token costs, health
│   │   │   └── CronPanel.tsx           # Cron job management
│   │   ├── hooks/                      # useHermesWs, useAudioStream, etc.
│   │   ├── services/                   # hermesApi, obsidianApi
│   │   ├── types/                      # Shared TS interfaces
│   │   └── styles/tokens.css           # Design tokens (CSS variables)
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── shared/               # Shared TypeScript types
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## ⚙️ Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OBSIDIAN_VAULT_PATH` | `~/obsidian-vault` | Path to Obsidian vault |
| `HERMES_WS_URL` | `ws://localhost:8000` | Hermes WebSocket URL |
| `HERMES_API_URL` | `http://localhost:8000` | Hermes REST API URL |
| `HERMES_AUTH_TOKEN` | (from dashboard) | Hermes session token |
| `VOICE_VAD_ENABLED` | `false` | Silero VAD for auto-stop |
| `AGENTS_CONFIG_PATH` | `~/.jarvis-hud/agents.json` | Agent delegation config |

### Hermes Config (`~/.hermes/config.yaml`)

For streaming events, ensure:

```yaml
streaming:
  enabled: true
  transport: auto
```

## 🎮 Usage

### Voice Input (Primary — Hermes Native Streaming)

**Target**: Hermes native voice mode via WebSocket audio streaming (mic → Hermes → speaker)

**Current Interim**: Push-to-talk (MediaRecorder → Groq STT → Hermes → Edge TTS)
1. Click **mic button** or hold **Space** → starts recording
2. Speak → release to send (or VAD auto-stops on silence)
3. Response plays via Hermes TTS (streaming chunks)

### Text Commands (Fallback)

Type in the input field and press **SEND** or press Enter.

### Obsidian Graph

- **Nodes**: Markdown files (uniform cyan, sized by connections)
- **Edges**: Wikilinks `[[...]]` + folder structure
- **Click node**: Zoom to node + open side drawer with content
- **Filters**: Text (fuzzy), Folder, Tag, Community, Min Connections
- **2D default** (calm, no labels) / 3D toggleable

### Session Management

- Header dropdown: [New Session] + [Recent 5] + [Search...]
- Auto-loads last session on startup (localStorage)
- Switch sessions without page reload

## 🔧 Development

```bash
cd /home/lobo/projects/jarvis-hud
npm run dev      # Start Vite dev server (port 5173)
npm run build    # Production build
npm run lint     # Oxlint
npm run preview  # Preview production build
```

### Backend Development

```bash
cd /home/lobo/projects/jarvis-hud
npm run dev:backend  # Start backend with nodemon (port 3001)
```

## 📝 Key Files

| File | Purpose |
|------|---------|
| `src/hooks/useHermesWs.ts` | WebSocket connection with auto-reconnect, heartbeat, session resume |
| `src/hooks/useHermesStream.ts` | Streaming events (message.delta, tool.*, turn.*) — filters thinking |
| `src/hooks/useAudioStream.ts` | Voice: push-to-talk (interim) → native streaming (target) |
| `src/services/hermesApi.ts` | WebSocket JSON-RPC + REST fallback |
| `src/components/LavaSphere.tsx` | Three.js sphere, 6 rings, particles, FFT reactivity |
| `src/components/GraphPanel.tsx` | 2D/3D graph, filters, side drawer |
| `src/components/CommandInput.tsx` | Voice (primary) + text (fallback) input |
| `backend/collectors/*.js` | mtime-cached data gatherers |
| `server.js` | Express API (graph, files, system) |
| `vite.config.ts` | Proxy for `/api` + WS to Hermes (8000) |

## 🔐 Security

- All services bind to `127.0.0.1` only (no public exposure)
- Access via SSH tunnels from Mac
- Hermes auth token via query param (`?token=...`)
- No credentials in code (uses Hermes session token)

## 📋 TODO

- [ ] Hermes native voice streaming WebSocket (voice mode)
- [ ] TTS streaming chunked via Web Audio API
- [ ] Config UI for URLs/tokens/vault path
- [ ] Multiple vault support
- [ ] Mnemosyne Memory Panel (read-only)
- [ ] Observability Panel (token costs, health, agents)
- [ ] Cron Job Management UI
- [ ] Generic Agent Delegation Panel (FCC, Codex, Claude)
- [ ] Unit tests

## 📄 License

MIT