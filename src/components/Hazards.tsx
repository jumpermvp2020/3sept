import Image from 'next/image'

const cast = [
  ['major', 'Товарищ майор', 'Документики!'],
  ['prosecutor', 'Прокурор', 'Протестую!'],
  ['dog', 'Дворняга', 'Гав!'],
  ['sumo', 'Сумоист', 'Ха-ха-ха!'],
  ['fire', 'Костёр', ''],
  ['fire2', 'Костёр', ''],
  ['rowan', 'Рябина', 'Пли!'],
  ['buckwheat', 'Гречка', 'Гречка'],
  ['rice', 'Рис', 'Рис'],
  ['star', 'Певец', 'Ля-я-я!'],
  ['rex', 'Тираннозавр', 'Кусь!'],
  ['toad', 'Жаба-мутант', 'Пиу-пиу!'],
]

function Cutout({ id }: { id: string }) {
  const heads = id === 'star' || id === 'rex' || id === 'toad'
  return (
    <span className={heads ? 'sprite heads' : 'sprite'} aria-hidden>
      <Image
        src={heads ? '/invaders.webp' : '/september.webp'}
        alt=""
        width={heads ? 1020 : 1152}
        height={heads ? 340 : 576}
        loading="eager"
        draggable={false}
        onLoad={(e) => {
          e.currentTarget.closest('button')!.dataset.ready = 'true'
        }}
      />
    </span>
  )
}

export function Hazards({ onMiss }: { onMiss: (button: HTMLElement) => void }) {
  return (
    <div className="hazards">
      <button
        hidden
        tabIndex={-1}
        data-decoy
        aria-label="4 сентября. Штраф одна секунда"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onClick={(e) => onMiss(e.currentTarget)}
      >
        <span className="paper" aria-hidden>
          <b>4</b>сентября
        </span>
      </button>
      {cast.map(([id, name, caption]) => (
        <button
          key={id}
          hidden
          tabIndex={-1}
          data-enemy={id}
          aria-label={`${name}. Штраф одна секунда`}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onClick={(e) => onMiss(e.currentTarget)}
        >
          <Cutout id={id} />
          {caption && <i aria-hidden>{caption}</i>}
        </button>
      ))}
      <div className="downpour" aria-hidden />
      {Array.from({ length: 8 }, (_, id) => (
        <span key={id} className="shot" hidden aria-hidden />
      ))}
      <div className="bout" hidden aria-hidden />
      <svg className="laser-sight" aria-hidden="true">
        <path id="beams" />
        <use href="#beams" />
        <g>
          <circle r="25" />
          <line x1="-34" x2="-13" />
          <line x1="13" x2="34" />
          <line y1="-34" y2="-13" />
          <line y1="13" y2="34" />
        </g>
      </svg>
    </div>
  )
}
