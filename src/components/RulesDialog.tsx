import { useEffect, useRef } from 'react'
import { scientists } from '@/lib/story'
import { CircleHelp, House, Play, RotateCcw, X } from 'lucide-react'

type Props = {
  rules: boolean
  classic: boolean
  onClose: () => void
  onRules: () => void
  onHome: () => void
  onRestart: () => void
}

export function RulesDialog({ rules, classic, onClose, onRules, onHome, onRestart }: Props) {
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
            {classic ? (
              <ol>
                <li>Лови 10 троек на время. За четвёрку, костёр или персонажа - секунда штрафа.</li>
                <li>Собака утащила листок? Бери прямо из пасти. Видишь прицел? Хватай до выстрела.</li>
                <li>На листке штамп? Пока он не исчезнет, лови другие тройки.</li>
                <li>Поймай три подряд с интервалом до 1,2 секунды. Листки замедлятся на 2 секунды.</li>
                <li>С каждым заходом меняется первая сцена. После финиша можно вызвать друга.</li>
              </ol>
            ) : (
              <ol>
                <li>Собери 10 троек. За промах, ошибку в коде, удар или аварию - секунда штрафа.</li>
                <li>Расшифруй тройку. В парке нажми на Сейлор Мун, чтобы спасти листок из пасти.</li>
                <li>
                  Нажимай на телепузиков, чтобы растоптать их. На следующей полосе поставь лайк каждому
                  учёному.
                </li>
                <li>Против Гречки и Риса удерживай огонь (F). Меняй оружие кнопкой Q или 1, 2, 3.</li>
                <li>
                  Когда появится майор, 10 секунд уворачивайся от дел. Беги (← →), прыгай (↑), затем садись в
                  машину справа.
                </li>
                <li>
                  На дороге рули стрелками ← и →, газуй (↑) и тормози (↓). На телефоне жми кнопки под игрой.
                </li>
                <li>После стены поймай последнюю тройку. Только тогда остановится время.</li>
              </ol>
            )}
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
              <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
                CC BY 3.0
              </a>
              . Для коллажа изменены кадрирование и цвет, добавлены эффекты. Портреты учёных из Wikimedia
              Commons -{' '}
              {scientists.map(({ file, name }, i) => (
                <span key={file}>
                  {i > 0 ? ', ' : ''}
                  <a
                    href={'https://commons.wikimedia.org/wiki/File:' + file}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {name}
                  </a>
                </span>
              ))}
              .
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
