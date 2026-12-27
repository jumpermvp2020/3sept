import { useEffect, useState } from 'react'
import type { Say } from '@/lib/arcade'

export function Matrix({
  opening,
  paused,
  say,
  win,
  miss,
}: {
  opening: number
  paused: boolean
  say: Say
  win: () => void
  miss: () => void
}) {
  const [wrong, setWrong] = useState<number[]>([])
  const [answer, setAnswer] = useState('')
  const choices = [5, 3, 6].map((_, i) => [5, 3, 6][(opening + i) % 3])
  useEffect(() => {
    say('Найди третье сентября!', 'metal')
  }, [say])
  function select(date: number) {
    if (paused || wrong.includes(date)) return
    if (date === 3) {
      win()
      return
    }
    setWrong((prev) => [...prev, date])
    setAnswer('Это ' + date + ' сентября! +1 сек')
    say(date === 5 ? 'Нет. Пятое сентября!' : 'Нет. Шестое сентября!', 'metal')
    miss()
  }
  return (
    <>
      <div className="matrix">
        <div className="digits" aria-hidden>
          {Array.from({ length: 39 }, (_, i) => (
            <i
              key={i}
              style={{ animationDelay: -i * 0.23 + 's', animationDuration: 2.7 + (i % 5) * 0.57 + 's' }}
            >
              {(i % 2 ? '011010000101010' : '101000111011010').repeat(8)}
            </i>
          ))}
        </div>
        <div className="console" key={wrong.length}>
          <div className="metal" aria-hidden />
          <h2>Где 3 сентября?</h2>
          <div className="codes">
            {choices.map((date) => (
              <button
                key={date}
                data-binary={date}
                disabled={wrong.includes(date)}
                onClick={() => select(date)}
              >
                <b>{wrong.includes(date) ? date : date.toString(2).padStart(5, '0')}</b>
                <span>сентября</span>
              </button>
            ))}
          </div>
          <strong role="status">{answer || 'Найди тройку в двоичном коде'}</strong>
        </div>
      </div>
      <div className="hint">Разряды справа налево - 1, 2, 4, 8, 16.</div>
    </>
  )
}
