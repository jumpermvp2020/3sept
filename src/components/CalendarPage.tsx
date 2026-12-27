import { useLayoutEffect, useRef, useState } from 'react'
import { Clock3, Timer, Zap } from 'lucide-react'
import { Hazards } from './Hazards'
import { Park, Broadcast, Science } from './Story'
import { Matrix } from './Matrix'
import { Arcade, useArtwork } from './Arcade'
import { createHazards } from '@/lib/hazards'
import { formatTime, SERIES_GAP, SLOW_MOTION, TOTAL } from '@/lib/round'
import { useDialogue } from '@/lib/speech'
import type { useSoundManager } from '@/lib/soundManager'

type Props = {
  opening: number
  paused: boolean
  challenge: number | null
  sound: ReturnType<typeof useSoundManager>
  classic: boolean
  onCatch: (id: number, ticks: number, caught: number, penaltySeconds: number) => void
}

const parts = [
  'leaves',
  'matrix',
  'jump1',
  'more',
  'jump2',
  'pursuit',
  'jump3',
  'stomp',
  'science',
  'platform',
  'dodge',
  'race',
  'final',
] as const
type Part = (typeof parts)[number]
const nextAt: Partial<Record<Part, number>> = { leaves: 3, matrix: 4, more: 7, pursuit: 9 }
const trips: Partial<Record<Part, string>> = {
  jump1: 'Вместо октября на табло юрский период.',
  jump2: 'Из пасти динозавра прямо в костёр.',
  jump3: 'Третий прыжок. По всем каналам опять третье!',
}

export function CalendarField({ opening, paused, challenge, onCatch, sound, classic }: Props) {
  const [index, setIndex] = useState(0)
  const part = parts[index]
  const [headline, setHeadline] = useState('')
  const [sheets, setSheets] = useState([0, 1, 2])
  const [slow, setSlow] = useState(false)
  const [hits, setHits] = useState<{ id: number; x: number; y: number; miss: boolean }[]>([])
  const penalty = useRef(0)
  const timer = useRef<HTMLTimeElement>(null)
  const field = useRef<HTMLDivElement>(null)
  const elapsed = useRef(0)
  const since = useRef(0)
  const collected = useRef(new Set<number>())
  const streak = useRef({ last: 0, count: 0, slowUntil: 0 })
  const hazards = useRef<ReturnType<typeof createHazards> | null>(null)
  const [caught, setCaught] = useState(0)
  const { status, reload } = useArtwork(part, classic)
  const blocked = paused || status !== 'ready'
  const talk = useDialogue(sound.enabled, blocked, sound.audio)
  const playing = part === 'leaves'
  const arcade = part === 'race' || part === 'platform' || part === 'dodge'
  const story = part === 'more' || part === 'science' || part === 'stomp'

  useLayoutEffect(() => {
    if (!playing) return
    hazards.current = createHazards(field.current!, opening, setHeadline)
    return () => {
      hazards.current = null
    }
  }, [part, opening, playing])

  // The wall, cinematics, puzzles and both games share the same clock. Penalties never advance a scene.
  const partStart = useRef(0)
  useLayoutEffect(() => {
    if (blocked) return
    since.current = performance.now()
    let frame: number
    const update = () => {
      const ms = elapsed.current + performance.now() - since.current
      hazards.current?.(ms - partStart.current, ms < streak.current.slowUntil)
      if (timer.current) timer.current.textContent = formatTime(Math.floor((ms + penalty.current) / 10))
      if (streak.current.slowUntil && ms >= streak.current.slowUntil) {
        streak.current.slowUntil = 0
        setSlow(false)
      }
      frame = requestAnimationFrame(update)
    }
    update()
    return () => {
      elapsed.current += performance.now() - since.current
      cancelAnimationFrame(frame)
    }
  }, [blocked])

  function advance() {
    if (paused) return
    const next = parts[index + 1]
    if (next === 'pursuit') setSheets([7, 8])
    partStart.current = elapsed.current + performance.now() - since.current
    setHits([])
    setSlow(false)
    streak.current = { last: 0, count: 0, slowUntil: 0 }
    setIndex(index + 1)
  }
  function pop(id: number, miss: boolean, button?: HTMLElement) {
    if (!miss && matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = (button ?? timer.current)?.getBoundingClientRect()
    const hit = {
      id,
      x: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
      y: rect ? rect.top + (button ? rect.height / 2 : rect.height + 48) : window.innerHeight * 0.35,
      miss,
    }
    setHits((prev) => [...prev, hit])
  }
  function miss(button?: HTMLElement, seconds = 1) {
    if (paused) return
    penalty.current += seconds * 1000
    streak.current.count = 0
    if (part !== 'matrix') pop(-penalty.current, true, button)
  }
  function collect(id: number, button?: HTMLButtonElement) {
    if (paused || collected.current.has(id) || button?.getAttribute('aria-disabled') === 'true') return
    const ms = elapsed.current + performance.now() - since.current
    collected.current.add(id)
    const count = collected.current.size
    setCaught(count)
    if (count < TOTAL && !classic && count === nextAt[part]) advance()
    else if (count < TOTAL && part !== 'more') {
      pop(id, false, button)
      const combo = streak.current
      combo.count = ms - combo.last < SERIES_GAP ? combo.count + 1 : 1
      combo.last = ms
      if (combo.count === 3) {
        combo.count = 0
        combo.slowUntil = ms + SLOW_MOTION
        setSlow(true)
      }
      setSheets((prev) => prev.map((item) => (item === id ? (classic ? count + 2 : TOTAL) : item)))
    }
    if (part === 'more' && count < 7) pop(id, false, button)
    onCatch(id, Math.max(1, Math.floor((ms + penalty.current) / 10)), count, penalty.current / 1000)
  }
  const script = { paused, say: talk, penalty: (n: number) => miss(undefined, n), complete: advance }
  function leaf(id: number, final = false) {
    return (
      <button
        className={final ? 'last-sheet' : 'sheet'}
        style={
          final
            ? undefined
            : {
                animationDuration: `${6.4 - id * 0.24}s`,
                animationDelay: `-${(id * 2.3 + (id % 3) * 1.2) % 6.7}s`,
              }
        }
        data-sheet={id}
        aria-label={final ? 'Поймать последний листок' : `Поймать листок ${id + 1}`}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onClick={(e) => collect(id, e.currentTarget)}
        onKeyDown={(e) => {
          if (e.repeat) e.preventDefault()
        }}
      >
        <span className="paper" aria-hidden>
          <b>3</b>сентября
        </span>
      </button>
    )
  }
  return (
    <section className={`round${paused ? ' paused' : ''}`} data-phase={part} aria-label="Поймай 10 листков">
      <div className="score">
        <strong data-caught={caught} aria-live="polite">
          {caught} <span>из {TOTAL}</span>
        </strong>
        <div className="meter" aria-hidden>
          {Array.from({ length: TOTAL }, (_, i) => (
            <i key={i} className={i < caught ? 'filled' : ''} />
          ))}
        </div>
        <div className="clock">
          <Timer />
          <time ref={timer} data-timer>
            00:00,00
          </time>
        </div>
      </div>
      {status !== 'ready' ? (
        <div role="status" className="loading-art">
          {status === 'waiting' ? (
            'Печатаем выпуск...'
          ) : (
            <button className="primary" onClick={reload}>
              Загрузить картинки ещё раз
            </button>
          )}
        </div>
      ) : playing || part === 'pursuit' ? (
        <div key={part} className="field" ref={field}>
          {sheets.map(
            (id, lane) =>
              id < TOTAL && (
                <div key={id} className={`lane lane-${part === 'pursuit' ? lane * 2 : lane}`}>
                  {leaf(id)}
                </div>
              ),
          )}
          {playing ? <Hazards onMiss={miss} /> : <Arcade part="pursuit" {...script} />}
        </div>
      ) : part === 'matrix' ? (
        <Matrix opening={opening} paused={paused} say={talk} win={() => collect(3)} miss={() => miss()} />
      ) : part === 'more' ? (
        <Park {...script} leaf={leaf} caught={caught} />
      ) : part === 'stomp' ? (
        <Broadcast {...script} />
      ) : part === 'science' ? (
        <Science {...script} />
      ) : part === 'final' ? (
        <div className="last-page">
          <strong>И снова...</strong>
          {leaf(9, true)}
        </div>
      ) : (
        <Arcade key={part} part={part} {...script} />
      )}
      {hits.map((hit) => (
        <span
          key={hit.id}
          aria-hidden
          className={hit.miss ? 'pop miss' : 'pop'}
          style={{ left: hit.x, top: hit.y }}
          onAnimationEnd={() => setHits((prev) => prev.filter((item) => item.id !== hit.id))}
        >
          {hit.miss ? '+1 сек!' : '+1'}
        </span>
      ))}
      {!arcade && !story && part !== 'matrix' && (
        <div className="hint">
          <span className={slow ? 'boost' : ''} aria-live="polite">
            {slow ? (
              <>
                <Zap fill="currentColor" />
                Три подряд! Листки замедлились
              </>
            ) : (
              (trips[part] ??
              (part === 'final'
                ? 'Последний клик остановит таймер'
                : part === 'pursuit'
                  ? 'Спаси ещё две тройки от огня!'
                  : headline))
            )}
          </span>
          {challenge && (
            <span data-challenge>
              <Clock3 />
              Время друга {formatTime(challenge)}
            </span>
          )}
        </div>
      )}
    </section>
  )
}
