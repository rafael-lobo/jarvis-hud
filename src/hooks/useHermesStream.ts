import { useState, useRef, useCallback, useEffect } from 'react'
import type { StreamState } from '../types'

/**
 * Subscribes to Hermes WebSocket streaming events and tracks
 * the current stream state, accumulated text, and active tool.
 */
export function useHermesStream(
  onEvent: (handler: (event: string, payload: any) => void) => () => void,
) {
  const [streamState, setStreamState] = useState<StreamState>('idle')
  const [streamingText, setStreamingText] = useState('')
  const [activeTool, setActiveTool] = useState<string | null>(null)

  // Accumulate text across deltas without re-rendering on every char
  const textBufRef = useRef('')
  const toolRef = useRef<string | null>(null)
  const stateRef = useRef<StreamState>('idle')
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Flush accumulated text to state on a throttle
  const flushText = useCallback(() => {
    if (flushTimerRef.current) clearTimeout(flushTimerRef.current)
    flushTimerRef.current = setTimeout(() => {
      setStreamingText(textBufRef.current)
    }, 50)
  }, [])

  useEffect(() => {
    const unsub = onEvent((type, payload) => {
      switch (type) {
        case 'message.start':
        case 'turn.start':
          textBufRef.current = ''
          setStreamingText('')
          setActiveTool(null)
          toolRef.current = null
          stateRef.current = 'thinking'
          setStreamState('thinking')
          break

        case 'message.delta':
          if (payload?.text) {
            textBufRef.current += payload.text
            flushText()
            stateRef.current = 'streaming'
            setStreamState('streaming')
          }
          break

        // Never surface model reasoning/thinking deltas — only the final
        // assistant message should be shown via streamingText.
        case 'reasoning.delta':
        case 'thinking.delta':
          break

        case 'tool.start':
          const toolName = payload?.tool_name || payload?.name || 'unknown'
          toolRef.current = toolName
          setActiveTool(toolName)
          stateRef.current = 'tool_use'
          setStreamState('tool_use')
          break

        case 'tool.complete':
          toolRef.current = null
          setActiveTool(null)
          if (stateRef.current === 'tool_use') {
            stateRef.current = 'streaming'
            setStreamState('streaming')
          }
          break

        case 'turn.end':
        case 'message.complete':
          setStreamingText(textBufRef.current)
          stateRef.current = 'idle'
          setStreamState('idle')
          break

        case 'status.update':
          if (payload?.text) {
            textBufRef.current += `[${payload.text}] `
            flushText()
          }
          break

        case 'error':
          stateRef.current = 'error'
          setStreamState('error')
          break
      }
    })

    return () => {
      unsub()
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current)
    }
  }, [onEvent, flushText])

  const clearStream = useCallback(() => {
    textBufRef.current = ''
    setStreamingText('')
    setActiveTool(null)
    setStreamState('idle')
  }, [])

  return { streamState, streamingText, activeTool, clearStream }
}