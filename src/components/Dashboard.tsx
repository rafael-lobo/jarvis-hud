import { useState, useCallback, useEffect } from 'react'
import type { SystemState } from '../types'
import { CommandCenter } from './CommandCenter'
import { CommandInput } from './CommandInput'
import { HermesTerminal } from './HermesTerminal'
import { GraphPanel } from './GraphPanel'
import { SessionSelector } from './SessionSelector'
import { SystemResources } from './SystemResources'
import { useAudioStream } from '../hooks/useAudioStream'
import { useHermesWs } from '../hooks/useHermesWs'
import { useHermesStream } from '../hooks/useHermesStream'
import { useObsidianGraph } from '../hooks/useObsidianGraph'
import { listSessions } from '../services/hermesApi'

const PANEL_STATE_KEY = 'jarvis-hud-panel-state'
const LAST_SESSION_KEY = 'jarvis-hud-last-session'

interface PanelState {
  leftCollapsed: boolean
  rightCollapsed: boolean
}

export function Dashboard() {
  const [systemState, setSystemState] = useState<SystemState>('idle')
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [panelState, setPanelState] = useState<PanelState>({ leftCollapsed: true, rightCollapsed: true })
  const [lastSessionLoaded, setLastSessionLoaded] = useState(false)
  const [ttsPending, setTtsPending] = useState(false)
  const audio = useAudioStream()
  const terminal = useHermesWs()
  const stream = useHermesStream(terminal.onEvent)
  const graph = useObsidianGraph()

  // Load panel state from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(PANEL_STATE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored) as PanelState
        setPanelState(parsed)
      }
    } catch {
      // Ignore parse errors
    }
  }, [])

  // Save panel state to localStorage
  useEffect(() => {
    localStorage.setItem(PANEL_STATE_KEY, JSON.stringify(panelState))
  }, [panelState])

  // Load most recent session from Hermes API on startup
  useEffect(() => {
    if (lastSessionLoaded) return
    if (!terminal.isConnected) return

    const loadLatestSession = async () => {
      try {
        const sessions = await listSessions()
        if (sessions.length > 0) {
          // Sessions are ordered by 'recent' - first one is most recent
          const latestSession = sessions[0]
          terminal.setSessionId(latestSession.id)
          setActiveSessionId(latestSession.id)
          terminal.reloadHistory(latestSession.id)
        }
      } catch (err) {
        console.error('[Jarvis Hub] Failed to load latest session:', err)
        // Fallback to localStorage
        try {
          const lastSession = localStorage.getItem(LAST_SESSION_KEY)
          if (lastSession && terminal.isConnected) {
            terminal.setSessionId(lastSession)
            setActiveSessionId(lastSession)
            terminal.reloadHistory(lastSession)
          }
        } catch {}
      } finally {
        setLastSessionLoaded(true)
      }
    }

    loadLatestSession()
  }, [terminal.isConnected, lastSessionLoaded])

  // Sync the WS-created session (new session) into active state when not
  // explicitly pointing at an existing session.
  useEffect(() => {
    if (activeSessionId === null && terminal.sessionId) {
      setActiveSessionId(terminal.sessionId)
    }
  }, [activeSessionId, terminal.sessionId])

  // Persist active session to localStorage
  useEffect(() => {
    if (activeSessionId) {
      localStorage.setItem(LAST_SESSION_KEY, activeSessionId)
    }
  }, [activeSessionId])

  // Handle hotkeys (T for left panel, G for right panel)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ignore if typing in input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      if (e.key.toLowerCase() === 't') {
        e.preventDefault()
        setPanelState(prev => ({ ...prev, leftCollapsed: !prev.leftCollapsed }))
      } else if (e.key.toLowerCase() === 'g') {
        e.preventDefault()
        setPanelState(prev => ({ ...prev, rightCollapsed: !prev.rightCollapsed }))
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Map stream events to visual state (audio recording takes priority)
  const state: SystemState = audio.isRecording
    ? 'listening'
    : audio.isPlaying
      ? 'speaking'
      : stream.streamState === 'thinking'
        ? 'thinking'
        : stream.streamState === 'streaming'
          ? 'speaking'
          : stream.streamState === 'tool_use'
            ? 'tool_use'
            : stream.streamState === 'error'
              ? 'error'
              : systemState

  // Reset systemState to idle when the stream completes
  useEffect(() => {
    if (stream.streamState === 'idle') {
      setSystemState('idle')
    }
  }, [stream.streamState])

  // Track when streaming starts to auto-play TTS on completion
  useEffect(() => {
    if (stream.streamState === 'streaming' && audio.ttsEnabled) {
      setTtsPending(true)
    }
  }, [stream.streamState, audio.ttsEnabled])

  // Auto-play TTS when assistant response completes (streaming -> idle with text)
  useEffect(() => {
    if (stream.streamState === 'idle' && stream.streamingText && audio.ttsEnabled && ttsPending) {
      audio.speak(stream.streamingText)
      setTtsPending(false)
    }
  }, [stream.streamState, stream.streamingText, audio.ttsEnabled, ttsPending])

  const handleSessionSelect = useCallback((sessionId: string | null) => {
    if (sessionId === null) {
      // New session: create one via the live WS and adopt its id.
      terminal.rpc('session.create', { cols: 80 })
        .then((result: any) => {
          const id = result?.session_id
          if (id) {
            terminal.setSessionId(id)
            setActiveSessionId(id)
            terminal.reloadHistory(id)
          }
        })
        .catch((err) => console.error('[Jarvis Hub] new session error:', err))
      return
    }
    terminal.setSessionId(sessionId)
    setActiveSessionId(sessionId)
    terminal.reloadHistory(sessionId)
  }, [terminal])

  const handleSubmit = useCallback((command: string) => {
    setSystemState('thinking')
    terminal.sendCommand(command)
  }, [terminal])

  const handleToggleVoice = useCallback(() => {
    audio.toggle()
    if (!audio.ttsEnabled) setSystemState('idle')
  }, [audio])

  const handleStartRecording = useCallback(() => {
    audio.startRecording()
    setSystemState('listening')
  }, [audio])

  const handleStopRecording = useCallback(async () => {
    const transcript = await audio.stopRecordingAndTranscribe()
    if (transcript) {
      setSystemState('thinking')
      terminal.sendCommand(transcript)
    } else {
      setSystemState('idle')
    }
  }, [audio, terminal])

  const toggleLeftPanel = () => setPanelState(prev => ({ ...prev, leftCollapsed: !prev.leftCollapsed }))
  const toggleRightPanel = () => setPanelState(prev => ({ ...prev, rightCollapsed: !prev.rightCollapsed }))

  // Feature status pills
  const hermesStatus = terminal.isConnected ? 'ONLINE' : 'OFFLINE'
  const hermesColor = terminal.isConnected ? 'text-[#00e676]' : 'text-[#ff1744]'
  const hermesBg = terminal.isConnected ? 'bg-[#00e676]/20 border-[#00e676]' : 'bg-[#ff1744]/20 border-[#ff1744]'

  const obsidianStatus = graph.error ? 'OFFLINE' : 'LINKED'
  const obsidianColor = graph.error ? 'text-[#ff1744]' : 'text-[#00e676]'
  const obsidianBg = graph.error ? 'bg-[#ff1744]/20 border-[#ff1744]' : 'bg-[#00e676]/20 border-[#00e676]'

  const ttsStatus = audio.ttsEnabled ? 'ENABLED' : 'DISABLED'
  const ttsColor = audio.ttsEnabled ? 'text-[#00e676]' : 'text-[#ff1744]'
  const ttsBg = audio.ttsEnabled ? 'bg-[#00e676]/20 border-[#00e676]' : 'bg-[#ff1744]/20 border-[#ff1744]'

  const voiceStatus = audio.ttsEnabled ? 'ACTIVE' : 'INACTIVE'
  const voiceColor = audio.ttsEnabled ? 'text-[#00e676]' : 'text-[#ff1744]'
  const voiceBg = audio.ttsEnabled ? 'bg-[#00e676]/20 border-[#00e676]' : 'bg-[#ff1744]/20 border-[#ff1744]'

  // System state badge
  const stateLabels: Record<SystemState, string> = {
    idle: 'STANDBY',
    thinking: 'THINKING',
    speaking: 'RESPONDING',
    listening: 'LISTENING',
    tool_use: 'TOOL',
    error: 'ERROR',
  }
  const stateColors: Record<SystemState, string> = {
    idle: '#00e5ff',
    thinking: '#ffab00',
    speaking: '#00e676',
    listening: '#00e5ff',
    tool_use: '#0099ff',
    error: '#ff1744',
  }

  return (
    <div className="h-screen w-screen bg-[#0a0a1a] text-[#c8c8e0] flex flex-col hud-border overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-5 py-2 border-b border-[#1a1a4e] shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[#00e5ff] text-sm font-bold tracking-widest hud-text">JARVIS</span>
          <span className="text-[#5a5a8a] text-[10px] tracking-[0.3em]">HUB</span>
        </div>
        <div className="flex items-center gap-4 text-[9px] text-[#5a5a8a] tracking-wider">
          <SessionSelector activeSessionId={activeSessionId} onSelect={handleSessionSelect} />

          {/* Feature Status Pills */}
          <div className="flex items-center gap-1.5">
            <span className={`px-2 py-0.5 rounded border text-[8px] font-mono tracking-wider ${hermesBg} ${hermesColor}`}>
              HERMES: {hermesStatus}
            </span>
            <span className={`px-2 py-0.5 rounded border text-[8px] font-mono tracking-wider ${obsidianBg} ${obsidianColor}`}>
              OBSIDIAN: {obsidianStatus}
            </span>
            <span className={`px-2 py-0.5 rounded border text-[8px] font-mono tracking-wider ${ttsBg} ${ttsColor}`}>
              TTS: {ttsStatus}
            </span>
            <span className={`px-2 py-0.5 rounded border text-[8px] font-mono tracking-wider ${voiceBg} ${voiceColor}`}>
              VOICE: {voiceStatus}
            </span>
          </div>

          {/* System State Badge */}
          <span className="px-2 py-0.5 rounded border border-[#1a1a4e] bg-[#0d0d2b] text-[9px] font-mono tracking-wider"
                style={{ color: stateColors[state], borderColor: stateColors[state], boxShadow: `0 0 8px ${stateColors[state]}40` }}>
            {stateLabels[state]}
          </span>
        </div>
      </header>

      {/* Main grid */}
      <main className="flex-1 grid grid-cols-[auto_1fr_auto] gap-px min-h-0">
        {/* Left: Terminal + Command Input (Collapsible) */}
        {!panelState.leftCollapsed && (
          <section className="w-96 min-w-0 min-h-0 flex flex-col border-r border-[#1a1a4e] transition-all duration-300 ease-in-out">
            {/* Left panel header with collapse button */}
            <div className="flex items-center justify-between px-2 py-1 border-b border-[#1a1a4e] bg-[#0d0d2b] shrink-0">
              <span className="text-[9px] text-[#5a5a8a] font-mono tracking-wider">TERMINAL</span>
              <button
                onClick={toggleLeftPanel}
                className="p-1 rounded hover:bg-[#1a1a4e] transition-colors cursor-pointer"
                title="Collapse Terminal (T)"
              >
                <span className="text-[#00e5ff] text-xs">✕</span>
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <HermesTerminal
                logs={terminal.logs}
                isConnected={terminal.isConnected}
                streamState={stream.streamState}
                streamingText={stream.streamingText}
                activeTool={stream.activeTool}
              />
            </div>
            <CommandInput
              isStreaming={audio.ttsEnabled}
              isRecording={audio.isRecording}
              onToggleVoice={handleToggleVoice}
              onStartRecording={handleStartRecording}
              onStopRecording={handleStopRecording}
              onSubmit={handleSubmit}
            />
          </section>
        )}

        {/* Left panel collapse button (shown when collapsed) */}
        {panelState.leftCollapsed && (
          <button
            onClick={toggleLeftPanel}
            className="w-6 flex items-center justify-center border-r border-[#1a1a4e] bg-[#0d0d2b] hover:bg-[#1a1a4e] transition-colors cursor-pointer"
            title="Expand Terminal (T)"
          >
            <span className="text-[#00e5ff] text-xs">◀</span>
          </button>
        )}

        {/* Center: Jarvis Core (lava sphere + system resources) */}
        <section className="min-w-0 min-h-0 flex flex-col">
          <CommandCenter state={state} />
          <SystemResources />
        </section>

        {/* Right panel collapse button (shown when collapsed) */}
        {panelState.rightCollapsed && (
          <button
            onClick={toggleRightPanel}
            className="w-6 flex items-center justify-center border-l border-[#1a1a4e] bg-[#0d0d2b] hover:bg-[#1a1a4e] transition-colors cursor-pointer"
            title="Expand Graph (G)"
          >
            <span className="text-[#00e5ff] text-xs">▶</span>
          </button>
        )}

        {/* Right: Graph (Collapsible) */}
        {!panelState.rightCollapsed && (
          <section className="w-96 min-w-0 min-h-0 flex flex-col border-l border-[#1a1a4e] transition-all duration-300 ease-in-out">
            {/* Right panel header with collapse button */}
            <div className="flex items-center justify-between px-2 py-1 border-b border-[#1a1a4e] bg-[#0d0d2b] shrink-0">
              <span className="text-[9px] text-[#5a5a8a] font-mono tracking-wider">GRAPH</span>
              <button
                onClick={toggleRightPanel}
                className="p-1 rounded hover:bg-[#1a1a4e] transition-colors cursor-pointer"
                title="Collapse Graph (G)"
              >
                <span className="text-[#00e5ff] text-xs">✕</span>
              </button>
            </div>
            <GraphPanel
              graph={graph.graph}
              loading={graph.loading}
              error={graph.error}
              onReload={graph.reload}
            />
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="flex items-center justify-between px-5 py-1.5 border-t border-[#1a1a4e] text-[9px] text-[#5a5a8a] tracking-wider shrink-0">
        <span>LOCAL-FIRST · HERMES AGENT WRAPPER</span>
        <span className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${
            stream.streamState === 'streaming' ? 'bg-[#00e676] animate-pulse' :
            stream.streamState === 'thinking' ? 'bg-[#ffab00] animate-pulse' :
            stream.streamState === 'tool_use' ? 'bg-[#00e5ff] animate-pulse' :
            audio.isRecording ? 'bg-[#ff1744] animate-pulse' :
            audio.isPlaying ? 'bg-[#00e676] animate-pulse' :
            'bg-[#00e5ff]'
          }`} />
          {stream.streamState === 'streaming' ? 'STREAMING...' :
           stream.streamState === 'thinking' ? 'THINKING...' :
           stream.streamState === 'tool_use' ? `TOOL: ${stream.activeTool}` :
           audio.isRecording ? 'RECORDING...' :
           audio.isPlaying ? 'SPEAKING...' :
           audio.ttsEnabled ? 'VOICE MODE' :
           'STANDBY'}
        </span>
      </footer>
    </div>
  )
}