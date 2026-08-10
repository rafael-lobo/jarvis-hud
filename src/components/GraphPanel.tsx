import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import * as THREE from 'three'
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

function extractFilters(nodes: GraphNode[]) {
  const folders = new Set<string>()
  const tags = new Set<string>()
  const communities = new Set<string>()

  nodes.forEach(node => {
    if (node.name.includes('/')) {
      const folder = node.name.substring(0, node.name.lastIndexOf('/'))
      folders.add(folder)
    } else {
      folders.add('root')
    }

    if (node.tags && Array.isArray(node.tags)) {
      node.tags.forEach(tag => tags.add(tag))
    }
  })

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
  const [isMounted, setIsMounted] = useState(false)

  const filterOptions = useMemo(() => extractFilters(graph.nodes), [graph.nodes])

  useEffect(() => {
    setIsMounted(true)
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

  const filtered = useMemo(() => {
    let filteredIds = new Set<string>()

    if (!filter.trim() && folderFilter === 'all' && tagFilter === 'all' && communityFilter === 'all' && minConnections === 0) {
      filteredIds = new Set(graph.nodes.map(n => n.id))
    } else {
      let candidateIds = filter.trim()
        ? new Set(graph.nodes.filter(n => fuzzyMatch(n.name, filter)).map(n => n.id))
        : new Set(graph.nodes.map(n => n.id))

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

      if (tagFilter !== 'all') {
        candidateIds = new Set(
          [...candidateIds].filter(id => {
            const node = graph.nodes.find(n => n.id === id)
            if (!node) return false
            return node.tags && node.tags.includes(tagFilter)
          })
        )
      }

      if (minConnections > 0) {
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

  // Debug: log filtered data changes
  useEffect(() => {
    console.log('[GraphPanel] Filtered data:', filtered.nodes.length, 'nodes,', filtered.links.length, 'links')
  }, [filtered])

  useEffect(() => {
    if (filtered.nodes.length > 0 && fgRef.current) {
      fgRef.current.zoomToFit(600, 0.8)
      // Force reheat to ensure simulation runs
      fgRef.current.d3ReheatSimulation?.()
    }
  }, [filtered, graphKey])

  const handleNodeClick = useCallback(async (node: any) => {
    console.log('[GraphPanel] Node clicked:', node)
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

  // Workaround: manual click detection since onNodeClick prop is not wired through the library chain
  useEffect(() => {
    if (!fgRef.current) return

    const renderer = fgRef.current.renderer?.()
    const scene = fgRef.current.scene?.()
    const camera = fgRef.current.camera?.()
    const canvas = renderer?.domElement
    if (!canvas || !scene || !camera) return

    const handleClick = (event: MouseEvent) => {
      console.log('[GraphPanel] Click event fired', { clientX: event.clientX, clientY: event.clientY })
      const rect = canvas.getBoundingClientRect()
      console.log('[GraphPanel] Canvas rect:', { left: rect.left, top: rect.top, width: rect.width, height: rect.height })
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      console.log('[GraphPanel] NDC coords:', { x, y })

      // Use three-render-objects' internal raycasting if available
      // Fallback: manual raycast
      const raycaster = new THREE.Raycaster()
      raycaster.setFromCamera(new THREE.Vector2(x, y), camera)

      // Find the graph group (the Group with many children)
      const graphGroup = scene.children.find((child: any) => child.type === 'Group' && child.children.length > 100)
      console.log('[GraphPanel] graphGroup found:', !!graphGroup, graphGroup?.children?.length)
      if (!graphGroup) return

      const intersects = raycaster.intersectObjects(graphGroup.children, true)
      console.log('[GraphPanel] intersects graphGroup:', intersects.length)
      if (intersects.length === 0) {
        // Try intersecting the whole scene
        const allIntersects = raycaster.intersectObjects(scene.children, true)
        console.log('[GraphPanel] intersects scene:', allIntersects.length)
        if (allIntersects.length > 0) {
          const firstObj = allIntersects[0].object as THREE.Object3D & { __data?: any }
          console.log('[GraphPanel] First scene intersect:', firstObj.type, 'hasData:', !!firstObj.__data)
        }
        return
      }

      // Find the first intersected object that has __data (node data)
      for (const intersect of intersects) {
        let obj: THREE.Object3D & { __data?: any; __graphObjType?: string } | null = intersect.object
        // Traverse up to find the object with __data
        while (obj && !obj.__data) {
          obj = obj.parent as (THREE.Object3D & { __data?: any; __graphObjType?: string }) | null
        }
        console.log('[GraphPanel] intersected object:', obj?.type, 'hasData:', !!obj?.__data, 'graphObjType:', obj?.__graphObjType)
        if (obj?.__data && obj.__graphObjType === 'node') {
          console.log('[GraphPanel] Calling handleNodeClick with:', obj.__data)
          handleNodeClick(obj.__data)
          break
        }
      }
    }

    canvas.addEventListener('click', handleClick)
    console.log('[GraphPanel] Click handler attached')
    return () => {
      canvas.removeEventListener('click', handleClick)
      console.log('[GraphPanel] Click handler removed')
    }
  }, [fgRef.current, handleNodeClick, view3d])

  // Expose ref for debugging - update when ForceGraph mounts
  useEffect(() => {
    if (fgRef.current) {
      ;(window as any).__fgRef = fgRef.current
    }
    return () => { ;(window as any).__fgRef = null }
  }, [fgRef.current])

  const closeDrawer = useCallback(() => {
    setSelectedNode(null)
    setDrawerContent(null)
  }, [])

  const handleReload = useCallback(() => {
    setGraphKey(k => k + 1)
    onReload()
  }, [onReload])

  useEffect(() => {
    if (!selectedNode) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') closeDrawer() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [selectedNode, closeDrawer])

  const props2D = {
    graphData: filtered,
    nodeLabel: undefined,
    nodeColor: () => '#00e5ff',
    linkColor: () => '#1a1a4e',
    linkWidth: 0.5,
    linkDirectionalParticles: 0,
    backgroundColor: '#0a0a1a',
    d3VelocityDecay: 0.4,
    d3AlphaDecay: 0.02,
    d3AlphaMin: 0.001,
    cooldownTicks: 200,
    onNodeClick: handleNodeClick,
    enableNodeDrag: true,
    width: containerSize.width,
    height: containerSize.height,
  }

  const props3D = {
    graphData: filtered,
    nodeLabel: 'name',
    nodeRelSize: 8,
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
    enableNavigationControls: true,
    width: containerSize.width,
    height: containerSize.height,
  }

  // Debug: log when props change
  console.log('[GraphPanel] Render:', { view3d, filteredNodes: filtered.nodes.length, filteredLinks: filtered.links.length, containerSize: JSON.stringify(containerSize), graphKey, firstNode: filtered.nodes[0], firstLink: filtered.links[0], filteredSample: JSON.stringify({nodes: filtered.nodes.slice(0,2), links: filtered.links.slice(0,2)}) })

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
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px] text-[#c8c8e0] w-32 outline-none focus:border-[#00e5ff] transition-colors placeholder:text-[#3a3a5a]"
          />
          <select
            value={folderFilter}
            onChange={e => setFolderFilter(e.target.value)}
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px] text-[#c8c8e0] outline-none focus:border-[#00e5ff] transition-colors w-32"
          >
            <option value="all">ALL FOLDERS</option>
            {filterOptions.folders.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
          <select
            value={tagFilter}
            onChange={e => setTagFilter(e.target.value)}
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px] text-[#c8c8e0] outline-none focus:border-[#00e5ff] transition-colors w-24"
          >
            <option value="all">ALL TAGS</option>
            {filterOptions.tags.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            value={communityFilter}
            onChange={e => setCommunityFilter(e.target.value)}
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px] text-[#c8c8e0] outline-none focus:border-[#00e5ff] transition-colors w-28"
          >
            <option value="all">ALL COMMUNITIES</option>
            {filterOptions.communities.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input
            type="number"
            placeholder="MIN CONN"
            value={minConnections}
            onChange={e => setMinConnections(Number(e.target.value))}
            min={0}
            max={100}
            className="bg-[#0a0a1a] border border-[#1a1a4e] rounded px-2 py-0.5 text-[10px] text-[#c8c8e0] w-16 outline-none focus:border-[#00e5ff] transition-colors placeholder:text-[#3a3a5a]"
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
            className="text-[9px] text-[#5a5a8a] hover:text-[#00e5ff] transition-colors cursor-pointer disabled:opacity-30"
          >
            {loading ? 'LOADING...' : '⟳ REFRESH'}
          </button>
        </div>
      </div>

      <div className="flex-1 relative">
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a1a]/80 z-10">
            <div className="text-center px-4">
              <p className="text-[#ff1744] text-xs mb-2">GRAPH OFFLINE</p>
              <p className="text-[#5a5a8a] text-[10px] mb-3">{error}</p>
              <button
                onClick={handleReload}
                className="text-[10px] px-3 py-1 border border-[#1a1a4e] rounded text-[#00e5ff] hover:border-[#00e5ff] transition-colors cursor-pointer"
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

        {isMounted && filtered.nodes.length > 0 && containerSize.width > 0 && containerSize.height > 0 && (
          <div className="absolute inset-0 z-10">
            {view3d
              ? <ForceGraph3D {...props3D} ref={fgRef} />
              : <ForceGraph2D {...props2D} ref={fgRef} />}
          </div>
        )}

        {!loading && !error && filtered.nodes.length === 0 && isMounted && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-[#5a5a8a] text-[10px]">No nodes match current filters</p>
          </div>
        )}

        <div
          className={`absolute top-0 right-0 h-full w-80 bg-[#0a0a1a]/95 border-l border-[#1a1a4e] flex flex-col transition-transform duration-300 ease-in-out z-30 ${selectedNode ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'}`}
        >
          {selectedNode && (
            <>
              <div className="flex items-center justify-between px-4 py-2 border-b border-[#1a1a4e] shrink-0">
                <span className="text-[10px] tracking-[0.15em] text-[#00e5ff] truncate">{selectedNode.name}</span>
                <button onClick={closeDrawer} className="text-[#5a5a8a] hover:text-[#ff1744] transition-colors cursor-pointer text-xs ml-2">✕</button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                {drawerLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <span className="text-[#5a5a8a] text-[10px] tracking-wider">LOADING...</span>
                  </div>
                ) : (
                  <pre className="text-[11px] text-[#c8c8e0] font-mono whitespace-pre-wrap break-words leading-relaxed">{drawerContent}</pre>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
