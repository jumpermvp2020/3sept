import { useEffect, useState } from 'react'
import { useCue } from '@/lib/story'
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
  const unlocked = useCue(3300, paused)
  const [wrong, setWrong] = useState<number[]>([])
  const [answer, setAnswer] = useState('')
  const choices = [5, 3, 6].map((_, i, dates) => dates[(opening + i) % dates.length])
  useEffect(() => {
    say('Я вернулся. За третьим сентября!', 'metal')
  }, [say])
  function select(date: number) {
    if (!unlocked || paused || wrong.includes(date)) return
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
          {Array.from({ length: 30 }, (_, i) => (
            <i
              key={i}
              style={{ animationDelay: -i * 0.23 + 's', animationDuration: 2.7 + (i % 5) * 0.57 + 's' }}
            >
              {(i % 2 ? '011010000101010' : '101000111011010').repeat(4)}
            </i>
          ))}
        </div>
        {!unlocked ? (
          <div className="console boot">
            <div className="metal" aria-hidden />
            <h2>Терминатор</h2>
            <strong>Я вернулся. За третьим сентября!</strong>
          </div>
        ) : (
          <div className="console" key={wrong.length}>
            <div className="matrix-cast">
              <div className="metal" aria-label="Терминатор" role="img" />
              <div className="neo" role="img" aria-label="Нео" />
            </div>
            <h2>Матрица. Где 3 сентября?</h2>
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
            <strong role="status">{answer || 'Нео ждёт код для прыжка во времени'}</strong>
          </div>
        )}
      </div>
      <div className="hint">Разряды справа налево - 1, 2, 4, 8, 16.</div>
    </>
  )
}
