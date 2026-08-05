# Jarvis Hub

A local-first "Jarvis Hub" application featuring a single-screen dashboard with a minimalist, glowing sci-fi HUD aesthetic. This application acts as a visual wrapper for Hermes Agent and an Obsidian vault.

## 🎯 Features

- **Central Command & Voice Streaming**: Text input + push-to-talk voice input (Groq STT + Edge TTS)
- **Hermes HUD Terminal**: Real-time terminal output, execution logs, and conversational responses via WebSocket
- **Interactive Obsidian Graph View**: Dynamic knowledge graph (nodes = markdown files, edges = wikilinks/folder structure)
- **Visual "Jarvis Core"**: Animated SVG ring that transitions states (idle/thinking/speaking/listening/tool_use/error)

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
- **Graph API Server** (port 3001) - serves Obsidian graph data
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
./stop.sh      # Stop Jarvis Hub services (Graph API + Frontend)
./restart.sh   # Restart all services
```

> Note: `stop.sh` does NOT stop Hermes Dashboard (port 8000) as it may be used by other clients. Use `hermes dashboard --stop` to stop it.

## 📁 Project Structure

```
jarvis-hud/
├── start.sh              # Start all services
├── stop.sh               # Stop services
├── restart.sh            # Restart all services
├── server.js             # Obsidian Graph API server (port 3001)
├── src/
│   ├── components/
│   │   ├── Dashboard.tsx         # Main layout (25%/50%/25%)
│   │   ├── CommandCenter.tsx     # Input + Voice toggle + Jarvis Core
│   │   ├── HermesTerminal.tsx    # Terminal logs via WebSocket
│   │   ├── JarvisCore.tsx        # Animated SVG ring (200px, 6 rings, particles)
│   │   ├── HermesTerminal.tsx    # Terminal logs with streaming
│   │   ├── GraphPanel.tsx        # react-force-graph-2d visualization
│   │   ├── CommandCenter.tsx     # Input + Voice toggle
│   │   └── JarvisCore.tsx        # Animated SVG core
│   ├── hooks/
│   │   ├── useHermesWs.ts        # WebSocket connection with reconnect/heartbeat
│   │   ├── useHermesStream.ts    # Streaming events (delta, tools, turn)
│   │   ├── useAudioStream.ts     # Push-to-talk (MediaRecorder + REST STT/TTS)
│   │   └── useObsidianGraph.ts   # Graph data fetching
│   ├── services/
│   │   ├── hermesApi.ts          # WebSocket + REST Hermes API
│   │   └── obsidianApi.ts        # Graph API client
│   ├── services/
│   │   ├── hermesApi.ts          # WebSocket JSON-RPC + REST
│   │   └── obsidianApi.ts        # Graph API client
│   ├── types/index.ts            # TypeScript types
│   └── index.css                 # Tailwind + HUD animations
├── server.js                     # Obsidian Graph API (Express)
├── start.sh / stop.sh / restart.sh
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

### Hermes Config (`~/.hermes/config.yaml`)

For streaming events, ensure:
```yaml
streaming:
  enabled: true
  transport: auto
```

## 🎮 Usage

### Voice Input (Push-to-Talk)
1. Click **"VOICE INPUT"** → button turns green **"VOICE MODE"**
2. Click again → red **"RECORDING..."** (records audio)
3. Click again → stops recording, transcribes via Groq STT, sends as command
4. Response plays via Edge TTS

### Text Commands
Type in the input field and press **SEND** or press Enter.

### Obsidian Graph
- **Nodes**: Markdown files (colored by folder)
- **Edges**: Wikilinks `[[...]]` + folder structure
- **Click node**: Zoom to node
- **Refresh button**: Reload graph data

## 🔧 Development

```bash
cd /home/lobo/projects/jarvis-hud
npm run dev      # Start Vite dev server (port 5173)
npm run build    # Production build
npm run lint     # Oxlint
npm run preview  # Preview production build
```

## 📝 Key Files

| File | Purpose |
|------|---------|
| `src/hooks/useHermesWs.ts` | WebSocket connection with auto-reconnect, heartbeat, session resume |
| `src/hooks/useHermesStream.ts` | Streaming events (message.delta, tool.*, turn.*) |
| `src/hooks/useAudioStream.ts` | Push-to-talk (MediaRecorder + REST STT/TTS) |
| `src/services/hermesApi.ts` | WebSocket JSON-RPC + REST fallback |
| `src/components/JarvisCore.tsx` | 200px SVG with 6 rings, particles, states |
| `src/components/HermesTerminal.tsx` | Terminal logs with streaming text |
| `src/components/GraphPanel.tsx` | react-force-graph-2d visualization |
| `server.js` | Express server for Obsidian Graph API |

## 🔐 Security

- All services bind to `127.0.0.1` only (no public exposure)
- Access via SSH tunnels from Mac
- Hermes auth token via query param (`?token=...`)
- No credentials in code (uses Hermes session token)

## 📋 TODO

- [ ] Voice streaming WebSocket (when Hermes supports mic input WS)
- [ ] TTS streaming chunked (requires OpenAI TTS provider)
- [ ] Config UI for URLs/tokens/vault path
- [ ] Multiple vault support
- [ ] Unit tests

## 📄 License

MIT