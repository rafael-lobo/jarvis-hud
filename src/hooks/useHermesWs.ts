import { useState, useRef, useCallback, useEffect } from 'react'
import type { LogEntry } from '../types'
import { getHermesConfig, fetchAuthToken } from '../services/hermesApi'

interface WsMessage {
  jsonrpc: '2.0'
  method?: string
  params?: any
  id?: string | number
  result?: any
  error?: any
}

export type StreamState = 'idle' | 'thinking' | 'streaming' | 'tool_use' | 'error'

const RECONNECT_BASE_MS = 1000
const RECONNECT_MAX_MS = 30000
const HEARTBEAT_INTERVAL_MS = 25000

export function useHermesWs() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sessionId, setSessionIdState] = useState<string | null>(null)
  const sessionIdRef = useRef<string | null>(null)
  const [connectAttempts, setConnectAttempts] = useState(0)

  const wsRef = useRef<WebSocket | null>(null)
  const rpcIdRef = useRef(0)
  const pendingRef = useRef<Map<string, (err: any, result: any) => void>>(new Map())
  const handlersRef = useRef<Array<(event: string, payload: any) => void>>([])
  const readyResolveRef = useRef<(() => void) | null>(null)
  const readyPromiseRef = useRef<Promise<void> | null>(null)
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const stoppedRef = useRef(false)
  // Track current RPC being waited on so we can reject it on reconnect
  const pendingRpcRef = useRef<{ reject: (err: Error) => void } | null>(null)
  const attemptRef = useRef(0)
  const connectFnRef = useRef<(() => void) | null>(null)
  const sessionBoundRef = useRef(false)
  // Track if we're in the middle of switching sessions
  const switchingSessionRef = useRef(false)
  // Track intentional WebSocket closes (session switch, manual reconnect)
  const intentionalCloseRef = useRef(false)

  const config = getHermesConfig()

  const log = useCallback((level: LogEntry['level'], message: string) => {
    setLogs((prev) => [...prev.slice(-499), { id: crypto.randomUUID(), timestamp: Date.now(), level, message }])
  }, [])

  const cancelReconnect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }
  }, [])

  const startHeartbeat = useCallback(() => {
    stopHeartbeat()
    // Keep connection alive with periodic no-op
    heartbeatTimerRef.current = setInterval(() => {
      const ws = wsRef.current
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ jsonrpc: '2.0', method: 'ping', id: 'hb' }))
      }
    }, HEARTBEAT_INTERVAL_MS)
  }, [])

  const stopHeartbeat = useCallback(() => {
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current)
      heartbeatTimerRef.current = null
    }
  }, [])

  // Close existing WebSocket without marking as stopped (for session switching)
  const closeWs = useCallback(() => {
    if (wsRef.current) {
      console.log('[Jarvis Hub] Closing existing WebSocket')
      intentionalCloseRef.current = true
      wsRef.current.close()
      wsRef.current = null
    }
    setIsConnected(false)
    stopHeartbeat()
  }, [stopHeartbeat])

  const scheduleReconnect = useCallback(() => {
    if (stoppedRef.current) return
    cancelReconnect()
    const delay = Math.min(RECONNECT_BASE_MS * Math.pow(2, attemptRef.current), RECONNECT_MAX_MS)
    attemptRef.current++
    setConnectAttempts(attemptRef.current)
    reconnectTimerRef.current = setTimeout(() => {
      if (!stoppedRef.current) connectFnRef.current?.()
    }, delay)
  }, [cancelReconnect])

  // We define rpc as a standalone inner function so connect() can use it without circular deps
  const rpcRef = useRef<((method: string, params: any) => Promise<any>) | null>(null)

  const doConnect = useCallback(() => {
    if (stoppedRef.current) return
    cancelReconnect()

    // Close any existing WebSocket before creating a new one
    closeWs()

    // Create a fresh ready promise for this connection attempt
    readyPromiseRef.current = new Promise<void>((resolve) => {
      readyResolveRef.current = resolve
    })

    const wsUrl = `${config.wsUrl}/api/ws?token=${config.authToken}`
    console.log('[Jarvis Hub] Connecting to Hermes WS:', wsUrl)
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      console.log('[Jarvis Hub] Hermes WS connected')
      setIsConnected(true)
      setError(null)
      attemptRef.current = 0
      setConnectAttempts(0)
      startHeartbeat()
    }

    ws.onmessage = async (msg) => {
      try {
        const frame: WsMessage = JSON.parse(msg.data)

        // JSON-RPC response
        if (frame.id && pendingRef.current.has(String(frame.id))) {
          const cb = pendingRef.current.get(String(frame.id))!
          pendingRef.current.delete(String(frame.id))
          if (frame.error) cb(frame.error, null)
          else cb(null, frame.result)
          return
        }

        // Event
        if (frame.method === 'event' && frame.params) {
          const { type, payload } = frame.params

          // Handle gateway.ready — establish a session
          if (type === 'gateway.ready' && !stoppedRef.current) {
            log('info', 'Hermes terminal connected')
            console.log('[Jarvis Hub] gateway.ready received, sessionIdRef:', sessionIdRef.current, 'switching:', switchingSessionRef.current)
            const establishSession = async () => {
              try {
                const rpc = rpcRef.current
                if (!rpc) return
                if (sessionIdRef.current) {
                  console.log('[Jarvis Hub] Resuming session:', sessionIdRef.current)
                  const result = await rpc('session.resume', { session_id: sessionIdRef.current })
                  console.log('[Jarvis Hub] session.resume result:', result)
                  setSessionIdState(result?.session_id || config.sessionId)
                } else {
                  console.log('[Jarvis Hub] Creating new session')
                  const result = await rpc('session.create', { cols: 80 })
                  console.log('[Jarvis Hub] session.create result:', result)
                  setSessionIdState(result?.session_id || config.sessionId)
                }
                sessionBoundRef.current = true
              } catch (err) {
                console.error('[Jarvis Hub] Failed to create/resume session:', err)
                log('error', `Failed to create/resume session: ${err instanceof Error ? err.message : String(err)}`)
              } finally {
                readyResolveRef.current?.()
              }
            }
            await establishSession()
          }

          // Only log tool/status/error events to terminal. message.delta and
          // message.complete are NOT logged here — useHermesStream accumulates
          // them into streamingText for live display, so logging them here too
          // would duplicate every token.
          const loggableEvents = ['tool.start', 'tool.complete', 'status.update', 'error']
          if (loggableEvents.includes(type)) {
            log('data', payload?.text || JSON.stringify(payload))
          }

          // Forward to external handlers (for stream state)
          for (const h of handlersRef.current) h(type, payload)
        }
      } catch (err) {
        console.error('[Jarvis Hub] WS parse error:', err)
      }
    }

    ws.onclose = (e) => {
      console.log('[Jarvis Hub] WS closed:', e.code, e.reason, 'intentional:', intentionalCloseRef.current)
      setIsConnected(false)
      stopHeartbeat()
      // Reject any pending RPC so the caller doesn't hang forever
      if (pendingRpcRef.current) {
        pendingRpcRef.current.reject(new Error('WebSocket closed'))
        pendingRpcRef.current = null
      }
      // Reject all pending callbacks
      for (const [, cb] of pendingRef.current) {
        cb(new Error('WebSocket closed'), null)
      }
      pendingRef.current.clear()
      // Mark this connection as done; schedule reconnect unless stopped or intentional close
      if (!stoppedRef.current && !intentionalCloseRef.current) {
        scheduleReconnect()
      }
      intentionalCloseRef.current = false
    }

    ws.onerror = (err) => {
      // onclose follows onerror, so we let onclose handle it
      console.error('[Jarvis Hub] WS error:', err)
      setError('WebSocket connection error')
    }
  }, [config, log, cancelReconnect, scheduleReconnect, startHeartbeat, stopHeartbeat])

  // Store doConnect in ref so scheduleReconnect can call latest version
  connectFnRef.current = doConnect

  const rpc = useCallback(async (method: string, params: any): Promise<any> => {
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket not connected')
    }

    // Wait for ready (gateway.ready + session.resume/create)
    if (method !== 'session.resume' && method !== 'session.create') {
      await readyPromiseRef.current
      // Also wait for session to be bound to this WebSocket
      while (!sessionBoundRef.current) {
        await new Promise(r => setTimeout(r, 50))
      }
    }

    if (ws.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket closed')
    }

    return new Promise((resolve, reject) => {
      const id = String(++rpcIdRef.current)
      pendingRef.current.set(id, (err: any, result: any) => {
        if (err) reject(err)
        else resolve(result)
      })
      pendingRpcRef.current = { reject }
      ws!.send(JSON.stringify({ jsonrpc: '2.0', method, params, id }))
    })
  }, [])

  // Expose rpc via ref so doConnect can call it
  rpcRef.current = rpc

  const onEvent = useCallback((handler: (event: string, payload: any) => void) => {
    handlersRef.current.push(handler)
    return () => {
      handlersRef.current = handlersRef.current.filter(h => h !== handler)
    }
  }, [])

  const sendCommand = useCallback(async (command: string) => {
    log('info', `> ${command}`)
    console.log('[Jarvis Hub] sendCommand, sessionId:', sessionId, 'config.sessionId:', config.sessionId)
    try {
      const sid = sessionId || config.sessionId
      await rpc('prompt.submit', {
        session_id: sid,
        text: command,
      })
    } catch (err: any) {
      console.error('[Jarvis Hub] sendCommand error:', err)
      log('error', String(err?.message || err))
    }
  }, [log, rpc, sessionId, config.sessionId])

  // Wrapped setSessionId: force full WS reconnect when session changes
  // This is more reliable than session.resume on an active connection
  const setSessionId = useCallback(async (newId: string | null) => {
    console.log('[Jarvis Hub] setSessionId called:', newId)
    sessionIdRef.current = newId
    setSessionIdState(newId)
    sessionBoundRef.current = false
    
    // Force reconnect on session change - this ensures clean session binding
    if (!stoppedRef.current) {
      switchingSessionRef.current = true
      doConnect()
      try {
        await readyPromiseRef.current
        sessionBoundRef.current = true
        console.log('[Jarvis Hub] Session bound after reconnect:', newId)
      } catch (err) {
        console.error('[Jarvis Hub] Failed to bind session after reconnect:', err)
        log('error', `Session bind failed: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        switchingSessionRef.current = false
      }
    }
  }, [log, doConnect])

  // Define connect/disconnect FIRST so they can be used in useEffect below
  const connect = useCallback(async () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return
    // Fetch auth token if not yet available
    if (!config.authToken) {
      await fetchAuthToken()
    }
    stoppedRef.current = false
    attemptRef.current = 0
    setConnectAttempts(0)
    cancelReconnect()
    doConnect()
  }, [doConnect, cancelReconnect])

  const disconnect = useCallback(() => {
    stoppedRef.current = true
    cancelReconnect()
    stopHeartbeat()
    if (wsRef.current) {
      intentionalCloseRef.current = true
      wsRef.current.close()
      wsRef.current = null
    }
    setIsConnected(false)
    sessionBoundRef.current = false
  }, [cancelReconnect, stopHeartbeat])

  // Auto-connect on mount (connect() handles token fetching internally)
  useEffect(() => {
    connect()
    return () => disconnect()
  }, [connect, disconnect])

  // Load initial history on mount
  useEffect(() => {
    reloadHistory(sessionId || config.sessionId)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Load history for a given session via REST
  const reloadHistory = useCallback(async (sid: string) => {
    setLogs([])
    try {
      if (!config.authToken) await fetchAuthToken()
      const res = await fetch(
        `${config.baseUrl}/api/sessions/${sid}/messages?limit=10`,
        { headers: { 'Authorization': `Bearer ${config.authToken}` } }
      )
      if (res.ok) {
        const data = await res.json()
        const messages = (data.messages || []).slice(-10)
        for (const msg of messages) {
          if (msg.role === 'assistant' && msg.content) {
            log('data', msg.content)
          } else if (msg.role === 'tool' && msg.content) {
            log('info', `Tool: ${msg.content.substring(0, 200)}`)
          } else if (msg.role === 'user' && msg.content) {
            log('info', `> ${msg.content}`)
          }
        }
      }
    } catch (err) {
      console.error('[Jarvis Hub] load history error:', err)
    }
  }, [config, log])

  return { logs, isConnected, error, sessionId, setSessionId, connectAttempts, sendCommand, disconnect, onEvent, rpc, reloadHistory }
}