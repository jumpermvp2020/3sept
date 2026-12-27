type Position = { x: number; y: number }
type Target = Position & { sheet: HTMLButtonElement; radius: number }
type Effect = 'gust' | 'bite' | 'zap' | 'seized' | 'jam' | 'heat' | 'fetch'

export const scenes = ['patrol', 'rowan', 'dog', 'sumo', 'boxing', 'chase', 'laser'] as const
const actors = {
  patrol: ['major', 'prosecutor'],
  rowan: ['rowan', 'fire', 'fire2'],
  dog: ['dog'],
  sumo: ['sumo'],
  boxing: ['buckwheat', 'rice'],
  chase: ['star', 'rex'],
  laser: ['toad'],
}
const headlines = {
  quiet: 'Пока тихо. Лови тройки!',
  patrol: 'Товарищ майор проверяет даты',
  rowan: 'Костры горят. Рябина отстреливается!',
  dog: 'Хватай тройку прямо из пасти!',
  sumo: 'От хохота трясёт весь календарь',
  boxing: 'Бой за звание гарнира года',
  chase: 'Кто выпустил тираннозавра?!',
  laser: 'Лови тройку до выстрела!',
}
const duration = 2800
const clamp = (n: number) => Math.max(0, Math.min(n, 1))
const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y)
const mix = (a: number, b: number, p: number) => a + (b - a) * p

function show(node: HTMLElement, x: number, y: number, size: number, angle = 0) {
  if (node.hidden) node.hidden = false
  node.style.width = size + 'px'
  node.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${angle}deg)`
}

// All scene changes, collisions and releases use the active round clock. No timers run on pause.
export function createHazards(field: HTMLElement, opening: number, announce: (s: string) => void) {
  const stage = field.querySelector<HTMLElement>('.hazards')!
  const cast = Object.fromEntries(
    Array.from(stage.querySelectorAll<HTMLElement>('[data-enemy]'), (el) => [el.dataset.enemy!, el]),
  )
  const decoy = stage.querySelector<HTMLElement>('[data-decoy]')!
  const shots = Array.from(stage.querySelectorAll<HTMLElement>('.shot'))
  const rain = stage.querySelector<HTMLElement>('.downpour')!
  const bout = stage.querySelector<HTMLElement>('.bout')!
  const laser = stage.querySelector<SVGSVGElement>('.laser-sight')!
  const rays = laser.querySelector('path')!
  const crosshair = laser.querySelector('g')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const affected = new Map<HTMLButtonElement, { effect: Effect; until: number }>()
  const flown = new Set<HTMLButtonElement>()
  const berries: Target[] = []
  let cycle = -1
  let struck = false
  let aimed: HTMLButtonElement | undefined
  let lastPoint: Position = { x: 0, y: 0 }
  let carried: Target | undefined
  // Track displacement separately so the next frame reads the underlying CSS flight.
  const shifts = new Map<HTMLButtonElement, Position>()
  function shift(sheet: HTMLButtonElement, x: number, y: number) {
    shifts.set(sheet, { x, y })
    sheet.style.translate = `${x}px ${y}px`
  }
  function resetShift(sheet: HTMLButtonElement) {
    shifts.delete(sheet)
    sheet.style.removeProperty('translate')
    sheet.style.removeProperty('--tilt')
  }

  function affect(sheet: HTMLButtonElement, effect: Effect, until: number) {
    sheet.dataset.hit = effect
    sheet.setAttribute('aria-disabled', String(!['gust', 'heat', 'fetch'].includes(effect)))
    affected.set(sheet, { effect, until })
  }

  function release(sheet: HTMLButtonElement) {
    delete sheet.dataset.hit
    sheet.removeAttribute('aria-disabled')
    resetShift(sheet)
    affected.delete(sheet)
  }

  return function update(ms: number, slow: boolean) {
    const turn = Math.floor(ms / duration)
    const t = ms % duration
    const p = t / duration
    const planned = scenes[(opening + turn) % scenes.length]
    // Never activate a hazard or charge a miss until its actual image is decoded.
    const scene = actors[planned].every((id) => cast[id].dataset.ready) ? planned : 'quiet'
    const still = reduced.matches
    if (cycle !== turn || stage.dataset.scene !== scene) {
      cycle = turn
      stage.dataset.scene = scene
      announce(headlines[scene])
      for (const el of [...Object.values(cast), ...shots, bout, decoy]) el.hidden = true
      delete laser.dataset.laser
      delete bout.dataset.friends
      for (const sheet of affected.keys()) release(sheet)
      flown.clear()
      berries.length = 0
      aimed = carried = undefined
      struck = false
      for (const sheet of shifts.keys()) resetShift(sheet)
    }

    const box = field.getBoundingClientRect()
    const { width: w, height: h } = box
    const size = Math.min(194, Math.min(w, h) * 0.32, Math.max(w, h) * 0.23)
    const targets: Target[] = Array.from(
      field.querySelectorAll<HTMLButtonElement>('[data-sheet]'),
      (sheet) => {
        const r = sheet.getBoundingClientRect()
        const shifted = shifts.get(sheet)
        return {
          sheet,
          x: r.left + r.width / 2 - box.left - (shifted?.x ?? 0),
          y: r.top + r.height / 2 - box.top - (shifted?.y ?? 0),
          radius: r.width * 0.42,
        }
      },
    )
    for (const [sheet, hit] of affected) {
      if (ms >= hit.until || !sheet.isConnected) release(sheet)
    }

    const edge = still ? 1 : Math.min(1, t / 240, (duration - t) / 240)
    const pass = still ? 0.22 : p * 1.36 - 0.18
    let rate = 1

    if (scene === 'patrol') {
      const step = still ? 0 : Math.sin(12 * Math.PI * p)
      const x = w * pass
      const y = h * 0.32 - size * 0.07 * Math.abs(step)
      show(cast.major, x, y, size * 1.12, step * 6)
      show(cast.prosecutor, w - x, h - y, size * 1.08, -step * 6)
      if (!struck && t >= 620 && t < 1600) {
        const nearest = targets.sort((a, b) => distance(a, { x, y }) - distance(b, { x, y }))[0]
        if (nearest) affect(nearest.sheet, 'seized', ms + 1600 - t)
        struck = true
      }
      if (t >= 1600 && cast.prosecutor.dataset.verdict !== 'yes') {
        cast.prosecutor.dataset.verdict = 'yes'
        announce('Прокурор вернул тройку. Лови!')
      } else if (t < 1600) delete cast.prosecutor.dataset.verdict
      // The prosecutor blows the other two sheets off course.
      rate = t > 700 && t < 1600 ? 1.95 : 1
    }

    if (scene === 'rowan') {
      const origin = { x: size * 0.53, y: h * 0.48 }
      show(cast.rowan, origin.x, origin.y, size * edge, still ? 0 : 6 * Math.sin(t / 77))
      for (const [index, fire] of [cast.fire, cast.fire2].entries()) {
        const age = t - 180 - index * 440
        if (age < 0) continue
        const x = w * (index ? 0.57 : 0.76)
        const y = h * (index ? 0.8 : 0.24)
        const flicker = still ? 1 : Math.min(edge, age / 180) * (1 + 0.08 * Math.sin(age / 55))
        show(fire, x, y, size * 0.84 * flicker)
        for (const target of targets) {
          if (
            !flown.has(target.sheet) &&
            !affected.has(target.sheet) &&
            distance({ x, y }, target) < size * 0.32 + target.radius
          ) {
            flown.add(target.sheet)
            affect(target.sheet, 'heat', ms + 520)
          }
        }
      }
      // Each berry is aimed once. A caught sheet never passes its hit to the replacement.
      for (let i = 0; i < 3; i++) {
        const flight = (t - 310 - i * 580) / 760
        if (flight < 0 || !targets.length) continue
        const goal = (berries[i] ??= targets[(targets.length - 1 + i) % targets.length])
        const target = targets.find((item) => item.sheet === goal.sheet)
        if (flight >= 1) {
          if (!shots[i].hidden && target && !affected.has(target.sheet)) {
            affect(target.sheet, 'jam', ms + 480)
          }
          shots[i].hidden = true
        } else {
          const end = target ?? goal
          const f = still ? 0.6 : flight
          show(
            shots[i],
            mix(size * 0.9, end.x, f),
            mix(origin.y + size * 0.14, end.y, f) - size * 0.44 * Math.sin(f * Math.PI),
            size * 0.17,
          )
        }
      }
    }

    if (scene === 'dog') {
      // One horizontal and three vertical tiles form a seamless loop.
      const drizzle = still ? 0 : ((t % 1260) / 1260) * 160
      rain.style.transform = `translate3d(${-drizzle}px, ${drizzle * 3}px, 0)`
      // Stop the original flight while the dog carries this very same clickable button.
      const chase = 0.38
      const drop = 0.8
      if (p < chase || !carried) carried = targets[Math.floor(targets.length / 2)]
      const prey = targets.find((item) => item.sheet === carried?.sheet)
      const reach = size * 0.72
      const endX = w - reach - (carried?.radius ?? size * 0.3) * 1.36
      const startX = Math.min(endX, (carried?.x ?? w / 2) - reach)
      const startY = Math.max(size * 0.45, (carried?.y ?? h / 2) - size * 0.41)
      const progress = clamp((p - chase) / (drop - chase))
      const x = still
        ? size * 0.58
        : p < chase
          ? mix(-size, startX, p / chase)
          : p < drop
            ? mix(startX, endX, progress)
            : mix(endX, w + size, (p - drop) / (1 - drop))
      const jump = Math.sin(p * Math.PI * 12) * size * 0.07 - Math.sin(progress * Math.PI) * size * 0.65
      const y = still ? h * 0.84 : Math.max(size * 0.38, Math.min(h - size * 0.97, startY + jump))
      show(cast.dog, x, y, size * 1.32, still ? 0 : 9 * Math.cos(p * 12 * Math.PI))
      if (prey && p >= chase && p < drop && !still) {
        if (!affected.has(prey.sheet)) affect(prey.sheet, 'fetch', ms + duration * drop - t)
        shift(prey.sheet, x + reach - prey.x, y + size * 0.41 - prey.y)
      }
      rate = still ? 1 : 1.7 + 0.7 * Math.cos(t / 158)
    }

    if (scene === 'sumo') {
      const laugh = still ? 0 : Math.sin(t / 56)
      const x = w * 0.52
      const y = size * (0.64 + laugh * 0.06)
      show(cast.sumo, x, y, size * 1.23 * edge, 6 * laugh)
      shots.forEach((tear, i) => {
        const f = still ? (i + 0.5) / shots.length : (t / 1000 + i * 0.17) % 1
        const side = i % 2 ? 1 : -1
        const reach = size * 0.25 + (w * (0.24 + 0.028 * i) - size * 0.25) * f
        show(tear, x + side * reach, y - size * 0.15 + h * f * f, size * 0.12 * edge, side * 23)
      })
      rate = 1.45 + 1.1 * laugh
    }

    if (scene === 'boxing') {
      const peace = t >= 1900
      const punch = still || peace ? 0 : Math.abs(Math.sin((t / 600) * Math.PI))
      const gap = peace ? 0.45 : 0.48 + 0.35 * punch
      const y = h * (peace ? 0.53 : 0.49)
      show(cast.buckwheat, w / 2 - size * gap, y, size * edge, 11 * punch)
      show(cast.rice, w / 2 + size * gap, y, size * edge, -11 * punch)
      if (peace && !bout.dataset.friends) {
        bout.dataset.friends = 'true'
        announce('Победила дружба! Тройки замедлились')
      }
      bout.hidden = !peace && punch > 0.62
      rate = peace ? 0.23 : 1 + 4 * (1 - punch)
    }

    // Knock sheets away from the ring, or bounce them with each fit of laughter.
    if (!still && (scene === 'sumo' || scene === 'boxing')) {
      for (const { sheet, x, y, radius } of targets) {
        const sign = Number(sheet.dataset.sheet) % 2 ? 1 : -1
        const kick =
          scene === 'sumo'
            ? Math.sin(t / 56) * 0.36 * sign
            : t < 1900
              ? (1 - Math.abs(Math.sin((t / 600) * Math.PI))) * 0.78
              : 0
        const dx = scene === 'sumo' ? kick : Math.sign(x - w / 2) * kick
        const dy = scene === 'sumo' ? Math.abs(kick) : Math.sign(y - h / 2) * kick
        const margin = radius * 1.58
        const keepIn = (center: number, delta: number, length: number) =>
          Math.max(margin - center, Math.min(delta * radius, length - margin - center))
        shift(sheet, keepIn(x, dx, w), keepIn(y, dy, h))
        // Rotate the paper, never the button's flight path.
        sheet.style.setProperty('--tilt', `${kick * 26 * sign}deg`)
      }
    } else if (still && shifts.size) {
      for (const sheet of shifts.keys()) resetShift(sheet)
    }

    if (scene === 'chase') {
      const star = still
        ? { x: size * 0.32, y: h * 0.3 }
        : { x: pass * w, y: h * (0.5 + 0.32 * Math.sin(p * 10 + turn * 2)) }
      show(cast.star, star.x, star.y, size, still ? 0 : 17 * Math.cos(p * 10))
      for (const target of targets) {
        if (
          !flown.has(target.sheet) &&
          !affected.has(target.sheet) &&
          distance(star, target) < size * 0.49 + target.radius
        ) {
          flown.add(target.sheet)
          affect(target.sheet, 'gust', ms + 490)
        }
      }
      const rex = still
        ? { x: w - size * 0.32, y: h * 0.59 }
        : { x: w * (1 - pass), y: h * (0.5 + 0.34 * Math.sin(7 * p + turn + 2)) }
      show(cast.rex, rex.x, rex.y, size * 1.12, still ? 0 : -13 * Math.cos(p * 7))
      const jaw = { x: rex.x - size * 0.22, y: rex.y + size * 0.08 }
      const prey = targets.find((target) => distance(jaw, target) < size * 0.26 + target.radius)
      if (prey && !struck) {
        struck = true
        affect(prey.sheet, 'bite', ms + 950)
      }
    }

    if (scene === 'laser') {
      const head = { x: w * (turn % 2 ? 0.24 : 0.76), y: h + size * (0.56 - edge * 1.04) }
      show(cast.toad, head.x, head.y, size * 1.13)
      if (t >= 310 && t < 1940) {
        // Taking the marked sheet during the warning dodges the shot.
        aimed ??= targets.sort((a, b) => distance(b, head) - distance(a, head))[0]?.sheet
        const target = targets.find((item) => item.sheet === aimed)
        if (target) lastPoint = target
        const fire = t >= 1210
        if (fire && !struck) {
          struck = true
          if (target) affect(target.sheet, 'zap', ms + 910)
        }
        const phase = fire ? 'fire' : 'aim'
        if (laser.dataset.laser !== phase) laser.dataset.laser = phase
        const eyeY = head.y - size * 0.255
        const end = `L${lastPoint.x} ${lastPoint.y}`
        rays.setAttribute(
          'd',
          `M${head.x - size * 0.276} ${eyeY} ${end} M${head.x + size * 0.36} ${eyeY} ${end}`,
        )
        crosshair.setAttribute('transform', `translate(${lastPoint.x} ${lastPoint.y})`)
      } else delete laser.dataset.laser
    }

    if (scene === 'laser' || scene === 'patrol' || scene === 'sumo') {
      const f = (t - 1080) / 1720
      if (f >= 0) {
        if (decoy.hidden) decoy.hidden = false
        const x = w * (still ? 0.2 : 1.2 - f * 1.4)
        const y = h * (still ? 0.68 : 0.55 + 0.22 * Math.sin(f * 7 + turn))
        decoy.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${still ? 0 : 17 * Math.cos(f * 7)}deg)`
      }
    }
    for (const { sheet } of targets) {
      const effect = affected.get(sheet)?.effect
      const speed = (slow ? 0.35 : 1) * (effect === 'gust' || effect === 'heat' ? 4.5 : rate)
      for (const animation of sheet.getAnimations?.() ?? []) {
        if (
          'animationName' in animation &&
          animation.animationName === 'fly' &&
          animation.playbackRate !== speed
        ) {
          animation.playbackRate = speed
        }
      }
    }
  }
}
