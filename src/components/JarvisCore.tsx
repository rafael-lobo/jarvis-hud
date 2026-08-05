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
  const isActive = state === 'listening' || state === 'speaking' || state === 'thinking' || state === 'tool_use'

  // Particles: 6 dots orbiting at different angles
  const particles = [0, 60, 120, 180, 240, 300].map((angle) => ({
    angle,
    delay: angle / 60 * 0.5,
    r: 60 + Math.random() * 20,
    size: 2 + Math.random() * 2,
  }))

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <svg width="200" height="200" viewBox="0 0 200 200" className="drop-shadow-2xl">
        <defs>
          <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={c.core} stopOpacity="0.5" />
            <stop offset="100%" stopColor={c.core} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={c.ring} stopOpacity="0.8" />
            <stop offset="50%" stopColor={c.core} stopOpacity="0.4" />
            <stop offset="100%" stopColor={c.ring} stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Outer glow */}
        <circle cx="100" cy="100" r="90" fill={`url(#coreGlow)`} opacity={isActive ? 0.6 : 0.2} />

        {/* Particle dots orbiting */}
        {isActive && particles.map((p) => (
          <g key={p.angle} className="animate-rotate-ring" style={{ transformOrigin: '100px 100px', animationDelay: `${p.delay}s` }}>
            <circle cx={100 + p.r * Math.cos(p.angle * Math.PI / 180)} cy={100 + p.r * Math.sin(p.angle * Math.PI / 180)} r={p.size} fill={c.ring} opacity={0.6} className="animate-pulse" style={{ animationDelay: `${p.delay}s` }} />
          </g>
        ))}

        {/* Ring 1: Outer dashed, slow reverse rotation */}
        <circle
          cx="100" cy="100" r="85"
          fill="none"
          stroke={c.ring}
          strokeWidth="1"
          strokeDasharray="4 8"
          opacity="0.25"
          className="animate-rotate-ring-reverse"
          style={{ transformOrigin: 'center', animationDuration: '30s' }}
        />

        {/* Ring 2: Solid outer ring */}
        <circle
          cx="100" cy="100" r="76"
          fill="none"
          stroke={c.ring}
          strokeWidth="1"
          opacity="0.3"
        />

        {/* Ring 3: Dashed rotating ring */}
        <circle
          cx="100" cy="100" r="66"
          fill="none"
          stroke={`url(#ringGrad)`}
          strokeWidth="2"
          strokeDasharray="10 8"
          opacity={isActive ? 0.8 : 0.4}
          className="animate-rotate-ring"
          style={{ transformOrigin: 'center', animationDuration: `${isActive ? 8 : 20}s` }}
        />

        {/* Ring 4: Inner dashed, opposite rotation */}
        <circle
          cx="100" cy="100" r="50"
          fill="none"
          stroke={c.ring}
          strokeWidth="1.5"
          strokeDasharray="6 6"
          opacity={isActive ? 0.6 : 0.3}
          className="animate-rotate-ring-reverse"
          style={{ transformOrigin: 'center', animationDuration: '12s' }}
        />

        {/* Ring 5: Innermost solid ring */}
        <circle
          cx="100" cy="100" r="36"
          fill="none"
          stroke={c.ring}
          strokeWidth="1"
          opacity="0.4"
        />

        {/* Core glow dot */}
        <circle
          cx="100" cy="100" r="12"
          fill={c.core}
          opacity={isActive ? 1 : 0.6}
          className={isActive ? 'animate-pulse-glow' : ''}
          style={{ '--glow-color': c.core } as React.CSSProperties}
        />

        {/* Core inner highlight */}
        <circle
          cx="96" cy="96" r="4"
          fill="white"
          opacity={isActive ? 0.4 : 0.15}
        />

        {/* Crosshair lines */}
        <line x1="14" y1="100" x2="60" y2="100" stroke={c.ring} strokeWidth="0.5" opacity="0.2" />
        <line x1="140" y1="100" x2="186" y2="100" stroke={c.ring} strokeWidth="0.5" opacity="0.2" />
        <line x1="100" y1="14" x2="100" y2="60" stroke={c.ring} strokeWidth="0.5" opacity="0.2" />
        <line x1="100" y1="140" x2="100" y2="186" stroke={c.ring} strokeWidth="0.5" opacity="0.2" />

        {/* Corner brackets */}
        <path d="M22 22 h16 v-2 h-14 v-14 h-2 z" fill={c.ring} opacity="0.3" />
        <path d="M178 22 h-16 v-2 h14 v-14 h2 z" fill={c.ring} opacity="0.3" />
        <path d="M22 178 h16 v2 h-14 v14 h-2 z" fill={c.ring} opacity="0.3" />
        <path d="M178 178 h-16 v2 h14 v14 h2 z" fill={c.ring} opacity="0.3" />
      </svg>

      <span
        className="mt-2 text-[11px] tracking-[0.3em] font-mono"
        style={{ color: c.ring, textShadow: `0 0 12px ${c.ring}` }}
      >
        {c.label}
      </span>
    </div>
  )
}