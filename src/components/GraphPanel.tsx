import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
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

// Extract unique folders, tags, and communities from graph data
function extractFilters(nodes: GraphNode[]) {
  const folders = new Set<string>()
  const tags = new Set<string>()
  const communities = new Set<string>()

  nodes.forEach(node => {
    // Extract folder from path (e.g., "Infrastructure/Jarvis-Hub" -> "Infrastructure")
    if (node.name.includes('/')) {
      const folder = node.name.substring(0, node.name.lastIndexOf('/'))
      folders.add(folder)
    } else {
      folders.add('root')
    }

    // Extract tags from node metadata
    if (node.tags && Array.isArray(node.tags)) {
      node.tags.forEach(tag => tags.add(tag))
    }
  })

  // Community detection placeholder - could use force-graph's community detection
  // For now, we'll leave empty or use folder as community proxy

  return {
    folders: Array.from(folders).sort(),
    tags: Array.from(tags).sort(),
    communities: Array.from(communities).sort(),
  }
}

export function GraphPanel({ graph, loading, error, onReload }: Props) {
  const fgRef = useRef<any>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null)
  const [drawerContent, setDrawerContent] = useState<string | null>(null)
  const [drawerLoading, setDrawerLoading] = useState(false)
  const [filter, setFilter] = useState('')
  const [folderFilter, setFolderFilter] = useState<string>('all')
  const [tagFilter, setTagFilter] = useState<string>('all')
  const [communityFilter, setCommunityFilter] = useState<string>('all')
  const [minConnections, setMinConnections] = useState<number>(0)
  const [view3d, setView3d] = useState(true)
  const [graphKey, setGraphKey] = useState(0)
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 })

  // Extract filter options from graph data
  const filterOptions = useMemo(() => extractFilters(graph.nodes), [graph.nodes])

  // ResizeObserver to track panel size
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect
        if (width > 0 && height > 0) {
          setContainerSize({ width, height })
        }
      }
    })

    resizeObserver.observe(panel)
    return () => resizeObserver.disconnect()
  }, [])

  // Filter nodes
  const filtered = useMemo(() => {
    let filteredIds = new Set<string>()

    // Start with all nodes
    if (!filter.trim() && folderFilter === 'all' && tagFilter === 'all' && communityFilter === 'all' && minConnections === 0) {
      filteredIds = new Set(graph.nodes.map(n => n.id))
    } else {
      // Apply text filter
      let candidateIds = filter.trim()
        ? new Set(graph.nodes.filter(n => fuzzyMatch(n.name, filter)).map(n => n.id))
        : new Set(graph.nodes.map(n => n.id))

      // Apply folder filter
      if (folderFilter !== 'all') {
        candidateIds = new Set(
          [...candidateIds].filter(id => {
            const node = graph.nodes.find(n => n.id === id)
            if (!node) return false
            const folder = node.name.includes('/') ? node.name.substring(0, node.name.lastIndexOf('/')) : 'root'
            return folder === folderFilter
          })
        )
      }

      // Apply tag filter
      if (tagFilter !== 'all') {
        candidateIds = new Set(
          [...candidateIds].filter(id => {
            const node = graph.nodes.find(n => n.id === id)
            if (!node) return false
            return node.tags && node.tags.includes(tagFilter)
          })
        )
      }

      // Apply min connections filter
      if (minConnections > 0) {
        // Count connections for each node
        const connectionCount = new Map<string, number>()
        graph.links.forEach(l => {
          const lk = l as any
          const src = typeof lk.source === 'object' ? lk.source.id : lk.source
          const tgt = typeof lk.target === 'object' ? lk.target.id : lk.target
          connectionCount.set(src, (connectionCount.get(src) || 0) + 1)
          connectionCount.set(tgt, (connectionCount.get(tgt) || 0) + 1)
        })
        candidateIds = new Set(
          [...candidateIds].filter(id => (connectionCount.get(id) || 0) >= minConnections)
        )
      }

      filteredIds = candidateIds
    }

    return {
      nodes: graph.nodes.filter(n => filteredIds.has(n.id)),
      links: graph.links.filter(l => {
        const lk = l as any
        const src = typeof lk.source === 'object' ? lk.source.id : lk.source
        const tgt = typeof lk.target === 'object' ? lk.target.id : lk.target
        return filteredIds.has(src) && filteredIds.has(tgt)
      }),
    }
  }, [graph, filter, folderFilter, tagFilter, communityFilter, minConnections])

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
    width: containerSize.width || undefined,
    height: containerSize.height || undefined,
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
    width: containerSize.width || undefined,
    height: containerSize.height || undefined,
  }

  return (
    <div className="h-full flex flex-col" ref={panelRef}>
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#1a1a4e]">
        <span className="text-[10px] tracking-[0.25em] text-[#5a5a8a]">OBSIDIAN GRAPH</span>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="FILTER NODES..."
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px]
                       text-[#c8c8e0] w-32 outline-none focus:border-[#00e5ff] transition-colors
                       placeholder:text-[#3a3a5a]"
          />
          <select
            value={folderFilter}
            onChange={e => setFolderFilter(e.target.value)}
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px]
                       text-[#c8c8e0] outline-none focus:border-[#00e5ff] transition-colors
                       w-32"
          >
            <option value="all">ALL FOLDERS</option>
            {filterOptions.folders.map(f => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
          <select
            value={tagFilter}
            onChange={e => setTagFilter(e.target.value)}
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px]
                       text-[#c8c8e0] outline-none focus:border-[#00e5ff] transition-colors
                       w-24"
          >
            <option value="all">ALL TAGS</option>
            {filterOptions.tags.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={communityFilter}
            onChange={e => setCommunityFilter(e.target.value)}
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px]
                       text-[#c8c8e0] outline-none focus:border-[#00e5ff] transition-colors
                       w-28"
          >
            <option value="all">ALL COMMUNITIES</option>
            {filterOptions.communities.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="number"
            placeholder="MIN CONN"
            value={minConnections}
            onChange={e => setMinConnections(Number(e.target.value))}
            min={0}
            max={100}
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px]
                       text-[#c8c8e0] w-16 outline-none focus:border-[#00e5ff] transition-colors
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

        {filtered.nodes.length > 0 && (
          <div className="absolute inset-0 z-10" ref={fgRef}>
            {view3d
              ? <ForceGraph3D {...props3D} key={`3d-${graphKey}`} />
              : <ForceGraph2D {...props2D} key={`2d-${graphKey}`} />}
          </div>
        )}

        {!loading && !error && filtered.nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-[#5a5a8a] text-[10px]">No nodes match current filters</p>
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