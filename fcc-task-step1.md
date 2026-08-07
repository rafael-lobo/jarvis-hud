# Jarvis HUD - Critical Fixes for fcc-pi (Iterative, One at a Time)

## Context
The user reported that my previous fixes didn't work. Need to fix iteratively with fcc-pi, testing each fix before moving to next.

## Current Issues (from user)

### 1. Panel Collapse Bug (HIGHEST PRIORITY - START HERE)
- **Problem**: Lava sphere panel (center) collapses when side panels collapse
- **Expected**: Center panel ALWAYS 3fr (fixed), only left/right panels collapse
- **Current**: gridCols calculation uses explicit gridColumn on children but the layout is broken
- **File**: `src/components/Dashboard.tsx` - gridCols logic and grid structure

### 2. Obsidian Graph Broken
- **Problem**: Multiple circles clustered in one place, nodes not visible
- **Problem**: Can't click nodes to view documents (drawer doesn't open)
- **Problem**: Pan/zoom not working properly
- **Expected**: Clean Obsidian-like graph view (calm physics, cyan nodes, subtle edges, click→center+highlight+drawer)
- **File**: `src/components/GraphPanelV2.tsx`

### 3. Session Management Broken
- **Problem**: Doesn't load last session from localStorage on startup
- **Problem**: Creates new session instead of using saved one
- **Expected**: Load last session on startup, or create new via Hermes session.create
- **File**: `src/components/Dashboard.tsx` - session loading logic

### 4. Chat Responses Buggy
- **Problem**: Responses don't appear properly, fix on page refresh
- **Expected**: Streaming text appears live in terminal
- **File**: `src/hooks/useHermesStream.ts`, `src/components/HermesTerminal.tsx`

### 5. Voice Transcription
- **Problem**: 404 on /api/audio/transcribe (should be fixed with proxy)
- **File**: `vite.config.ts` - already has /api/audio proxy

## SPEC Requirements (from SPEC.md)
- Layout: 3-panel grid 1fr / 3fr / 1fr (left/center/right)
- Center panel = Lava Sphere (3fr, focal point) + System Resources (120px top)
- Left panel = Terminal + Command Input (collapsible with T)
- Right panel = GraphPanelV2 (collapsible with G)
- localStorage persistence for panel state + last session
- Feature status pills: HERMES/OBSIDIAN/TTS/VOICE

## Implementation Plan (One at a time, test each)

### Step 1: Fix Panel Layout (gridCols) - DO THIS FIRST
- Ensure center is ALWAYS 3fr regardless of side panel state
- Left/right collapse independently with T/G hotkeys
- Test: Collapse left (T), verify center stays 3fr and lava sphere visible
- Test: Collapse right (G), verify center stays 3fr and lava sphere visible

### Step 2: Fix Session Loading
- Load last session from localStorage on mount
- If none, create new via Hermes session.create
- Persist session on switch

### Step 3: Fix GraphPanelV2
- Remove mystery balls (disable default node rendering)
- Ensure nodes render as cyan circles sized by connections
- Fix pan/zoom interactions
- Fix click handler → center + highlight + drawer with markdown

### Step 4: Fix Chat/Terminal Streaming
- Ensure streamingText appears live
- No thinking/tool calls in terminal

### Step 5: Fix Voice Transcription
- Verify /api/audio proxy works
- Test recording → transcription → send command

## Testing Protocol
After EACH step:
1. Build passes (npm run build)
2. Lint passes (npm run lint)
3. Browser test - verify the specific fix works
4. User confirms before next step

## Delegation
Use fcc-pi to implement. I (Hermes) will coordinate, test, and verify each step with the user.