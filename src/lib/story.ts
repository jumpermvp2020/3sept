import { useEffect, useRef, useState } from 'react'
import type { Say } from './arcade'

export type StoryProps = { paused: boolean; say: Say; complete: () => void }

export const scientists = [
  {
    id: 'kovalevskaya',
    name: 'Софья Ковалевская',
    field: 'Математика',
    file: 'Sofya_Kovalevskaya,_1890.jpg',
  },
  { id: 'mendeleev', name: 'Дмитрий Менделеев', field: 'Химия', file: 'Dmitri_Mendeleev_1890s.jpg' },
  { id: 'newton', name: 'Исаак Ньютон', field: 'Физика', file: 'Isaac_Newton_(par_Vertue).jpg' },
]

// The chapter order also determines which images get a head start on slow connections.
export const artwork = {
  leaves: [],
  matrix: ['terminator', 'neo'],
  jump1: ['delorean', 'doc', 'marty', 'pikachu'],
  more: ['park'],
  jump2: ['delorean', 'debate', 'goku'],
  pursuit: ['quest', 'september'],
  jump3: ['delorean', 'shock', 'alien'],
  stomp: ['quest', 'tinky', 'dipsy', 'laa', 'po'],
  science: scientists.map(({ id }) => 'science-' + id),
  platform: ['quest', 'september'],
  dodge: ['quest', 'september', 'robocop', 'delorean'],
  race: ['quest', 'traffic', 'delorean'],
  final: [],
}
export type Part = keyof typeof artwork
export const parts = Object.keys(artwork) as Part[]

// Only active time counts, including during the short comic beats between clicks.
export function useCue(ms: number, paused: boolean, enabled = true) {
  const [ready, setReady] = useState(false)
  const remaining = useRef(ms)
  useEffect(() => {
    if (paused || !enabled || ready) return
    const start = performance.now()
    const timer = window.setTimeout(() => setReady(true), remaining.current)
    return () => {
      remaining.current -= performance.now() - start
      window.clearTimeout(timer)
    }
  }, [paused, enabled, ready])
  return ready
}
