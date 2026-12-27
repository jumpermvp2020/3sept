import { RotateCcw } from 'lucide-react'
import { formatTime } from '@/lib/round'
import { ShareButton } from './ShareButton'

type Props = {
  time: number
  scene: string
  challenge: number | null
  record: boolean
  onStart: () => void
}

export function VictoryScreen({ time, scene, challenge, record, onStart }: Props) {
  return (
    <section className="intro finish" data-finish>
      <div className="fall" aria-hidden>
        {Array.from({ length: 24 }, (_, i) => (
          <i key={i} style={{ left: ((i * 37) % 100) + '%', animationDelay: (i % 8) * 0.15 + 's' }} />
        ))}
      </div>
      <h1>
        Завтра
        <br />
        <em>снова 3-е!</em>
      </h1>
      <div role="status">
        <p>Все 10 листков твои{record ? '. Новый рекорд!' : '!'}</p>
        <strong className="result">{formatTime(time)}</strong>
        {challenge && (
          <div className="challenge" data-challenge>
            {challenge === time ? 'Ничья!' : challenge > time ? 'Ты быстрее!' : 'Друг быстрее.'} Время друга{' '}
            <b>{formatTime(challenge)}</b>
          </div>
        )}
      </div>
      <div className="actions">
        <button className="primary" data-action="start" onClick={onStart}>
          <RotateCcw />
          Ещё раз
        </button>
        <ShareButton time={time} scene={scene} />
      </div>
    </section>
  )
}
