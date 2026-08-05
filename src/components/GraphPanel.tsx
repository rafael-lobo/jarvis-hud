import { useRef, useCallback } from 'react'
import type { GraphData } from '../types'
import ForceGraph2D from 'react-force-graph-2d'

interface Props {
  graph: GraphData
  loading: boolean
  error: string | null
  onReload: () => void
}

export function GraphPanel({ graph, loading, error, onReload }: Props) {
  const fgRef = useRef<any>(null)

  const handleNodeClick = useCallback((node: any) => {
    // Zoom to clicked node
    fgRef.current?.centerAt(node.x, node.y, 400)
    fgRef.current?.zoom(2.5, 400)
  }, [])

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#1a1a4e]">
        <span className="text-[10px] tracking-[0.25em] text-[#5a5a8a]">OBSIDIAN GRAPH</span>
        <button
          onClick={onReload}
          disabled={loading}
          className="text-[9px] text-[#5a5a8a] hover:text-[#00e5ff] transition-colors cursor-pointer
                     disabled:opacity-30"
        >
          {loading ? 'LOADING...' : '⟳ REFRESH'}
        </button>
      </div>

      <div className="flex-1 relative">
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a1a]/80 z-10">
            <div className="text-center px-4">
              <p className="text-[#ff1744] text-xs mb-2">GRAPH OFFLINE</p>
              <p className="text-[#5a5a8a] text-[10px] mb-3">{error}</p>
              <button
                onClick={onReload}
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
          <ForceGraph2D
            ref={fgRef}
            graphData={graph}
            nodeLabel="name"
            nodeColor={() => '#00e5ff'}
            nodeCanvasObject={(node, ctx, globalScale) => {
              const label = node.name as string
              const size = Math.max(3, (node.val as number || 1) * 2)
              ctx.beginPath()
              ctx.arc(node.x!, node.y!, size, 0, 2 * Math.PI)
              ctx.fillStyle = '#00e5ff'
              ctx.fill()
              ctx.strokeStyle = '#0088ff'
              ctx.lineWidth = 0.5
              ctx.stroke()

              if (globalScale > 1.2) {
                ctx.font = '6px sans-serif'
                ctx.fillStyle = '#c8c8e0'
                ctx.textAlign = 'center'
                ctx.fillText(label, node.x!, node.y! + size + 4)
              }
            }}
            linkColor={() => '#1a1a4e'}
            linkWidth={0.5}
            linkDirectionalParticles={1}
            linkDirectionalParticleSpeed={0.005}
            linkDirectionalParticleColor={() => '#00e5ff'}
            backgroundColor="#0a0a1a"
            d3VelocityDecay={0.3}
            d3AlphaDecay={0.02}
            onNodeClick={handleNodeClick}
            cooldownTicks={100}
            width={undefined}
            height={undefined}
          />
        )}

        {!loading && !error && graph.nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-[#5a5a8a] text-[10px]">No graph data available</p>
          </div>
        )}
      </div>
    </div>
  )
}