import { LavaSphere } from './LavaSphere'
import type { SystemState } from '../types'

const stateColors: Record<SystemState, { ring: string; core: string; label: string }> = {
  idle:      { ring: '#00e5ff', core: '#0088ff', label: 'STANDBY' },
  thinking:  { ring: '#ffab00', core: '#ff6d00', label: 'THINKING' },
  speaking:  { ring: '#00e676', core: '#00c853', label: 'RESPONDING' },
  listening: { ring: '#00e5ff', core: '#00e5ff', label: 'LISTENING' },
  tool_use:  { ring: '#00e5ff', core: '#0099ff', label: 'TOOL' },
  error:     { ring: '#ff1744', core: '#d50000', label: 'ERROR' },
}

export function JarvisCore({ state }: { state: SystemState }) {
  const c = stateColors[state]

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <LavaSphere state={state} />
      <span
        className="mt-2 text-[11px] tracking-[0.3em] font-mono"
        style={{ color: c.ring, textShadow: `0 0 12px ${c.ring}` }}
      >
        {c.label}
      </span>
    </div>
  )
}