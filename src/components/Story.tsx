import Image from 'next/image'
import { useEffect, useState, type ReactNode } from 'react'
import { Check, ThumbsUp } from 'lucide-react'
import { scientists, useCue, type StoryProps } from '@/lib/story'

type ParkProps = Omit<StoryProps, 'complete'> & {
  caught: number
  leaf: (id: number) => ReactNode
}

export function Park({ paused, say, caught, leaf }: ParkProps) {
  const [spell, setSpell] = useState(false)
  const free = useCue(670, paused, spell)
  const bitten = caught === 6 && !free
  const line = free
    ? 'Лунный луч!'
    : bitten
      ? 'Во имя Луны, выплюнь сентябрь!'
      : 'Три листка до следующего прыжка!'
  useEffect(() => {
    say(line, 'moon')
  }, [line, say])
  return (
    <>
      <div className={'park story-panel' + (spell ? ' moonlight' : '')}>
        <div className="jungle" aria-hidden>
          <div className="volcano" />
          <div className="leaves-edge" />
        </div>
        <h2>Парк юрского периода</h2>
        <div className={'tyrant' + (bitten ? ' biting' : '')} aria-hidden>
          <i className="clipping" />
          {bitten && (
            <span className="stolen">
              <span className="paper">
                <b>3</b>сентября
              </span>
            </span>
          )}
        </div>
        <button
          type="button"
          className="moon"
          data-moon=""
          aria-label="Сейлор Мун, спаси листок!"
          disabled={!bitten || spell || paused}
          onClick={() => setSpell(true)}
        >
          <i className="clipping" />
          <span>{spell ? 'Лунный луч!' : bitten ? 'Жми на меня!' : 'Сейлор Мун'}</span>
        </button>
        {spell && <div className="moonbeam" aria-hidden />}
        {!bitten && (
          <div key={caught} className={'lane relic relic-' + caught}>
            {leaf(caught)}
          </div>
        )}
      </div>
      <div className="hint" role="status">
        {bitten
          ? 'Тираннозавр схватил тройку! Нажми на Сейлор Мун.'
          : free
            ? 'Забирай тройку, пока ящер в шоке!'
            : 'Лови тройки, пока их не съел тираннозавр!'}
      </div>
    </>
  )
}

const tubbies = ['Тинки-Винки', 'Дипси', 'Ляля', 'По']
const rant = 'Современные политики в детстве смотрели "Телепузиков". Вот откуда у нас такие проблемы!'

function useFinish(done: boolean, paused: boolean, complete: () => void) {
  const leave = useCue(1150, paused, done)
  useEffect(() => {
    if (leave && !paused) complete()
  }, [leave, paused, complete])
}

function Landing({ paused, onLand }: { paused: boolean; onLand: () => void }) {
  const landed = useCue(410, paused)
  useEffect(() => {
    if (landed && !paused) onLand()
  }, [landed, paused, onLand])
  return null
}

export function Broadcast({ paused, say, complete }: StoryProps) {
  const [smashed, setSmashed] = useState<number[]>([])
  const [aim, setAim] = useState<number | null>(null)
  const done = smashed.length === tubbies.length
  const onAir = useCue(4200, paused)
  useFinish(done && onAir, paused, complete)
  useEffect(() => say(rant, 'singer'), [say])
  const position = aim ?? smashed[smashed.length - 1] ?? 1.5
  return (
    <>
      <div className="broadcast story-panel">
        <div className="test-pattern" aria-hidden />
        <div className="transcript">
          <h2>{done ? 'Конец вещания!' : 'Прямой эфир'}</h2>
          <p>{rant}</p>
        </div>
        <div className="airwaves">
          {tubbies.map((name, i) => {
            const hit = smashed.includes(i)
            return (
              <button
                type="button"
                key={i}
                data-stomp={i}
                disabled={paused || aim !== null || hit}
                className={hit ? 'smashed' : ''}
                aria-label={'Растоптать - ' + name}
                onClick={() => setAim(i)}
              >
                <i className="clipping" />
                {hit && <span className="impact">{['ХРЯСЬ!', 'БАЦ!', 'БУМ!', 'ПО!'][i]}</span>}
              </button>
            )
          })}
          <div
            className={'jumper' + (smashed.length ? ' grounded' : '')}
            style={{ left: ((position + 0.5) * 100) / tubbies.length + '%' }}
            aria-hidden
          >
            <i key={aim ?? 'standing'} className={aim === null ? '' : 'flying'} />
          </div>
          {aim !== null && (
            <Landing
              paused={paused}
              onLand={() => {
                setSmashed([...smashed, aim])
                setAim(null)
              }}
            />
          )}
        </div>
      </div>
      <div className="hint" role="status">
        {done
          ? 'Эфир свободен. Давайте сюда учёных!'
          : 'Жми на телепузиков. Осталось ' + (tubbies.length - smashed.length)}
      </div>
    </>
  )
}

export function Science({ paused, say, complete }: StoryProps) {
  const [likes, setLikes] = useState<string[]>([])
  const done = likes.length === scientists.length
  useFinish(done, paused, complete)
  useEffect(() => say('Чуваки, вот вы делаете правильное дело!', 'singer'), [say])
  return (
    <>
      <div className="science story-panel">
        <div className="science-title">
          <h2>Науку в эфир!</h2>
          <p>Чуваки, вот вы делаете правильное дело!</p>
        </div>
        <div className="honours">
          {scientists.map(({ id, name, field }) => {
            const liked = likes.includes(id)
            return (
              <article key={id} className={id}>
                <div className="photo">
                  <Image src={'/science-' + id + '.webp'} alt="" fill loading="eager" draggable={false} />
                </div>
                <div className="byline">
                  <small>{field}</small>
                  <strong>{name}</strong>
                </div>
                <button
                  type="button"
                  data-like={id}
                  aria-pressed={liked}
                  aria-label={'Поставить лайк - ' + name}
                  disabled={paused || liked}
                  onClick={() => setLikes([...likes, id])}
                >
                  {liked ? (
                    <>
                      <Check />
                      Есть!
                      <i aria-hidden>
                        <ThumbsUp fill="currentColor" />
                      </i>
                    </>
                  ) : (
                    <>
                      <ThumbsUp />
                      Лайк
                    </>
                  )}
                </button>
              </article>
            )
          })}
        </div>
      </div>
      <div className="hint" role="status">
        {done
          ? 'Наука победила! Но гарниры против...'
          : 'Поставь лайк каждому учёному. Уже ' + likes.length + ' из 3'}
      </div>
    </>
  )
}
