import { RotateCcw } from 'lucide-react'
import { formatTime } from '@/lib/round'
import { ShareButton } from './ShareButton'

type Props = {
  time: number
  challenge: number | null
  record: boolean
  onStart: () => void
}

export function VictoryScreen({ time, challenge, record, onStart }: Props) {
  return (
    <section className="intro finish" data-finish>
      <div className="fall" aria-hidden>
        {Array.from({ length: 24 }, (_, i) => (
          <i key={i} style={{ left: ((i * 37) % 100) + '%', animationDelay: (i % 8) * 0.15 + 's' }} />
        ))}
      </div>
      <h1>
        И снова
        <br />
        <em>3 сентября!</em>
      </h1>
      <div role="status">
        <p>Все 10 листков пойманы{record ? '. Новый рекорд!' : '!'}</p>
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
        <ShareButton time={time} />
      </div>
    </section>
  )
}
