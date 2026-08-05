# Graph Report - jarvis-hud  (2026-08-05)

## Corpus Check
- 20 files · ~3,394 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 147 nodes · 189 edges · 12 communities (11 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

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

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 18 edges
2. `compilerOptions` - 15 edges
3. `react` - 9 edges
4. `scripts` - 5 edges
5. `Dashboard()` - 5 edges
6. `useHermesTerminal()` - 5 edges
7. `SystemState` - 5 edges
8. `GraphData` - 5 edges
9. `plugins` - 4 edges
10. `useAudioStream()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `Props` --references--> `GraphData`  [EXTRACTED]
  src/components/GraphPanel.tsx → src/types/index.ts
- `Props` --references--> `SystemState`  [EXTRACTED]
  src/components/CommandCenter.tsx → src/types/index.ts
- `Dashboard()` --calls--> `useHermesTerminal()`  [EXTRACTED]
  src/components/Dashboard.tsx → src/hooks/useHermesTerminal.ts
- `Dashboard()` --calls--> `useObsidianGraph()`  [EXTRACTED]
  src/components/Dashboard.tsx → src/hooks/useObsidianGraph.ts
- `Dashboard()` --calls--> `useAudioStream()`  [EXTRACTED]
  src/components/Dashboard.tsx → src/hooks/useAudioStream.ts

## Import Cycles
- None detected.

## Communities (12 total, 1 thin omitted)

### Community 0 - "compilerOptions"
Cohesion: 0.08
Nodes (23): DOM, src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx (+15 more)

### Community 1 - "compilerOptions"
Cohesion: 0.10
Nodes (19): node, vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection (+11 more)

### Community 2 - "Dashboard.tsx"
Cohesion: 0.19
Nodes (12): react, App(), CommandCenter(), Props, Dashboard(), GraphPanel(), Props, JarvisCore() (+4 more)

### Community 3 - "devDependencies"
Cohesion: 0.13
Nodes (15): oxlint, devDependencies, oxlint, @types/node, @types/react, @types/react-dom, typescript, vite (+7 more)

### Community 4 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, react, react-dom, react-force-graph-2d, tailwindcss, @tailwindcss/vite, three, @types/three (+7 more)

### Community 5 - "index.ts"
Cohesion: 0.21
Nodes (8): useObsidianGraph(), config, defaultConfig, fetchGraphData(), GraphData, GraphLink, GraphNode, ObsidianConfig

### Community 6 - "hermesApi.ts"
Cohesion: 0.22
Nodes (9): HermesTerminal(), levelColor, useHermesTerminal(), config, createTerminalStream(), defaultConfig, sendCommand(), HermesConfig (+1 more)

### Community 7 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, build, dev, lint, preview, type (+1 more)

### Community 8 - "plugins"
Cohesion: 0.22
Nodes (8): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, oxc, typescript, warn

### Community 9 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the Oxlint configuration, React Compiler, React + TypeScript + Vite

## Knowledge Gaps
- **73 isolated node(s):** `$schema`, `typescript`, `oxc`, `react/rules-of-hooks`, `warn` (+68 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Dashboard.tsx` to `plugins`, `index.ts`, `hermesApi.ts`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Why does `dependencies` connect `dependencies` to `package.json`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Why does `devDependencies` connect `devDependencies` to `package.json`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **What connects `$schema`, `typescript`, `oxc` to the rest of the system?**
  _73 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._