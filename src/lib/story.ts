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
