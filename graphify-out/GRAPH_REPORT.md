# Graph Report - jarvis-hud  (2026-08-05)

## Corpus Check
- 28 files · ~8,937 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 206 nodes · 289 edges · 15 communities (14 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0df614e7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- compilerOptions
- compilerOptions
- Dashboard.tsx
- devDependencies
- dependencies
- index.ts
- hermesApi.ts
- package.json
- plugins
- React + TypeScript + Vite
- tsconfig.json
- CommandCenter.tsx
- restart.sh script
- server.js

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 18 edges
2. `compilerOptions` - 15 edges
3. `react` - 12 edges
4. `Jarvis Hub` - 12 edges
5. `Dashboard()` - 6 edges
6. `useAudioStream()` - 6 edges
7. `useHermesWs()` - 6 edges
8. `fetchAuthToken()` - 6 edges
9. `createTerminalStream()` - 6 edges
10. `SystemState` - 6 edges

## Surprising Connections (you probably didn't know these)
- `restart.sh script` --calls--> `start.sh script`  [EXTRACTED]
  restart.sh → start.sh
- `restart.sh script` --calls--> `stop.sh script`  [EXTRACTED]
  restart.sh → stop.sh
- `Props` --references--> `SystemState`  [EXTRACTED]
  src/components/CommandCenter.tsx → src/types/index.ts
- `Dashboard()` --calls--> `useObsidianGraph()`  [EXTRACTED]
  src/components/Dashboard.tsx → src/hooks/useObsidianGraph.ts
- `Props` --references--> `GraphData`  [EXTRACTED]
  src/components/GraphPanel.tsx → src/types/index.ts

## Import Cycles
- None detected.

## Communities (15 total, 1 thin omitted)

### Community 0 - "compilerOptions"
Cohesion: 0.08
Nodes (23): DOM, src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx (+15 more)

### Community 1 - "compilerOptions"
Cohesion: 0.10
Nodes (19): node, vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection (+11 more)

### Community 2 - "Dashboard.tsx"
Cohesion: 0.16
Nodes (11): GraphPanel(), Props, useObsidianGraph(), config, defaultConfig, fetchGraphData(), GraphData, GraphLink (+3 more)

### Community 3 - "devDependencies"
Cohesion: 0.13
Nodes (15): oxlint, devDependencies, oxlint, @types/node, @types/react, @types/react-dom, typescript, vite (+7 more)

### Community 4 - "dependencies"
Cohesion: 0.12
Nodes (17): express, dependencies, express, react, react-dom, react-force-graph-2d, tailwindcss, @tailwindcss/vite (+9 more)

### Community 5 - "index.ts"
Cohesion: 0.19
Nodes (16): react, App(), Dashboard(), HermesTerminal(), levelColor, Props, blobToBase64(), useAudioStream() (+8 more)

### Community 6 - "hermesApi.ts"
Cohesion: 0.17
Nodes (18): Props, SessionSelector(), truncate(), useHermesTerminal(), config, connectWs(), createTerminalStream(), defaultConfig (+10 more)

### Community 7 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, build, dev, lint, preview, type (+1 more)

### Community 8 - "plugins"
Cohesion: 0.22
Nodes (8): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, oxc, typescript, warn

### Community 9 - "React + TypeScript + Vite"
Cohesion: 0.10
Nodes (20): Access from Mac (via SSH Tunnel), ⚙️ Configuration, 🔧 Development, Environment Variables, 🎯 Features, Hermes Config (`~/.hermes/config.yaml`), Jarvis Hub, 📝 Key Files (+12 more)

### Community 12 - "CommandCenter.tsx"
Cohesion: 0.29
Nodes (8): CommandCenter(), Props, JarvisCore(), stateColors, hexToRgba(), LavaSphere(), stateColors, SystemState

### Community 13 - "restart.sh script"
Cohesion: 0.33
Nodes (3): restart.sh script, start.sh script, stop.sh script

### Community 14 - "server.js"
Cohesion: 0.33
Nodes (3): app, __dirname, __filename

## Knowledge Gaps
- **97 isolated node(s):** `$schema`, `typescript`, `oxc`, `react/rules-of-hooks`, `warn` (+92 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `index.ts` to `plugins`, `Dashboard.tsx`, `CommandCenter.tsx`, `hermesApi.ts`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Why does `plugins` connect `plugins` to `index.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **What connects `$schema`, `typescript`, `oxc` to the rest of the system?**
  _97 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._