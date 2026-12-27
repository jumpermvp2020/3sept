import { CircleHelp, Play, Swords } from 'lucide-react'
import { formatTime } from '@/lib/round'

type Props = {
  challenge: number | null
  onStart: () => void
  onRules: () => void
}

export function StartButton({ challenge, onStart, onRules }: Props) {
  return (
    <section className="intro">
      <h1>
        Я календарь
        <br />
        <em>
          переверну!
          <svg
            className="underline"
            aria-hidden
            viewBox="0 0 470 32"
            fill="currentColor"
            preserveAspectRatio="none"
          >
            <path d="M3 24C94 6 317-8 458 12l9 3-9 1C328 5 155 11 17 30L0 29Z" />
            <path d="M85 27C171 11 315 7 389 17C278 11 178 20 85 27Z" />
          </svg>
        </em>
      </h1>
      <p>
        Поймай все <strong>10 листков</strong> календаря
        <br />
        как можно быстрее.
      </p>
      {challenge && (
        <div className="challenge" data-challenge>
          <Swords /> Время друга <b>{formatTime(challenge)}</b>
        </div>
      )}
      <div className="actions">
        <button className="primary" data-action="start" onClick={onStart}>
          <Play fill="currentColor" />
          {challenge ? 'Принять вызов' : 'Начать игру'}
        </button>
        <button className="text-button" data-action="rules" onClick={onRules}>
          <CircleHelp /> Как играть
        </button>
      </div>
    </section>
  )
}
