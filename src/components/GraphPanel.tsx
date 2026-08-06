import { useState, useRef, useCallback, useEffect } from 'react'
import type { GraphData, GraphNode } from '../types'
import ForceGraph2D from 'react-force-graph-2d'
import ForceGraph3D from 'react-force-graph-3d'
import { getFile } from '../services/obsidianApi'

interface Props {
  graph: GraphData
  loading: boolean
  error: string | null
  onReload: () => void
}

function fuzzyMatch(text: string, query: string) {
  const lower = text.toLowerCase()
  const q = query.toLowerCase()
  let qi = 0
  for (let i = 0; i < lower.length && qi < q.length; i++) {
    if (lower[i] === q[qi]) qi++
  }
  return qi === q.length
}

export function GraphPanel({ graph, loading, error, onReload }: Props) {
  const fgRef = useRef<any>(null)
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null)
  const [drawerContent, setDrawerContent] = useState<string | null>(null)
  const [drawerLoading, setDrawerLoading] = useState(false)
  const [filter, setFilter] = useState('')
  const [view3d, setView3d] = useState(true)
  const [graphKey, setGraphKey] = useState(0)

  // Filter nodes
  const filtered = filter.trim()
    ? (() => {
        const filteredIds = new Set(graph.nodes.filter(n => fuzzyMatch(n.name, filter)).map(n => n.id))
        return {
          nodes: graph.nodes.filter(n => filteredIds.has(n.id)),
          links: graph.links.filter(l => {
            const lk = l as any
            const src = typeof lk.source === 'object' ? lk.source.id : lk.source
            const tgt = typeof lk.target === 'object' ? lk.target.id : lk.target
            return filteredIds.has(src) && filteredIds.has(tgt)
          }),
        }
      })()
    : graph

  // Auto-center on data load/change
  useEffect(() => {
    if (filtered.nodes.length > 0 && fgRef.current) {
      fgRef.current.zoomToFit(600, 0.8)
    }
  }, [filtered, graphKey])

  const handleNodeClick = useCallback(async (node: any) => {
    if (!view3d) {
      fgRef.current?.centerAt(node.x, node.y, 400)
      fgRef.current?.zoom(2.5, 400)
    } else {
      fgRef.current?.centerAt(node.x, node.y, node.z || 0, 400)
      fgRef.current?.zoom(2.5, 400)
    }
    setSelectedNode(node)
    setDrawerLoading(true)
    setDrawerContent(null)
    try {
      const content = await getFile(node.name as string)
      setDrawerContent(content)
    } catch {
      setDrawerContent('(file not found)')
    }
    setDrawerLoading(false)
  }, [view3d])

  const closeDrawer = useCallback(() => {
    setSelectedNode(null)
    setDrawerContent(null)
  }, [])

  const handleReload = useCallback(() => {
    setGraphKey(k => k + 1)
    onReload()
  }, [onReload])

  // Escape key to close drawer
  useEffect(() => {
    if (!selectedNode) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') closeDrawer() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [selectedNode, closeDrawer])

  // 2D: Obsidian-like calm, stable graph
  const props2D = {
    ref: fgRef,
    graphData: filtered,
    nodeLabel: undefined, // No labels - clean visualization
    nodeColor: () => '#00e5ff',
    linkColor: () => '#1a1a4e',
    linkWidth: 0.5,
    linkDirectionalParticles: 0, // No particles - calmer
    backgroundColor: '#0a0a1a',
    d3VelocityDecay: 0.4, // More damping
    d3AlphaDecay: 0.02,
    d3AlphaMin: 0.001, // Stop simulation when settled
    cooldownTicks: 200, // Longer cooldown then freeze
    onNodeClick: handleNodeClick,
    enableNodeDrag: true,
    width: undefined,
    height: undefined,
  }

  // 3D: Fixed camera controls, auto-center
  const props3D = {
    ref: fgRef,
    graphData: filtered,
    nodeLabel: 'name',
    nodeColor: () => '#00e5ff',
    linkColor: () => '#1a1a4e',
    linkWidth: 0.5,
    linkDirectionalParticles: 1,
    linkDirectionalParticleSpeed: 0.005,
    linkDirectionalParticleColor: () => '#00e5ff',
    backgroundColor: '#0a0a1a',
    d3VelocityDecay: 0.3,
    d3AlphaDecay: 0.02,
    d3AlphaMin: 0.001,
    cooldownTicks: 150,
    onNodeClick: handleNodeClick,
    enableNodeDrag: true,
    enableNavigationControls: true, // Show zoom/rotate buttons
    width: undefined,
    height: undefined,
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#1a1a4e]">
        <span className="text-[10px] tracking-[0.25em] text-[#5a5a8a]">OBSIDIAN GRAPH</span>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="FILTER NODES..."
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px]
                       text-[#c8c8e0] w-32 outline-none focus:border-[#00e5ff] transition-colors
                       placeholder:text-[#3a3a5a]"
          />
          <button
            onClick={() => setView3d(v => !v)}
            className="text-[9px] text-[#5a5a8a] hover:text-[#00e5ff] transition-colors cursor-pointer w-6 text-center"
            title="Toggle 2D/3D"
          >
            {view3d ? '3D' : '2D'}
          </button>
          <button
            onClick={handleReload}
            disabled={loading}
            className="text-[9px] text-[#5a5a8a] hover:text-[#00e5ff] transition-colors cursor-pointer
                       disabled:opacity-30"
          >
            {loading ? 'LOADING...' : '⟳ REFRESH'}
          </button>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden">
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a1a]/80 z-10">
            <div className="text-center px-4">
              <p className="text-[#ff1744] text-xs mb-2">GRAPH OFFLINE</p>
              <p className="text-[#5a5a8a] text-[10px] mb-3">{error}</p>
              <button
                onClick={handleReload}
                className="text-[10px] px-3 py-1 border border-[#1a1a4e] rounded
                           text-[#00e5ff] hover:border-[#00e5ff] transition-colors cursor-pointer"
              >
                RETRY
              </button>
            </div>
          </div>
        )}

        {loading && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a1a]/60 z-10">
            <span className="text-[#5a5a8a] text-[10px] tracking-wider">LOADING GRAPH...</span>
          </div>
        )}

        {graph.nodes.length > 0 && (
          view3d
            ? <ForceGraph3D {...props3D} key={`3d-${graphKey}`} />
            : <ForceGraph2D {...props2D} key={`2d-${graphKey}`} />
        )}

        {!loading && !error && graph.nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-[#5a5a8a] text-[10px]">No graph data available</p>
          </div>
        )}

        {/* Side drawer */}
        <div
          className={`absolute top-0 right-0 h-full w-80 bg-[#0a0a1a]/95 border-l border-[#1a1a4e]
                      flex flex-col transition-transform duration-300 ease-in-out z-20
                      ${selectedNode ? 'translate-x-0' : 'translate-x-full'}`}
        >
          {selectedNode && (
            <>
              <div className="flex items-center justify-between px-4 py-2 border-b border-[#1a1a4e] shrink-0">
                <span className="text-[10px] tracking-[0.15em] text-[#00e5ff] truncate">
                  {selectedNode.name}
                </span>
                <button
                  onClick={closeDrawer}
                  className="text-[#5a5a8a] hover:text-[#ff1744] transition-colors cursor-pointer text-xs ml-2"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                {drawerLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <span className="text-[#5a5a8a] text-[10px] tracking-wider">LOADING...</span>
                  </div>
                ) : (
                  <pre className="text-[11px] text-[#c8c8e0] font-mono whitespace-pre-wrap break-words leading-relaxed">
                    {drawerContent}
                  </pre>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}