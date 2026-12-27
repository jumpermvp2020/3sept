import { useEffect, useRef, useState } from 'react'
import { preference } from './round'

export type Track = 'mus' | 'final'

export function useSoundManager() {
  const audio = useRef<HTMLAudioElement>(null)
  const [enabled, setEnabled] = useState(true)
  const [playing, setPlaying] = useState<Track | null>(null)
  const [failed, setFailed] = useState(false)
  const attempt = useRef(0)
  const resumeTrack = useRef<Track | null>(null)

  useEffect(() => {
    setEnabled(preference('sound') !== 'off')
  }, [])

  function stop() {
    attempt.current++
    setFailed(false)
    resumeTrack.current = null
    audio.current?.pause()
    setPlaying(null)
  }

  function play(track: Track, loop: boolean, rewind = false) {
    const node = audio.current
    if (!node) return
    const current = ++attempt.current
    const file = '/' + track + '.mp3'
    if (node.getAttribute('src') !== file) node.src = file
    else if (rewind) node.currentTime = 0
    node.loop = loop
    node.volume = 0.7
    setFailed(false)
    setPlaying(track)
    node.play().catch((error) => {
      if (error.name === 'AbortError' || current !== attempt.current) return
      setPlaying(null)
      setFailed(true)
    })
  }

  function toggleSound() {
    if (enabled) stop()
    preference('sound', enabled ? 'off' : 'on')
    setEnabled(!enabled)
  }

  function toggleTrack(track: Track, loop: boolean) {
    if (!enabled) toggleSound()
    if (playing === track) stop()
    else play(track, loop)
  }

  function pause() {
    if (!audio.current?.paused) {
      resumeTrack.current = playing
      audio.current?.pause()
      setPlaying(null)
    }
  }

  function resume() {
    if (enabled && resumeTrack.current) play(resumeTrack.current, true)
    resumeTrack.current = null
  }

  return { audio, enabled, playing, failed, play, stop, toggleSound, toggleTrack, pause, resume }
}
