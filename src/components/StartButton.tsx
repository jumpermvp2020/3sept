import { CircleHelp, Play, Swords } from 'lucide-react'
import { formatTime } from '@/lib/round'

type Props = {
  challenge: number | null
  classic: boolean
  onStart: () => void
  onRules: () => void
}

export function StartButton({ challenge, classic, onStart, onRules }: Props) {
  return (
    <section className="intro">
      <div className="urgent">Экстренный выпуск</div>
      <h1>
        Четвёртого
        <br />
        <em>не будет!</em>
      </h1>
      <p>
        {classic ? (
          <>
            Поймай <strong>10 листков</strong> календаря на скорость.
          </>
        ) : (
          <>
            Поймай <strong>10 троек</strong>, отбейся от майора
            <br /> и попробуй уехать из <strong>3 сентября.</strong>
          </>
        )}
      </p>
      {challenge && (
        <div className="challenge" data-challenge>
          <Swords /> Время друга <b>{formatTime(challenge)}</b>
        </div>
      )}
      <div className="actions">
        <button className="primary" data-action="start" onClick={onStart}>
          <Play fill="currentColor" />
          {challenge ? 'Принять вызов' : 'Ловить листки!'}
        </button>
        <button className="text-button" data-action="rules" onClick={onRules}>
          <CircleHelp /> Как играть
        </button>
      </div>
    </section>
  )
}
