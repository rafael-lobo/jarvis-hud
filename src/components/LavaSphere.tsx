import type { SystemState } from '../types'

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

const stateColors: Record<SystemState, { one: string; two: string }> = {
  idle:      { one: '#00e5ff', two: '#0088ff' },
  thinking:  { one: '#ffab00', two: '#ff6d00' },
  speaking:  { one: '#00e676', two: '#00c853' },
  listening: { one: '#00e5ff', two: '#00e5ff' },
  tool_use:  { one: '#00e5ff', two: '#0099ff' },
  error:     { one: '#ff1744', two: '#d50000' },
}

export function LavaSphere({ state }: { state: SystemState }) {
  const c = stateColors[state]
  const isActive = state !== 'idle' && state !== 'error'
  // Slow animation to near-pause when idle, normal speed for active states
  const timeAnim = isActive ? '2s' : '8s'

  const three = hexToRgba(c.one, 0.5)
  const four = hexToRgba(c.two, 0.5)
  const five = hexToRgba(c.one, 0.25)

  return (
    <div
      className="jarvis-lava"
      style={{
        '--color-one': c.one,
        '--color-two': c.two,
        '--color-three': three,
        '--color-four': four,
        '--color-five': five,
        '--time-animation': timeAnim,
        '--size': '2.2',
      } as React.CSSProperties}
    >
      <svg width="100" height="100" viewBox="0 0 100 100">
        <defs>
          <mask id="lava-clipping">
            <polygon points="0,0 100,0 100,100 0,100" fill="black" />
            <polygon points="25,25 75,25 50,75" fill="white" />
            <polygon points="50,25 75,75 25,75" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
            <polygon points="35,35 65,35 50,65" fill="white" />
          </mask>
        </defs>
      </svg>
      <div className="jarvis-lava-box"></div>
    </div>
  )
}