import { useState, useRef, useEffect, useCallback } from 'react'
import type { SystemState } from '../types'

const stateColors: Record<SystemState, { ring: string; core: string; label: string }> = {
  idle:      { ring: '#00e5ff', core: '#0088ff', label: 'STANDBY' },
  thinking:  { ring: '#ffab00', core: '#ff6d00', label: 'THINKING' },
  speaking:  { ring: '#00e676', core: '#00c853', label: 'RESPONDING' },
  listening: { ring: '#00e5ff', core: '#00e5ff', label: 'LISTENING' },
  tool_use:  { ring: '#00e5ff', core: '#0099ff', label: 'TOOL' },
  error:     { ring: '#ff1744', core: '#d50000', label: 'ERROR' },
}

interface Props {
  state: SystemState
  fftData?: number[]
}

export function LavaSphere({ state, fftData }: Props) {
  const [mounted, setMounted] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [isPressed, setIsPressed] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const fftRef = useRef<number[]>(fftData)

  useEffect(() => {
    fftRef.current = fftData
  }, [fftData])

  useEffect(() => {
    setMounted(true)
  }, [])

  // Subtle glow pulse on wrapper for state/FFT feedback (doesn't interfere with inner CSS animations)
  useEffect(() => {
    if (!mounted || !wrapperRef.current) return

    const wrapper = wrapperRef.current
    let rafId: number

    const animate = () => {
      if (!wrapperRef.current) return

      const isActive = state !== 'idle' && state !== 'error'

      // FFT reactivity - bass response
      let bassLevel = 0
      if (fftRef.current && fftRef.current.length > 0) {
        const sliceEnd = Math.min(10, fftRef.current.length)
        bassLevel = fftRef.current.slice(0, sliceEnd)
          .reduce((a: number, b: number) => a + b, 0) / sliceEnd
      }

      // Glow intensity based on state + FFT
      const baseGlow = isActive ? 0.6 : 0.2
      const fftGlow = bassLevel * 0.4
      const totalGlow = baseGlow + fftGlow

      const c = stateColors[state]
      const glowSize = 15 + totalGlow * 25
      wrapper.style.boxShadow = `
        0 0 ${glowSize}px ${glowSize * 0.5}px ${c.core}40,
        0 0 ${glowSize * 2}px ${glowSize}px ${c.core}20
      `

      rafId = requestAnimationFrame(animate)
    }

    animate()
    return () => cancelAnimationFrame(rafId)
  }, [mounted, state])

  const handleMouseDown = useCallback(() => setIsPressed(true), [])
  const handleMouseUp = useCallback(() => setIsPressed(false), [])
  const handleMouseLeave = useCallback(() => { setIsPressed(false); setIsHovered(false) }, [])
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setIsPressed(true)
    }
  }, [])
  const handleKeyUp = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setIsPressed(false)
    }
  }, [])

  const scale = (isHovered ? 1.08 : 1.0) * (isPressed ? 0.92 : 1.0)

  if (!mounted) {
    return (
      <div
        ref={wrapperRef}
        className="jarvis-lava-wrapper"
        style={{ width: 100, height: 100, transform: `scale(${scale})` }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={handleMouseLeave}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        tabIndex={0}
        role="button"
        aria-label={`Jarvis core - ${stateColors[state].label}`}
      >
        <div className="jarvis-lava" style={{ width: 100, height: 100 }}>
          <div className="jarvis-lava-box" />
          <svg width="100" height="100" viewBox="0 0 100 100" aria-hidden="true">
            <defs>
              <clipPath id="lava-clipping">
                <polygon points="50 0 100 50 50 100 0 50" />
                <polygon points="50 0 100 50 50 100 0 50" />
                <polygon points="50 0 100 50 50 100 0 50" />
                <polygon points="50 0 100 50 50 100 0 50" />
                <polygon points="50 0 100 50 50 100 0 50" />
                <polygon points="50 0 100 50 50 100 0 50" />
                <polygon points="50 0 100 50 50 100 0 50" />
              </clipPath>
            </defs>
          </svg>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={wrapperRef}
      className="jarvis-lava-wrapper"
      style={{ width: 100, height: 100, transform: `scale(${scale})`, transition: 'transform 80ms ease-out, box-shadow 150ms ease-out' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      tabIndex={0}
      role="button"
      aria-label={`Jarvis core - ${stateColors[state].label}`}
    >
      <div className="jarvis-lava" style={{ width: 100, height: 100 }}>
        <div className="jarvis-lava-box" />
        <svg width="100" height="100" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <clipPath id="lava-clipping">
              <polygon points="50 0 100 50 50 100 0 50" />
              <polygon points="50 0 100 50 50 100 0 50" />
              <polygon points="50 0 100 50 50 100 0 50" />
              <polygon points="50 0 100 50 50 100 0 50" />
              <polygon points="50 0 100 50 50 100 0 50" />
              <polygon points="50 0 100 50 50 100 0 50" />
              <polygon points="50 0 100 50 50 100 0 50" />
            </clipPath>
          </defs>
        </svg>
      </div>
    </div>
  )
}