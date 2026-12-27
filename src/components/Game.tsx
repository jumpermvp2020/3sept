'use client'

import { FrontPage } from './FrontPage'
import { House, Pause, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { challengeTime, preference, readTime, TOTAL } from '@/lib/round'
import { scenes } from '@/lib/hazards'
import { useSoundManager } from '@/lib/soundManager'
import { useYandexMetrika } from '@/lib/yandexMetrika'
import { useGoogleAnalytics } from '@/lib/googleAnalytics'
import { CalendarField } from './CalendarPage'
import { VictoryScreen } from './VictoryScreen'
import { StartButton } from './StartButton'
import { BottomPanel } from './BottomPanel'
import { RulesDialog } from './RulesDialog'
import { ShareButton } from './ShareButton'

export default function Game() {
  const [screen, setScreen] = useState<'menu' | 'round' | 'finish'>('menu')
  const [dialog, setDialog] = useState<'pause' | 'rules' | null>(null)
  const [classic, setClassic] = useState(false)
  const bestKey = classic ? 'best' : 'adventure-best'
  const [best, setBest] = useState<number | null>(null)
  const [challenge, setChallenge] = useState<number | null>(null)
  const [result, setResult] = useState({ time: 0, record: false, penaltySeconds: 0 })
  const [round, setRound] = useState(0)
  const [firstScene, setFirstScene] = useState(0)
  const opening = (firstScene + 2 * Math.max(0, round - 1)) % scenes.length
  const sound = useSoundManager()
  const metrika = useYandexMetrika(104007551)
  const analytics = useGoogleAnalytics()
  const playing = screen === 'round'
  const finished = screen === 'finish'

  useEffect(() => {
    const time = challengeTime(location.search)
    const old = !!time && new URLSearchParams(location.search).get('game') !== 'trip'
    setClassic(old)
    setBest(readTime(preference(old ? 'best' : 'adventure-best')))
    setChallenge(time)
    if (time) {
      const first = new URLSearchParams(location.search).get('scene')
      setFirstScene(
        Math.max(
          0,
          scenes.findIndex((name) => name === first),
        ),
      )
    }
  }, [])

  function pause() {
    sound.pause()
    setDialog('pause')
  }

  useEffect(() => {
    function onHide() {
      if (!document.hidden) return
      if (playing && !dialog) pause()
      else if (!playing) sound.stop()
    }
    function onKey(event: KeyboardEvent) {
      if (playing && !dialog && event.key === 'Escape' && !event.repeat) {
        event.preventDefault()
        pause()
      }
    }
    document.addEventListener('visibilitychange', onHide)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      document.removeEventListener('keydown', onKey)
    }
  })

  function closeDialog() {
    if (playing && dialog === 'rules') return setDialog('pause')
    if (playing) sound.resume()
    setDialog(null)
  }

  function home() {
    sound.stop()
    setScreen('menu')
    setDialog(null)
    if (challenge) {
      history.replaceState(null, '', '/')
      setChallenge(null)
      setClassic(false)
      setFirstScene(0)
      setBest(readTime(preference('adventure-best')))
    }
  }

  function start() {
    sound.stop()
    if (screen !== 'menu') {
      metrika.trackGameReset()
      analytics.trackGameReset()
    }
    setRound(round + 1)
    setScreen('round')
    setDialog(null)
    metrika.trackGameStart()
    analytics.trackGameStart()
  }

  function onCatch(id: number, time: number, caught: number, penaltySeconds: number) {
    const seconds = Math.floor(time / 100)
    metrika.trackCalendarClick(id, seconds)
    analytics.trackCalendarClick(id, seconds)
    if (caught < TOTAL) {
      if (sound.enabled && !sound.playing) sound.play('mus', true, caught === 1)
      return
    }

    const previous = readTime(preference(bestKey)) ?? best
    const record = previous === null || time < previous
    if (record) preference(bestKey, String(time))
    setBest(record ? time : previous)
    setResult({ time, record, penaltySeconds })
    setScreen('finish')
    if (sound.enabled) sound.play('final', true, true)
    metrika.trackGameVictory(seconds, caught)
    analytics.trackGameVictory(seconds, caught)
  }

  return (
    <main className={`site ${playing ? 'in-game' : ''}`}>
      <audio ref={sound.audio} onEnded={sound.stop} preload="none" />
      <header className="masthead">
        <div className="brand">
          <span className="star" aria-hidden />
          <span>Шуфутинская правда</span>
        </div>
        <nav aria-label="Управление">
          {playing ? (
            <button data-action="pause" className="text-button" onClick={pause} aria-label="Пауза">
              <Pause fill="currentColor" />
              <span>Пауза</span>
            </button>
          ) : finished || challenge ? (
            <button className="text-button" onClick={home} aria-label="В меню">
              <House />
              <span>В меню</span>
            </button>
          ) : (
            <ShareButton />
          )}
          <button
            data-action="sound"
            className="icon sound"
            aria-pressed={sound.enabled}
            aria-label="Звук"
            title={sound.enabled ? 'Выключить звук' : 'Включить звук'}
            onClick={() => {
              sound.toggleSound()
              if (!sound.enabled && (playing || finished)) sound.play(finished ? 'final' : 'mus', true)
            }}
          >
            {sound.enabled ? <Volume2 /> : <VolumeX />}
          </button>
        </nav>
        {!playing && (
          <div className="edition">
            <span>Выпуск № 3</span>
            <strong>3 сентября</strong>
            <span>Цена 3 коп.</span>
          </div>
        )}
      </header>
      {playing ? (
        <CalendarField
          key={round}
          classic={classic}
          sound={sound}
          opening={opening}
          paused={!!dialog}
          challenge={challenge}
          onCatch={onCatch}
        />
      ) : (
        <>
          <div className="poster">
            {finished ? (
              <VictoryScreen
                classic={classic}
                {...result}
                scene={scenes[opening]}
                challenge={challenge}
                onStart={start}
              />
            ) : (
              <StartButton
                classic={classic}
                onStart={start}
                onRules={() => setDialog('rules')}
                challenge={challenge}
              />
            )}
            <FrontPage />
          </div>
          <BottomPanel sound={sound} best={best} finished={finished} />
        </>
      )}
      {sound.failed && (
        <div role="status" className="error">
          Не удалось включить звук
        </div>
      )}
      {dialog && (
        <RulesDialog
          key={dialog}
          classic={classic}
          rules={dialog === 'rules'}
          onClose={closeDialog}
          onRules={() => setDialog('rules')}
          onHome={home}
          onRestart={start}
        />
      )}
    </main>
  )
}
