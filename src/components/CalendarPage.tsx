import { useLayoutEffect, useRef, useState } from 'react'
import { Hazards } from './Hazards'
import { createHazards } from '@/lib/hazards'
import { Clock3, Timer, Zap } from 'lucide-react'
import { formatTime, SERIES_GAP, SLOW_MOTION, TOTAL } from '@/lib/round'

type Props = {
  paused: boolean
  challenge: number | null
  onCatch: (id: number, ticks: number, caught: number) => void
}

const lanes = [0, 1, 2]

export function CalendarField({ paused, challenge, onCatch }: Props) {
  const [sheets, setSheets] = useState(lanes)
  const [slow, setSlow] = useState(false)
  const [hits, setHits] = useState<{ id: number; x: number; y: number; miss: boolean }[]>([])
  const hazards = useRef<ReturnType<typeof createHazards> | null>(null)
  const penalty = useRef(0)
  const timer = useRef<HTMLTimeElement>(null)
  const field = useRef<HTMLDivElement>(null)
  const elapsed = useRef(0)
  const since = useRef(0)
  const collected = useRef(new Set<number>())
  const streak = useRef({ last: 0, count: 0, slowUntil: 0 })
  const caught = collected.current.size

  // Count only active time, including the interval between the last frame and a hit.
  useLayoutEffect(() => {
    if (paused) return
    hazards.current ??= createHazards(field.current!)
    since.current = performance.now()
    let frame: number
    const update = () => {
      const ms = elapsed.current + performance.now() - since.current
      hazards.current!(ms, collected.current.size, ms < streak.current.slowUntil)
      if (timer.current)
        timer.current.textContent = formatTime(Math.floor((ms + penalty.current) / 10))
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
  }, [paused])

  function pop(button: HTMLElement, id: number, miss: boolean) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = button.getBoundingClientRect()
    const hit = {
      id,
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      miss,
    }
    setHits((prev) => [...prev, hit])
  }

  function miss(button: HTMLElement) {
    if (paused) return
    penalty.current += 1000
    streak.current.count = 0
    pop(button, -penalty.current, true)
  }

  function collect(id: number, button: HTMLButtonElement) {
    if (paused || collected.current.has(id) || button.getAttribute('aria-disabled') === 'true')
      return
    const ms = elapsed.current + performance.now() - since.current
    pop(button, id, false)
    collected.current.add(id)
    const count = collected.current.size
    const combo = streak.current
    combo.count = ms - combo.last < SERIES_GAP ? combo.count + 1 : 1
    combo.last = ms
    if (combo.count === 3) {
      combo.count = 0
      combo.slowUntil = ms + SLOW_MOTION
      setSlow(true)
    }
    const next = count + lanes.length - 1
    setSheets((prev) => prev.map((sheet) => (sheet === id ? next : sheet)))
    onCatch(id, Math.max(1, Math.floor((ms + penalty.current) / 10)), count)
  }

  return (
    <section className={`round${paused ? ' paused' : ''}`} aria-label="Поймай 10 листков">
      <div className="score">
        <strong data-caught={caught} aria-live="polite">
          {caught} <span>из {TOTAL}</span>
        </strong>
        <div className="meter" aria-hidden>
          {Array.from({ length: TOTAL }, (_, index) => (
            <i key={index} className={index < caught ? 'filled' : ''} />
          ))}
        </div>
        <div className="clock">
          <Timer />
          <time ref={timer} data-timer>
            00:00,00
          </time>
        </div>
      </div>
      <div className="field" ref={field}>
        {sheets.map(
          (id, lane) =>
            id < TOTAL && (
              <div className={`lane lane-${lane}`} key={id}>
                <button
                  className="sheet"
                  style={{
                    animationDuration: `${6.4 - id * 0.24}s`,
                    animationDelay: `-${(id * 2.3 + lane * 1.2) % 6.7}s`,
                  }}
                  data-sheet={id}
                  aria-label={`Поймать листок ${id + 1}`}
                  // Keep the moving target under the pointer until the native click.
                  // Removing it on pointerdown can send that click to the replay button.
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
              </div>
            ),
        )}
        <Hazards onMiss={miss} />
      </div>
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
      <div className="hint">
        <span className={slow ? 'boost' : ''} aria-live="polite">
          {slow ? (
            <>
              <Zap fill="currentColor" /> Три подряд! Листки замедлились
            </>
          ) : caught === TOTAL - 1 ? (
            'Последний листок. Ставим на тройку?'
          ) : caught >= TOTAL / 2 ? (
            'Четвёртого не будет! Лови только тройки.'
          ) : (
            'За голову или четвёрку +1 секунда!'
          )}
        </span>
        {challenge && (
          <span data-challenge>
            <Clock3 />
            Время друга {formatTime(challenge)}
          </span>
        )}
      </div>
    </section>
  )
}
