import { useState, useRef, type FormEvent, useEffect } from 'react'

interface Props {
  isStreaming: boolean
  isRecording: boolean
  onToggleVoice: () => void
  onStartRecording: () => void
  onStopRecording: () => Promise<void>
  onSubmit: (command: string) => void
}

export function CommandInput({
  isStreaming,
  isRecording,
  onToggleVoice,
  onStartRecording,
  onStopRecording,
  onSubmit,
}: Props) {
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const voiceButtonRef = useRef<HTMLButtonElement>(null)
  const pressTimerRef = useRef<number | null>(null)
  const isLongPressRef = useRef(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const cmd = input.trim()
    if (!cmd) return
    // Block slash commands for now (feature to be added later)
    if (cmd.startsWith('/')) {
      console.log('[Jarvis Hub] Slash commands are not yet supported')
      return
    }
    onSubmit(cmd)
    setInput('')
    inputRef.current?.focus()
  }

  // Push-to-talk: onMouseDown starts recording after short delay
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    isLongPressRef.current = false
    pressTimerRef.current = window.setTimeout(() => {
      isLongPressRef.current = true
      if (!isStreaming) {
        onToggleVoice()
      }
      onStartRecording()
    }, 150) // 150ms to distinguish tap from hold
  }

  const handleMouseUp = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current)
      pressTimerRef.current = null
    }
    if (isLongPressRef.current && isRecording) {
      await onStopRecording()
    } else if (!isLongPressRef.current && !isRecording) {
      // Tap (not hold) - toggle voice mode
      onToggleVoice()
    }
  }

  const handleMouseLeave = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current)
      pressTimerRef.current = null
    }
    if (isLongPressRef.current && isRecording) {
      await onStopRecording()
    }
    isLongPressRef.current = false
  }

  // Clear timer on unmount
  useEffect(() => {
    return () => {
      if (pressTimerRef.current) {
        clearTimeout(pressTimerRef.current)
      }
    }
  }, [])

  return (
    <div className="flex flex-col gap-2 px-3 py-2 border-t border-[#1a1a4e]">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter command..."
          className="flex-1 bg-[#0a0a1a] border border-[#1a1a4e] rounded px-3 py-1.5
                     text-xs text-[#c8c8e0] font-mono outline-none
                     focus:border-[#00e5ff] focus:shadow-[0_0_10px_rgba(0,229,255,0.15)]
                     placeholder:text-[#5a5a8a] transition-all duration-200"
        />
        <button
          type="submit"
          className="px-3 py-1.5 bg-[#0d0d2b] border border-[#1a1a4e] rounded
                     text-[10px] text-[#00e5ff] font-mono tracking-wider
                     hover:border-[#00e5ff] hover:shadow-[0_0_10px_rgba(0,229,255,0.2)]
                     transition-all duration-200 cursor-pointer"
        >
          SEND
        </button>
      </form>

      <button
        ref={voiceButtonRef}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        className={`flex items-center justify-center gap-2 px-4 py-1.5 rounded-full border text-[10px] font-mono tracking-wider
                    transition-all duration-300 cursor-pointer
                    ${isStreaming
                      ? isRecording
                        ? 'bg-[#ff1744]/10 border-[#ff1744] text-[#ff1744] shadow-[0_0_15px_rgba(255,23,68,0.3)]'
                        : 'bg-[#00e676]/10 border-[#00e676] text-[#00e676] shadow-[0_0_15px_rgba(0,230,118,0.3)]'
                      : 'bg-[#0d0d2b] border-[#1a1a4e] text-[#5a5a8a] hover:border-[#00e5ff] hover:text-[#00e5ff]'
                    }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${isRecording ? 'bg-[#ff1744] animate-pulse' : isStreaming ? 'bg-[#00e676] animate-pulse' : 'bg-[#5a5a8a]'}`} />
        {isRecording ? 'RECORDING...' : isStreaming ? 'VOICE MODE (HOLD)' : 'VOICE INPUT'}
      </button>
    </div>
  )
}
