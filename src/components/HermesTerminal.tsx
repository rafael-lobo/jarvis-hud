import { useEffect, useRef, useMemo } from 'react'
import type { LogEntry, StreamState } from '../types'

const levelColor: Record<LogEntry['level'], string> = {
  info: '#00e5ff',
  warn: '#ffab00',
  error: '#ff1744',
  data: '#00e676',
}

interface Props {
  logs: LogEntry[]
  isConnected: boolean
  streamState: StreamState
  streamingText: string
  activeTool: string | null
}

export function HermesTerminal({ logs, isConnected, streamState, streamingText, activeTool }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [logs, streamingText])

  // Filter out tool/thinking logs since they're shown as live indicators
  const displayLogs = useMemo(() => {
    return logs.filter(log => {
      // Filter out tool and thinking logs - they're shown via streamState/activeTool
      if (log.level === 'info') {
        const msg = log.message
        if (msg.startsWith('Tool:') || msg.startsWith('Tool done:') || msg.startsWith('Thinking')) {
          return false
        }
      }
      return true
    })
  }, [logs])

  const time = (ts: number) =>
    new Date(ts).toLocaleTimeString('en-US', { hour12: false })

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#1a1a4e]">
        <span className="text-[10px] tracking-[0.25em] text-[#5a5a8a]">HERMES TERMINAL</span>
        <span className={`text-[9px] flex items-center gap-1.5 ${isConnected ? 'text-[#00e676]' : 'text-[#ff1744]'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-[#00e676] animate-pulse' : 'bg-[#ff1744]'}`} />
          {isConnected ? 'LINKED' : 'OFFLINE'}
        </span>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-1 font-mono text-[11px] leading-relaxed">
        {displayLogs.length === 0 && streamState === 'idle' && (
          <div className="text-[#5a5a8a] italic">Awaiting input...</div>
        )}
        {displayLogs.map((log) => (
          <div key={log.id} className="animate-fade-in flex gap-2">
            <span className="text-[#5a5a8a] shrink-0">[{time(log.timestamp)}]</span>
            <span className="shrink-0" style={{ color: levelColor[log.level] }}>{log.level.toUpperCase().padStart(5)}</span>
            <span className="text-[#c8c8e0] break-words whitespace-pre-wrap">{log.message}</span>
          </div>
        ))}

        {/* Live streaming text */}
        {streamingText && (
          <div className="flex gap-2">
            <span className="text-[#5a5a8a] shrink-0">[{time(Date.now())}]</span>
            <span className="shrink-0" style={{ color: '#00e676' }}>{' DATA'}</span>
            <span className="text-[#00e676] break-words whitespace-pre-wrap">
              {streamingText}
              <span className="inline-block w-[2px] h-[14px] bg-[#00e676] ml-0.5 animate-pulse" />
            </span>
          </div>
        )}

        {/* Active tool indicator */}
        {activeTool && !streamingText && (
          <div className="flex gap-2">
            <span className="text-[#5a5a8a] shrink-0">[{time(Date.now())}]</span>
            <span className="shrink-0" style={{ color: '#00e5ff' }}>{' INFO'}</span>
            <span className="text-[#00e5ff] animate-pulse">
              ⚙ Tool: {activeTool}...
            </span>
          </div>
        )}

        {/* Thinking indicator */}
        {streamState === 'thinking' && !streamingText && !activeTool && (
          <div className="flex gap-2">
            <span className="text-[#5a5a8a] shrink-0">[{time(Date.now())}]</span>
            <span className="shrink-0" style={{ color: '#ffab00' }}>{' INFO'}</span>
            <span className="text-[#ffab00]">
              Thinking<span className="animate-pulse">...</span>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}