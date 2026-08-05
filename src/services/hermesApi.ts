import type { LogEntry, HermesConfig, SessionInfo } from '../types'

const defaultConfig: HermesConfig = {
  baseUrl: '',
  wsUrl: 'ws://localhost:8000',
  sessionId: '20260805_022205_5e5b48a7',
  authToken: ''
}

let config: HermesConfig = { ...defaultConfig }
let tokenFetchPromise: Promise<string> | null = null

export function setHermesConfig(c: Partial<HermesConfig>) {
  config = { ...config, ...c }
}

export function getHermesConfig() {
  return config
}

// Auto-fetch auth token from Hermes dashboard HTML
export async function fetchAuthToken(): Promise<string> {
  if (tokenFetchPromise) return tokenFetchPromise

  tokenFetchPromise = (async () => {
    try {
      const res = await fetch('/__hermes')
      if (!res.ok) throw new Error(`Failed to fetch dashboard: ${res.status}`)
      const html = await res.text()
      const match = html.match(/__HERMES_SESSION_TOKEN__="([^"]+)"/)
      if (!match) throw new Error('Token not found in dashboard HTML')
      const token = match[1]
      config.authToken = token
      console.log('[Hermes] Auto-fetched auth token:', token.substring(0, 12) + '...')
      return token
    } catch (err) {
      tokenFetchPromise = null
      throw err
    }
  })()

  return tokenFetchPromise
}

const headers = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${config.authToken}`
})

// ── Session listing ────────────────────────────────────────────────

export async function listSessions(): Promise<SessionInfo[]> {
  await ensureToken()
  const res = await fetch(
    `${config.baseUrl}/api/sessions?limit=100&order=recent`,
    { headers: headers() }
  )
  if (!res.ok) throw new Error(`Failed to list sessions: ${res.status}`)
  const data = await res.json()
  return data.sessions || []
}

// Ensure token is fetched before making REST calls
async function ensureToken() {
  if (!config.authToken) {
    await fetchAuthToken()
  }
}

// ── WebSocket connection ──────────────────────────────────────────────

type EventHandler = (event: string, payload: any) => void
type RpcCallback = (err: any, result: any) => void

interface WsConnection {
  ws: WebSocket
  rpcId: number
  pending: Map<string, RpcCallback>
  handlers: EventHandler[]
  stopped: boolean
  sessionId: string | null
  ready: Promise<void>
  resolveReady: () => void
}

export let connection: WsConnection | null = null

function nextRpcId(conn: WsConnection): string {
  return String(++conn.rpcId)
}

function connectWs(onEvent: EventHandler): WsConnection {
  let resolveReady: () => void = () => {}
  const ready = new Promise<void>((resolve) => { resolveReady = resolve })

  const conn: WsConnection = {
    ws: new WebSocket(`${config.wsUrl}/api/ws?token=${config.authToken}`),
    rpcId: 0,
    pending: new Map(),
    handlers: [onEvent],
    stopped: false,
    sessionId: null,
    ready,
    resolveReady,
  }

  conn.ws.onopen = () => {
    console.log('[Hermes WS] connected')
  }

  conn.ws.onmessage = (msg) => {
    try {
      const frame = JSON.parse(msg.data)
      // JSON-RPC response
      if (frame.id && conn.pending.has(frame.id)) {
        const cb = conn.pending.get(frame.id)!
        conn.pending.delete(frame.id)
        if (frame.error) cb(frame.error, null)
        else cb(null, frame.result)
        return
      }
      // Event
      if (frame.method === 'event' && frame.params) {
        const { type, payload } = frame.params
        // Handle gateway.ready — resume session
        if (type === 'gateway.ready' && !conn.stopped) {
          rpc(conn, 'session.resume', {
            session_id: config.sessionId,
            cols: 80,
            omit_messages: true,
          }).then((result: any) => {
            conn.sessionId = result?.session_id || config.sessionId
          }).catch(() => {
            // resume failed, still mark ready
          }).finally(() => {
            conn.resolveReady()
          })
        }
        for (const h of conn.handlers) h(type, payload)
      }
    } catch (err) {
      console.error('[Hermes WS] parse error:', err)
    }
  }

  conn.ws.onclose = (e) => {
    console.log('[Hermes WS] closed:', e.code, e.reason)
    conn.stopped = true
    conn.resolveReady() // unblock any pending sends
  }

  conn.ws.onerror = (err) => {
    console.error('[Hermes WS] error:', err)
  }

  return conn
}

function rpc(conn: WsConnection, method: string, params: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const id = nextRpcId(conn)
    conn.pending.set(id, (err, result) => {
      if (err) reject(err)
      else resolve(result)
    })
    conn.ws.send(JSON.stringify({ jsonrpc: '2.0', method, params, id }))
  })
}

// ── Public API ────────────────────────────────────────────────────────

export function createTerminalStream(
  onLog: (entry: LogEntry) => void,
  _onDone?: () => void,
): { stop: () => void } {
  let stopped = false
  let hasConnected = false
  let wsConnected = false
  let conn: WsConnection | null = null
  let restPollTimer: ReturnType<typeof setTimeout> | null = null

  const log = (level: LogEntry['level'], message: string) => {
    onLog({ id: crypto.randomUUID(), timestamp: Date.now(), level, message })
  }

  const onEvent = (type: string, payload: any) => {
    switch (type) {
      case 'gateway.ready':
        if (!hasConnected) {
          hasConnected = true
          wsConnected = true
          log('info', 'Hermes terminal connected')
        }
        break
      case 'turn.start':
        break
      case 'message.delta':
        if (payload?.text) log('data', payload.text)
        break
      case 'message.complete':
        if (payload?.text) log('data', payload.text)
        break
      case 'reasoning.delta':
      case 'thinking.delta':
        if (payload?.text) log('info', payload.text)
        break
      case 'tool.start':
        if (payload?.tool_name || payload?.name) {
          log('info', `Tool: ${payload.tool_name || payload.name}`)
        }
        break
      case 'tool.complete':
        if (payload?.tool_name || payload?.name) {
          log('info', `Tool done: ${payload.tool_name || payload.name}`)
        }
        break
      case 'turn.end':
        break
      case 'status.update':
        if (payload?.text) log('info', payload.text)
        break
      case 'error':
        log('error', payload?.message || 'Unknown error')
        break
    }
  }

  const load = async () => {
    // Load initial history via REST
    try {
      await ensureToken()
      const res = await fetch(
        `${config.baseUrl}/api/sessions/${config.sessionId}/messages?limit=10`,
        { headers: headers() }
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
      console.error('[Hermes] initial load error:', err)
    }

    if (stopped) return

    // Connect WebSocket
    try {
      conn = connectWs(onEvent)
      connection = conn
      // WS timeout: if WS hasn't connected in 10s, fall back to REST polling
      setTimeout(() => {
        if (stopped) return
        if (!hasConnected && (!conn || conn.ws.readyState > WebSocket.OPEN)) {
          restPoll()
        }
      }, 10000)
    } catch (err) {
      console.error('[Hermes] WS error:', err)
      restPoll()
    }
  }

  // REST polling fallback — only runs if the WebSocket never connected
  let lastMessageId = 0
  const restPoll = async () => {
    if (stopped || wsConnected) return
    try {
      await ensureToken()
      const res = await fetch(
        `${config.baseUrl}/api/sessions/${config.sessionId}/messages`,
        { headers: headers() }
      )
      if (res.ok) {
        const data = await res.json()
        const messages = data.messages || []
        if (!hasConnected) {
          hasConnected = true
          log('info', 'Hermes terminal connected')
        }
        for (const msg of messages) {
          if (msg.id > lastMessageId) {
            lastMessageId = msg.id
            if (msg.role === 'assistant' && msg.content) {
              log('data', msg.content)
            } else if (msg.role === 'tool' && msg.content) {
              log('info', `Tool: ${msg.content.substring(0, 200)}`)
            } else if (msg.role === 'user' && msg.content) {
              log('info', `> ${msg.content}`)
            }
          }
        }
      }
    } catch (err) {
      console.error('[Hermes] poll error:', err)
    }
    if (!stopped) restPollTimer = setTimeout(restPoll, 2000)
  }

  load()

  return {
    stop: () => {
      stopped = true
      if (restPollTimer) clearTimeout(restPollTimer)
      if (connection && !connection.stopped) {
        connection.stopped = true
        connection.ws.close()
      }
      connection = null
    }
  }
}

export function sendCommand(command: string): Promise<Response> {
  const conn = connection
  if (!conn || conn.stopped) {
    console.log('[Hermes] No WS, command queued locally:', command)
    return Promise.resolve(new Response(JSON.stringify({ ok: true, queued: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }))
  }

  // Ensure token is fresh before sending
  return ensureToken().then(() => {
    // Wait for connection to be ready (gateway.ready + session.resume)
    return conn.ready.then(() => {
      if (conn.stopped || conn.ws.readyState !== WebSocket.OPEN) {
        throw new Error('WebSocket closed')
      }
      const sid = conn.sessionId || config.sessionId
      return rpc(conn, 'prompt.submit', {
        session_id: sid,
        text: command,
      }).then((result) => {
        return new Response(JSON.stringify({ ok: true, ...result }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      })
    })
  }).catch((err) => {
    console.error('[Hermes] send error:', err)
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  })
}