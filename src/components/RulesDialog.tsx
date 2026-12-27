import { useEffect, useRef } from 'react'
import { CircleHelp, House, Play, RotateCcw, X } from 'lucide-react'

type Props = {
  rules: boolean
  onClose: () => void
  onRules: () => void
  onHome: () => void
  onRestart: () => void
}

export function RulesDialog({ rules, onClose, onRules, onHome, onRestart }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="dialog-in">
        <button className="icon close" onClick={onClose} aria-label="Закрыть">
          <X />
        </button>
        <h2 id="dialog-title">{rules ? 'Как играть' : 'Пауза'}</h2>
        {rules ? (
          <>
            <ol>
              <li>Поймай 10 троек на время. За голову или четвёрку - секунда штрафа.</li>
              <li>Певец сдувает листки, а тираннозавр их кусает.</li>
              <li>
                Видишь прицел? Лови листок до выстрела жабы. После укуса или выстрела он на секунду
                недоступен.
              </li>
              <li>
                Поймай три подряд с интервалом до 1,2 секунды. Листки замедлятся на 2 секунды.
              </li>
              <li>В конце вызови друга на поединок.</li>
            </ol>
            <p className="keys">Tab выбирает листок, Enter ловит, Esc ставит игру на паузу.</p>
            <p className="source">
              <a
                href="https://commons.wikimedia.org/wiki/File:Михаил_Шуфутинский_(03-09-2021)_(cropped).png"
                target="_blank"
                rel="noreferrer"
              >
                Кадр от 3 сентября 2021 года
              </a>{' '}
              - оператор канала Дениса Клявера,{' '}
              <a
                href="https://creativecommons.org/licenses/by/3.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY 3.0
              </a>
              . Для коллажа изменены кадрирование и цвет, добавлены эффекты.
            </p>
            <button className="primary" onClick={onClose}>
              Понятно
            </button>
          </>
        ) : (
          <div className="pause-actions">
            <button className="primary" data-action="resume" onClick={onClose}>
              <Play fill="currentColor" />
              Продолжить
            </button>
            <button className="text-button" data-action="restart" onClick={onRestart}>
              <RotateCcw />
              Начать заново
            </button>
            <button className="text-button" data-action="rules" onClick={onRules}>
              <CircleHelp />
              Как играть
            </button>
            <button className="text-button" onClick={onHome}>
              <House />В меню
            </button>
          </div>
        )}
      </div>
    </dialog>
  )
}
