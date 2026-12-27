import { Check, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatTime } from '@/lib/round'

export function ShareButton({
  time,
  scene = 'patrol',
  classic,
}: {
  time?: number
  scene?: string
  classic?: boolean
}) {
  const [status, setStatus] = useState<'ready' | 'copied' | 'manual'>('ready')
  const url = 'https://3sept.ru/' + (time ? `?t=${time}&scene=${scene}${classic ? '' : '&game=trip'}` : '')
  const text = time
    ? `10 листков за ${formatTime(time)}. Всё равно 3 сентября! Сможешь быстрее?`
    : 'Четвёртого не будет! За сколько ты поймаешь 10 листков календаря?'

  useEffect(() => {
    if (status !== 'copied') return
    const timer = setTimeout(() => setStatus('ready'), 2400)
    return () => clearTimeout(timer)
  }, [status])

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: '3 сентября', text, url })
        return
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(time ? `${text} ${url}` : url)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }

  const label = status === 'copied' ? 'Скопировано' : time ? 'Вызвать друга' : 'Поделиться'
  return (
    <div className="share">
      <button type="button" className="text-button" data-action="share" aria-label={label} onClick={share}>
        {status === 'copied' ? <Check /> : <Share2 />}
        <span role="status" className={status}>
          {label}
        </span>
      </button>
      {status === 'manual' && (
        <label className="share-fallback">
          Скопируй ссылку
          <input
            autoFocus
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            onBlur={() => setStatus('ready')}
          />
        </label>
      )}
    </div>
  )
}
