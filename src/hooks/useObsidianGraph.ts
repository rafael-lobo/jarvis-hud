import { useState, useEffect, useCallback } from 'react'
import type { GraphData } from '../types'
import { fetchGraphData } from '../services/obsidianApi'

export function useObsidianGraph() {
  const [graph, setGraph] = useState<GraphData>({ nodes: [], links: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchGraphData()
      setGraph(data)
    } catch (err) {
      setError(String(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  return { graph, loading, error, reload: load }
}
