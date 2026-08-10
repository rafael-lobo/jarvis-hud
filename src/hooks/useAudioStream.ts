import { useRef, useCallback, useState } from 'react'
import { getHermesConfig, fetchAuthToken } from '../services/hermesApi'

export function useAudioStream() {
  const [ttsEnabled, setTtsEnabled] = useState(true) // TTS enabled by default
  const [isPlaying, setIsPlaying] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const cleanup = useCallback(() => {
    // Guard against calling stop() on an already-inactive recorder: this
    // cleanup runs from inside onstop, where the state is already 'inactive'
    // and stop() would throw InvalidStateError, aborting transcription.
    const recorder = mediaRecorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop()
    }
    mediaRecorderRef.current = null
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    audioChunksRef.current = []
    setIsRecording(false)
  }, [])

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/webm',
      })
      mediaRecorderRef.current = recorder
      audioChunksRef.current = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }

      recorder.start(100)
      setIsRecording(true)
    } catch (err) {
      console.error('Failed to start recording:', err)
    }
  }, [])

  const stopRecordingAndTranscribe = useCallback(async (): Promise<string | null> => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
      return null
    }

    return new Promise((resolve) => {
      const recorder = mediaRecorderRef.current!
      recorder.onstop = async () => {
        try {
          // Capture the blob from the accumulated chunks BEFORE cleanup clears
          // the ref. Guard the whole body so resolve() always fires.
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
          cleanup()
          if (!blob.size) {
            console.error('Transcribe error: captured empty audio blob')
            resolve(null)
            return
          }

          const base64 = await blobToBase64(blob)
          const dataUrl = `data:audio/webm;base64,${base64}`

          const config = getHermesConfig()
          if (!config.authToken) {
            await fetchAuthToken()
          }
          const res = await fetch(`${config.baseUrl}/api/audio/transcribe`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${getHermesConfig().authToken}`,
            },
            body: JSON.stringify({ data_url: dataUrl, mime_type: 'audio/webm' }),
          })

          if (res.ok) {
            const data = await res.json()
            const transcript = data.transcript || data.text || ''
            resolve(transcript)
          } else {
            console.error('Transcribe failed:', res.status, await res.text().catch(() => ''))
            resolve(null)
          }
        } catch (err) {
          console.error('Transcribe error:', err)
          resolve(null)
        }
      }
      recorder.stop()
    })
  }, [cleanup])

  const speak = useCallback(async (text: string) => {
    if (!ttsEnabled) return

    try {
      const config = getHermesConfig()
      const res = await fetch(`${config.baseUrl}/api/audio/speak`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.authToken}`,
        },
        body: JSON.stringify({ text, provider: 'edge' }),
      })

      if (res.ok) {
        const data = await res.json()
        if (data.data_url) {
          // Stop any currently playing audio
          if (audioRef.current) {
            audioRef.current.pause()
            audioRef.current = null
          }

          const audio = new Audio(data.data_url)
          audioRef.current = audio
          setIsPlaying(true)

          audio.onended = () => {
            setIsPlaying(false)
            audioRef.current = null
          }

          audio.onerror = () => {
            setIsPlaying(false)
            audioRef.current = null
          }

          // Handle autoplay policy - play may need user interaction
          const playPromise = audio.play()
          if (playPromise) {
            playPromise.catch((err) => {
              console.warn('TTS autoplay blocked, needs user interaction:', err)
              setIsPlaying(false)
              audioRef.current = null
            })
          }
        }
      }
    } catch (err) {
      console.error('TTS error:', err)
      setIsPlaying(false)
    }
  }, [ttsEnabled])

  const toggle = useCallback(() => {
    setTtsEnabled(prev => !prev)
  }, [])

  return {
    ttsEnabled,
    isPlaying,
    isRecording,
    toggle,
    startRecording,
    stopRecordingAndTranscribe,
    speak
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve((reader.result as string).split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}