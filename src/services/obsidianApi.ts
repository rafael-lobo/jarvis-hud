import type { GraphData, ObsidianConfig } from '../types'

const defaultConfig: ObsidianConfig = {
  baseUrl: '/api/obsidian',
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
  const res = await fetch(`${config.baseUrl}/graph`)
  if (!res.ok) throw new Error(`Graph API: ${res.status}`)
  return res.json()
}

export async function getFile(path: string): Promise<string> {
  const res = await fetch(`${config.baseUrl}/files/${encodeURIComponent(path)}`)
  if (!res.ok) throw new Error(`File API: ${res.status}`)
  const data = await res.json()
  return data.content
}

export async function fetchVaultFiles(): Promise<string[]> {
  const res = await fetch(`${config.baseUrl}/files`)
  if (!res.ok) throw new Error(`Files API: ${res.status}`)
  return res.json()
}
