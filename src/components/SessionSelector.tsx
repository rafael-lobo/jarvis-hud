import { useState, useRef, useEffect } from 'react'
import type { SessionInfo } from '../types'
import { listSessions } from '../services/hermesApi'

interface Props {
  activeSessionId: string | null
  onSelect: (sessionId: string | null) => void
}

function truncate(id: string, n = 14): string {
  return id.length > n ? id.slice(0, n) + '…' : id
}

export function SessionSelector({ activeSessionId, onSelect }: Props) {
  const [open, setOpen] = useState(false)
  const [sessions, setSessions] = useState<SessionInfo[]>([])
  const [loading, setLoading] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const load = async () => {
    setLoading(true)
    try {
      setSessions(await listSessions())
    } catch (err) {
      console.error('[Jarvis Hub] list sessions error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) load()
  }, [open])

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 px-3 py-1 bg-[#0d0d2b] border border-[#1a1a4e] rounded
                   text-[9px] text-[#00e5ff] font-mono tracking-wider hover:border-[#00e5ff]
                   hover:shadow-[0_0_10px_rgba(0,229,255,0.2)] transition-all cursor-pointer"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#00e5ff]" />
        {activeSessionId ? truncate(activeSessionId) : 'NEW' }
        <span className="text-[#5a5a8a]">▾</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-1 w-64 max-h-72 overflow-y-auto bg-[#0d0d2b]
                        border border-[#1a1a4e] rounded shadow-[0_0_20px_rgba(0,0,0,0.6)] z-50 py-1">
          <button
            onClick={() => { onSelect(null); setOpen(false) }}
            className={`w-full text-left px-3 py-2 text-[10px] font-mono
                       ${activeSessionId === null ? 'text-[#00e5ff] bg-[#0a0a1a]' : 'text-[#c8c8e0] hover:bg-[#0a0a1a]'}`}
          >
            + New session
          </button>

          <div className="px-3 py-1 text-[8px] text-[#5a5a8a] tracking-widest border-t border-[#1a1a4e]">
            {loading ? 'LOADING...' : 'SESSIONS'}
          </div>

          {sessions.map(s => (
            <button
              key={s.id}
              onClick={() => { onSelect(s.id); setOpen(false) }}
              className={`w-full text-left px-3 py-2 hover:bg-[#0a0a1a]
                         ${s.id === activeSessionId ? 'bg-[#0a0a1a]' : ''}`}
            >
              <div className={`text-[10px] font-mono truncate ${s.id === activeSessionId ? 'text-[#00e5ff]' : 'text-[#c8c8e0]'}`}>
                {s.title ? truncate(s.title, 30) : truncate(s.id)}
              </div>
              <div className="text-[8px] text-[#5a5a8a] font-mono">
                {s.id === activeSessionId && '• ACTIVE · '}{truncate(s.id, 18)}
              </div>
            </button>
          ))}

          {!loading && sessions.length === 0 && (
            <div className="px-3 py-2 text-[9px] text-[#5a5a8a]">No sessions found</div>
          )}
        </div>
      )}
    </div>
  )
}