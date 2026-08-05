import { useState, useRef, type FormEvent } from 'react'
import { JarvisCore } from './JarvisCore'
import type { SystemState } from '../types'

interface Props {
  state: SystemState
  isStreaming: boolean
  isRecording: boolean
  onToggleVoice: () => void
  onStartRecording: () => void
  onStopRecording: () => Promise<void>
  onSubmit: (command: string) => void
}

export function CommandCenter({ 
  state, 
  isStreaming, 
  isRecording,
  onToggleVoice, 
  onStartRecording,
  onStopRecording,
  onSubmit 
}: Props) {
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const cmd = input.trim()
    if (!cmd) return
    onSubmit(cmd)
    setInput('')
    inputRef.current?.focus()
  }

  const handleVoiceClick = async () => {
    if (!isStreaming) {
      onToggleVoice() // Start voice mode
      onStartRecording()
    } else if (isRecording) {
      // Stop recording and transcribe
      await onStopRecording()
    } else {
      // Exit voice mode
      onToggleVoice()
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 px-4">
      <JarvisCore state={state} />

      <form onSubmit={handleSubmit} className="w-full max-w-lg flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter command..."
          className="flex-1 bg-[#0a0a1a] border border-[#1a1a4e] rounded px-4 py-2
                     text-sm text-[#c8c8e0] font-mono outline-none
                     focus:border-[#00e5ff] focus:shadow-[0_0_10px_rgba(0,229,255,0.15)]
                     placeholder:text-[#5a5a8a] transition-all duration-200"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-[#0d0d2b] border border-[#1a1a4e] rounded
                     text-xs text-[#00e5ff] font-mono tracking-wider
                     hover:border-[#00e5ff] hover:shadow-[0_0_10px_rgba(0,229,255,0.2)]
                     transition-all duration-200 cursor-pointer"
        >
          SEND
        </button>
      </form>

      <button
        onClick={handleVoiceClick}
        className={`flex items-center gap-2 px-5 py-2 rounded-full border text-xs font-mono tracking-wider
                    transition-all duration-300 cursor-pointer
                    ${isStreaming
                      ? isRecording
                        ? 'bg-[#ff1744]/10 border-[#ff1744] text-[#ff1744] shadow-[0_0_15px_rgba(255,23,68,0.3)]'
                        : 'bg-[#00e676]/10 border-[#00e676] text-[#00e676] shadow-[0_0_15px_rgba(0,230,118,0.3)]'
                      : 'bg-[#0d0d2b] border-[#1a1a4e] text-[#5a5a8a] hover:border-[#00e5ff] hover:text-[#00e5ff]'
                    }`}
      >
        <span className={`w-2 h-2 rounded-full ${isRecording ? 'bg-[#ff1744] animate-pulse' : isStreaming ? 'bg-[#00e676] animate-pulse' : 'bg-[#5a5a8a]'}`} />
        {isRecording ? 'RECORDING...' : isStreaming ? 'VOICE MODE' : 'VOICE INPUT'}
      </button>
    </div>
  )
}