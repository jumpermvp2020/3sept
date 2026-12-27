import { Pause, Play, Trophy } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { formatTime } from '@/lib/round'
import type { useSoundManager } from '@/lib/soundManager'

type Props = {
  sound: ReturnType<typeof useSoundManager>
  best: number | null
  finished: boolean
}

const bars = [
  4, 7, 11, 6, 18, 13, 23, 12, 10, 5, 13, 18, 12, 6, 9, 19, 27, 17, 9, 16, 10, 5, 9, 14, 20, 12, 16, 9, 6, 14,
  24, 19, 9, 15, 11, 5, 10, 16, 21, 15, 6, 11, 15, 7, 5, 8, 5,
]

export function BottomPanel({ sound, best, finished }: Props) {
  const [progress, setProgress] = useState(0)
  const { audio, playing, toggleTrack } = sound
  const song = playing === 'mus'

  useEffect(() => {
    const node = audio.current
    if (!node) return
    const update = () =>
      setProgress(
        node.getAttribute('src') === '/mus.mp3' && !node.ended ? node.currentTime / node.duration || 0 : 0,
      )
    update()
    node.addEventListener('timeupdate', update)
    return () => node.removeEventListener('timeupdate', update)
  }, [audio, playing])

  return (
    <footer className="bottom">
      <div className="player">
        <button
          className="song"
          aria-label={song ? 'Приостановить песню' : 'Включить песню'}
          aria-pressed={song}
          onClick={() => toggleTrack('mus', finished)}
        >
          <span aria-hidden className="vinyl" />
          <span className="track-label">
            <b>Третье сентября</b>
            <small>Михаил Шуфутинский</small>
          </span>
          <span className="mini-play">{song ? <Pause /> : <Play />}</span>
          <span className="wave" aria-hidden>
            {bars.map((height, i) => (
              <i key={i} style={{ height }} className={i / bars.length < progress ? 'played' : ''} />
            ))}
          </span>
        </button>
        {finished && (
          <button
            className="frog"
            aria-label="Лягушка"
            aria-pressed={playing === 'final'}
            onClick={() => toggleTrack('final', true)}
          >
            <Image src="/frog.webp" alt="" width={64} height={96} />
          </button>
        )}
      </div>
      <div className="record">
        <Trophy aria-hidden />
        <div>
          <small>Личный рекорд</small>
          <b>{best ? formatTime(best) : 'Пока нет'}</b>
        </div>
      </div>
    </footer>
  )
}
