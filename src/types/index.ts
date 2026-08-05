export type SystemState = 'idle' | 'thinking' | 'speaking' | 'listening' | 'error' | 'tool_use'

export type StreamState = 'idle' | 'thinking' | 'streaming' | 'tool_use' | 'error'

export interface LogEntry {
  id: string
  timestamp: number
  level: 'info' | 'warn' | 'error' | 'data'
  message: string
}

export interface GraphNode {
  id: string
  name: string
  val?: number
  color?: string
}

export interface GraphLink {
  source: string
  target: string
}

export interface GraphData {
  nodes: GraphNode[]
  links: GraphLink[]
}

export interface HermesConfig {
  baseUrl: string
  wsUrl: string
  sessionId: string
  authToken: string
}

export interface ObsidianConfig {
  baseUrl: string
  apiKey: string
}
