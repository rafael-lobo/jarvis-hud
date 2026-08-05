import { useState, useRef, useCallback, useEffect } from 'react'
import type { LogEntry } from '../types'
import { createTerminalStream, sendCommand } from '../services/hermesApi'

export function useHermesTerminal() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const streamRef = useRef<{ stop: () => void } | null>(null)
  const connectedRef = useRef(false)

  useEffect(() => {
    const stream = createTerminalStream((entry) => {
      setLogs((prev) => [...prev.slice(-499), entry])
      if (!connectedRef.current) {
        connectedRef.current = true
        setIsConnected(true)
        setError(null)
      }
    })
    streamRef.current = stream
    
    // Timeout to detect connection failure
    const timeout = setTimeout(() => {
      if (!connectedRef.current) {
        setError('Connection timeout - check Hermes dashboard')
      }
    }, 10000)
    
    return () => { 
      stream.stop(); 
      setIsConnected(false); 
      clearTimeout(timeout)
    }
  }, [])

  const submit = useCallback(async (command: string) => {
    setLogs((prev) => [
      ...prev,
      { id: crypto.randomUUID(), timestamp: Date.now(), level: 'info', message: `> ${command}` },
    ])
    try {
      await sendCommand(command)
    } catch (err) {
      setLogs((prev) => [
        ...prev,
        { id: crypto.randomUUID(), timestamp: Date.now(), level: 'error', message: String(err) },
      ])
    }
  }, [])

  return { logs, isConnected, error, submit }
}
