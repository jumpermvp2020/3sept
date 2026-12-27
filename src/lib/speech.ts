import { useCallback, useEffect, useRef, type RefObject } from 'react'
import type { Say, Voice } from './arcade'

const tone: Record<Voice, number> = {
  metal: 0.62,
  driver: 1.05,
  inventor: 0.88,
  moon: 1.25,
  berry: 1.7,
  singer: 0.82,
  prosecutor: 0.71,
}

// Optional local voices only. The comic dialogue stays visible without a speech engine.
export function useDialogue(
  enabled: boolean,
  paused: boolean,
  audio: RefObject<HTMLAudioElement | null>,
): Say {
  const own = useRef<SpeechSynthesisUtterance | null>(null)
  const cancel = useCallback(() => {
    if (!own.current) return
    own.current = null
    window.speechSynthesis.cancel()
    if (audio.current) audio.current.volume = 0.7
  }, [audio])
  const active = useRef(enabled && !paused)
  useEffect(() => {
    active.current = enabled && !paused
    if (!active.current) cancel()
    else window.speechSynthesis?.getVoices()
    return cancel
  }, [enabled, paused, cancel])
  return useCallback(
    (text, role) => {
      const synth = window.speechSynthesis
      if (!active.current || !synth) return
      const voices = synth.getVoices().filter((v) => v.localService && /^ru\b/i.test(v.lang))
      if (!voices.length) return
      cancel()
      const clip = new SpeechSynthesisUtterance(text)
      own.current = clip
      clip.voice = voices[role === 'moon' || role === 'berry' ? voices.length - 1 : 0]
      clip.lang = 'ru-RU'
      clip.pitch = tone[role]
      clip.rate = 1.18
      clip.onend = clip.onerror = () => {
        if (own.current !== clip) return
        own.current = null
        if (audio.current) audio.current.volume = 0.7
      }
      if (audio.current) audio.current.volume = 0.19
      synth.speak(clip)
    },
    [audio, cancel],
  )
}
