import { RotateCcw } from 'lucide-react'
import { formatTime } from '@/lib/round'
import { ShareButton } from './ShareButton'

type Props = {
  time: number
  scene: string
  classic: boolean
  challenge: number | null
  record: boolean
  penaltySeconds: number
  onStart: () => void
}

export function VictoryScreen({ time, scene, classic, challenge, record, penaltySeconds, onStart }: Props) {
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
        <p>
          {penaltySeconds
            ? formatTime(time - penaltySeconds * 100) + ' + ' + penaltySeconds + ' с штрафа'
            : 'Все 10 листков твои'}
          {record ? '. Новый рекорд!' : '!'}
        </p>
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
        <ShareButton classic={classic} time={time} scene={scene} />
      </div>
    </section>
  )
}
