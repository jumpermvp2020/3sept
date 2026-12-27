import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUp, Crosshair, Repeat2 } from 'lucide-react'
import { brushes, loadArt, type Key, type Say, type Stage, type StageState } from '@/lib/arcade'
import { createJump, createPursuit } from '@/lib/scenes'
import { scientists } from '@/lib/story'
import { createPlatform, createDodge } from '@/lib/platform'
import { createRace } from '@/lib/race'

type Part = 'jump1' | 'jump2' | 'jump3' | 'pursuit' | 'platform' | 'dodge' | 'race'
let art: ReturnType<typeof loadArt> | undefined
let portraits: HTMLImageElement[]
function preloadArcade() {
  art ??= loadArt()
  portraits ??= scientists.map(({ id }) => {
    const image = new Image()
    image.src = '/science-' + id + '.webp'
    return image
  })
  return art
}

// The menu preloads the first sheets. A slow connection must not cost the player time.
export function useArtwork(phase: string, classic: boolean) {
  const [status, setStatus] = useState<'ready' | 'waiting' | 'error'>('ready')
  const [attempt, retry] = useState(0)
  useLayoutEffect(() => {
    if (classic) return
    const imagesByName = preloadArcade()
    const {
      quest,
      traffic,
      september,
      doc,
      marty,
      debate,
      shock,
      cameos,
      park,
      neo,
      terminator,
      tinky,
      dipsy,
      laa,
      po,
    } = imagesByName
    if (phase === 'leaves' || phase === 'final') return
    const needed: Record<string, HTMLImageElement[]> = {
      matrix: [terminator, neo],
      jump1: [quest, doc, marty, cameos],
      jump2: [quest, debate, cameos],
      jump3: [quest, shock, cameos],
      more: [park],
      pursuit: [quest, september],
      stomp: [quest, tinky, dipsy, laa, po],
      science: portraits,
      platform: [quest, september],
      dodge: [quest, september, cameos],
      race: [quest, traffic],
    }
    const images = needed[phase]
    function check() {
      setStatus(
        images.some((i) => i.complete && !i.naturalWidth)
          ? 'error'
          : images.every((i) => i.complete)
            ? 'ready'
            : 'waiting',
      )
    }
    for (const image of images) {
      image.addEventListener('load', check)
      image.addEventListener('error', check)
      if (attempt && image.complete && !image.naturalWidth) image.src = image.src
    }
    check()
    return () => {
      for (const image of images) {
        image.removeEventListener('load', check)
        image.removeEventListener('error', check)
      }
    }
  }, [phase, classic, attempt])
  return { status, reload: () => retry(attempt + 1) }
}

const make: Record<Part, () => Stage> = {
  jump1: () => createJump(1),
  jump2: () => createJump(2),
  jump3: () => createJump(3),
  platform: createPlatform,
  dodge: createDodge,
  race: createRace,
  pursuit: createPursuit,
}
const shortcuts: Record<string, Key> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
}
const weapons: Record<string, Key> = {
  KeyF: 'fire',
  KeyX: 'fire',
  KeyQ: 'switch',
  Digit1: 'one',
  Digit2: 'two',
  Digit3: 'three',
}

type Props = {
  part: Part
  paused: boolean
  say: Say
  penalty: (s: number) => void
  complete: () => void
}
export function Arcade({ part, paused, say, penalty, complete }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<Stage | null>(null)
  const elapsed = useRef(0)
  const [state, setState] = useState<StageState>({ progress: 0, status: '' })
  const callbacks = useRef({ say, penalty, complete })
  const input = useRef({ keys: new Set<Key>(), pressed: new Set<Key>() })
  const game = part === 'race' || part === 'platform' || part === 'dodge'
  const racing = part === 'race'
  useLayoutEffect(() => {
    callbacks.current = { say, penalty, complete }
  })
  useLayoutEffect(() => {
    if (paused) return
    const surface = canvas.current!
    const ctx = surface.getContext('2d')!
    const assets = preloadArcade()
    const draw = brushes(ctx, assets)
    const run = (stage.current ??= make[part]())
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const { keys, pressed } = input.current
    const bind: Record<string, Key> = {
      ...shortcuts,
      ...(part === 'platform' ? weapons : {}),
      ArrowUp: racing ? 'gas' : 'jump',
      KeyW: racing ? 'gas' : 'jump',
      Space: racing ? 'gas' : 'jump',
      ArrowDown: 'brake',
      KeyS: 'brake',
    }
    function keyboard(e: KeyboardEvent) {
      const key = bind[e.code]
      if (!key || e.ctrlKey || e.metaKey || e.altKey || !game) return
      e.preventDefault()
      if (e.type === 'keyup') keys.delete(key)
      else if (!e.repeat) {
        pressed.add(key)
        keys.add(key)
      }
    }
    function reset() {
      keys.clear()
      pressed.clear()
    }
    window.addEventListener('keydown', keyboard)
    window.addEventListener('keyup', keyboard)
    window.addEventListener('blur', reset)
    let previous = performance.now()
    let frame = 0
    let current = ''
    const tick = (now: number) => {
      const w = surface.clientWidth,
        h = surface.clientHeight
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000))
      previous = now
      if (w > 0 && h > 0) {
        if (surface.width !== Math.round(w * ratio) || surface.height !== Math.round(h * ratio)) {
          surface.width = Math.round(w * ratio)
          surface.height = Math.round(h * ratio)
        }
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
        ctx.clearRect(0, 0, w, h)
        elapsed.current += dt
        ctx.save()
        const result = run({
          w,
          h,
          dt,
          ctx,
          seconds: elapsed.current,
          keys,
          pressed,
          reduced: motion.matches,
          ...draw,
          penalty: callbacks.current.penalty,
          say: callbacks.current.say,
        })
        ctx.restore()
        pressed.clear()
        if (result.done) {
          callbacks.current.complete()
          return
        }
        const signature = result.status + result.weapon + Math.floor(result.progress * 100)
        if (game && current !== signature) {
          current = signature
          setState(result)
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('keyup', keyboard)
      window.removeEventListener('blur', reset)
      reset()
    }
  }, [part, paused, game, racing])

  function control(key: Key, title: string, shortcut: string, icon?: React.ReactNode) {
    const release = () => {
      input.current.keys.delete(key)
    }
    return (
      <button
        data-control={key}
        aria-label={title}
        onPointerDown={(e) => {
          if (paused || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          input.current.keys.add(key)
          input.current.pressed.add(key)
        }}
        onPointerUp={release}
        onLostPointerCapture={release}
        onPointerCancel={release}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          if (e.detail === 0 && !paused) input.current.pressed.add(key)
        }}
      >
        {icon} {key !== 'left' && key !== 'right' && <b>{title}</b>} <kbd>{shortcut}</kbd>
      </button>
    )
  }
  const drawing = (
    <canvas
      className="playfield"
      ref={canvas}
      role="img"
      aria-label={state.status || (part === 'pursuit' ? 'Погоня за рябиной' : 'Машина времени')}
    />
  )
  if (part === 'pursuit') return drawing
  return (
    <>
      <div className="scene">
        {drawing}
        {game && (
          <div className="route-meter">
            <div style={{ width: Math.min(100, 100 * state.progress) + '%' }} />
          </div>
        )}
      </div>
      {game && (
        <div className="gamepad" data-weapon={state.weapon}>
          <span className="objective" role="status">
            {state.status}
          </span>
          <div className="controls">
            {control('left', 'Влево', '←', <ArrowLeft />)}
            {control('right', 'Вправо', '→', <ArrowRight />)}
            {racing ? (
              <>
                {control('brake', 'Тормоз', '↓')}
                {control('gas', 'Газ', '↑')}
              </>
            ) : part === 'dodge' ? (
              control('jump', 'Прыжок', '↑', <ArrowUp />)
            ) : (
              <>
                {control('switch', state.weapon || 'Степлер', 'Q', <Repeat2 />)}
                {control('jump', 'Прыжок', '↑', <ArrowUp />)}
                {control('fire', 'Огонь', 'F', <Crosshair />)}
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
