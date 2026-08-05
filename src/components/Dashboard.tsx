import { useState, useCallback, useEffect } from 'react'
import type { SystemState } from '../types'
import { CommandCenter } from './CommandCenter'
import { CommandInput } from './CommandInput'
import { HermesTerminal } from './HermesTerminal'
import { GraphPanel } from './GraphPanel'
import { SessionSelector } from './SessionSelector'
import { useAudioStream } from '../hooks/useAudioStream'
import { useHermesWs } from '../hooks/useHermesWs'
import { useHermesStream } from '../hooks/useHermesStream'
import { useObsidianGraph } from '../hooks/useObsidianGraph'

export function Dashboard() {
  const [systemState, setSystemState] = useState<SystemState>('idle')
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const audio = useAudioStream()
  const terminal = useHermesWs()
  const stream = useHermesStream(terminal.onEvent)
  const graph = useObsidianGraph()

  // Sync the WS-created session (new session) into active state when not
  // explicitly pointing at an existing session.
  useEffect(() => {
    if (activeSessionId === null && terminal.sessionId) {
      setActiveSessionId(terminal.sessionId)
    }
  }, [activeSessionId, terminal.sessionId])

  // Map stream events to visual state (audio recording takes priority)
  const state: SystemState = audio.isRecording
    ? 'listening'
    : audio.isStreaming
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
    if (!audio.isStreaming) setSystemState('idle')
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
          <span>HERMES: <span className={terminal.isConnected ? 'text-[#00e676]' : 'text-[#ff1744]'}>{terminal.isConnected ? 'ONLINE' : 'OFFLINE'}</span>{terminal.error && <span className="text-[#ff1744] ml-1">({terminal.error})</span>}</span>
          <span>OBSIDIAN: <span className={graph.error ? 'text-[#ff1744]' : 'text-[#00e676]'}>{graph.error ? 'OFFLINE' : 'LINKED'}</span></span>
          <span>STREAM: <span className={
            stream.streamState === 'streaming' ? 'text-[#00e676]' :
            stream.streamState === 'thinking' ? 'text-[#ffab00]' :
            stream.streamState === 'tool_use' ? 'text-[#00e5ff]' :
            stream.streamState === 'error' ? 'text-[#ff1744]' :
            'text-[#5a5a8a]'
          }>{stream.streamState.toUpperCase()}</span></span>
        </div>
      </header>

      {/* Main grid */}
      <main className="flex-1 grid grid-cols-[1fr_3fr_1fr] gap-px min-h-0">
        {/* Left: Terminal + Command Input */}
        <section className="min-w-0 min-h-0 flex flex-col border-r border-[#1a1a4e]">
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
            isStreaming={audio.isStreaming}
            isRecording={audio.isRecording}
            onToggleVoice={handleToggleVoice}
            onStartRecording={handleStartRecording}
            onStopRecording={handleStopRecording}
            onSubmit={handleSubmit}
          />
        </section>

        {/* Center: Jarvis Core (lava sphere only) */}
        <section className="min-w-0 min-h-0 flex items-center justify-center">
          <CommandCenter state={state} />
        </section>

        {/* Right: Graph */}
        <section className="min-w-0 min-h-0 border-l border-[#1a1a4e]">
          <GraphPanel
            graph={graph.graph}
            loading={graph.loading}
            error={graph.error}
            onReload={graph.reload}
          />
        </section>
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
            audio.isStreaming ? 'bg-[#00e676] animate-pulse' :
            'bg-[#00e5ff]'
          }`} />
          {stream.streamState === 'streaming' ? 'STREAMING...' :
           stream.streamState === 'thinking' ? 'THINKING...' :
           stream.streamState === 'tool_use' ? `TOOL: ${stream.activeTool}` :
           audio.isRecording ? 'RECORDING...' :
           audio.isStreaming ? 'VOICE MODE' :
           'STANDBY'}
        </span>
      </footer>
    </div>
  )
}