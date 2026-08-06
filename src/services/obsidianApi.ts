import type { GraphData, ObsidianConfig } from '../types'

const defaultConfig: ObsidianConfig = {
  baseUrl: 'http://localhost:3001',
  apiKey: ''
}

let config: ObsidianConfig = { ...defaultConfig }

export function setObsidianConfig(c: Partial<ObsidianConfig>) {
  config = { ...config, ...c }
}

export function getObsidianConfig() {
  return config
}

export async function fetchGraphData(): Promise<GraphData> {
  const res = await fetch(`${config.baseUrl}/api/graph`)
  if (!res.ok) throw new Error(`Graph API: ${res.status}`)
  return res.json()
}

export async function getFile(path: string): Promise<string> {
  const res = await fetch(`${config.baseUrl}/api/files/${encodeURI(path)}`)
  if (!res.ok) throw new Error(`File API: ${res.status}`)
  const data = await res.json()
  return data.content
}

export async function fetchVaultFiles(): Promise<string[]> {
  const res = await fetch(`${config.baseUrl}/api/files`)
  if (!res.ok) throw new Error(`Files API: ${res.status}`)
  return res.json()
}
