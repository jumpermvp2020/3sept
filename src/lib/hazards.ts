type Target = {
  sheet: HTMLButtonElement
  x: number
  y: number
  radius: number
}
type Effect = 'gust' | 'bite' | 'zap'
type Position = { x: number; y: number }

const clamp = (n: number) => Math.max(0, Math.min(n, 1))
const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y)

// Use the round's active clock for everything, including wind, bites and the laser warning.
// A paused round stops calling this function. No independent timers survive a restart.
export function createHazards(field: HTMLElement) {
  const decoy = field.querySelector<HTMLElement>('[data-decoy]')!
  const star = field.querySelector<HTMLElement>('[data-enemy=star]')!
  const rex = field.querySelector<HTMLElement>('[data-enemy=rex]')!
  const toad = field.querySelector<HTMLElement>('[data-enemy=toad]')!
  const laser = field.querySelector<SVGSVGElement>('.laser-sight')!
  const rays = laser.querySelector('path')!
  const crosshair = laser.querySelector('g')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const affected = new Map<HTMLButtonElement, { effect: Effect; until: number }>()
  const flown = new Set<HTMLButtonElement>()
  let cycle = -1
  let rexAt = 0
  let toadAt = 0
  let bitten = false
  let fired = false
  let aimed: HTMLButtonElement | undefined
  let lastPoint: Position = { x: 0, y: 0 }

  function move(node: HTMLElement, point: Position, size: number, tilt = 0) {
    if (node.hidden) node.hidden = false
    node.style.width = size + 'px'
    node.style.transform = `translate3d(${point.x - size / 2}px,${point.y - size / 2}px,0) rotate(${tilt}deg)`
  }

  function affect(sheet: HTMLButtonElement, effect: Effect, until: number) {
    sheet.dataset.hit = effect
    sheet.setAttribute('aria-disabled', String(effect !== 'gust'))
    affected.set(sheet, { effect, until })
  }

  return function update(ms: number, caught: number, slow: boolean) {
    const turn = Math.floor(ms / 6500)
    const t = ms % 6500
    if (cycle !== turn) {
      cycle = turn
      rexAt = 1450
      toadAt = 3150
      bitten = fired = false
      aimed = undefined
      flown.clear()
    }
    // Bring trouble forward when the player is about to finish the first wave.
    if (!turn && caught >= 2) rexAt = Math.min(rexAt, Math.max(450, t))
    if (!turn && caught >= 5) toadAt = Math.min(toadAt, Math.max(1050, t))

    const box = field.getBoundingClientRect()
    const { width: w, height: h } = box
    const size = Math.min(184, Math.min(w, h) * 0.32, Math.max(w, h) * 0.21)
    const targets: Target[] = Array.from(
      field.querySelectorAll<HTMLButtonElement>('[data-sheet]'),
      (sheet) => {
        const r = sheet.getBoundingClientRect()
        return {
          sheet,
          x: r.left + r.width / 2 - box.left,
          y: r.top + r.height / 2 - box.top,
          radius: r.width * 0.42,
        }
      },
    )

    for (const [sheet, hit] of affected) {
      if (ms >= hit.until || !sheet.isConnected) {
        delete sheet.dataset.hit
        sheet.removeAttribute('aria-disabled')
        affected.delete(sheet)
      }
    }

    // The singer crosses the field and kicks each calendar into fast-forward once.
    const flight = t / 3500
    if (flight < 1) {
      const x = flight * (w + size * 1.4) - size * 0.7
      const y = h * (0.5 + 0.32 * Math.sin(flight * 10 + turn * 2))
      const point = reduced.matches ? { x: size * 0.32, y: h * 0.3 } : { x, y }
      move(star, point, size, reduced.matches ? 0 : 17 * Math.cos(flight * 10))
      for (const { sheet, radius, ...center } of targets) {
        if (
          !flown.has(sheet) &&
          !affected.has(sheet) &&
          distance(point, center) < size * 0.49 + radius
        ) {
          flown.add(sheet)
          affect(sheet, 'gust', ms + 490)
        }
      }
    } else star.hidden = true

    // A single bite per pass. A miss leaves every sheet available.
    const p = (t - rexAt) / 3200
    if (p >= 0 && p < 1) {
      const point = reduced.matches
        ? { x: w - size * 0.32, y: h * 0.59 }
        : {
            x: w + size * 0.64 - p * (w + size * 1.28),
            y: h * (0.5 + 0.34 * Math.sin(7 * p + turn + 2)),
          }
      move(rex, point, size * 1.12, reduced.matches ? 0 : -13 * Math.cos(p * 7))
      const jaw = { x: point.x - size * 0.22, y: point.y + size * 0.08 }
      const prey = targets.find(
        (target) => target.sheet !== aimed && distance(jaw, target) < size * 0.26 + target.radius,
      )
      if (prey && !bitten && !fired) {
        bitten = true
        affect(prey.sheet, 'bite', ms + 950)
      }
    } else rex.hidden = true

    const attack = t - toadAt
    if (attack >= 0 && attack < 2590) {
      const lift = reduced.matches ? 1 : Math.min(clamp(attack / 320), clamp((2590 - attack) / 380))
      const head = {
        x: w * (turn % 2 ? 0.24 : 0.76),
        y: h + size * (0.56 - lift * 1.04),
      }
      move(toad, head, size * 1.13)
      // Lock once. Never warn about an unavailable sheet, even if it is the last one.
      if (!aimed && !fired && attack >= 310) {
        aimed = targets
          .filter(({ sheet }) => affected.get(sheet)?.effect !== 'bite')
          .sort((a, b) => distance(b, head) - distance(a, head))[0]?.sheet
        if (!aimed) fired = true
      }
      if (aimed && attack < 1940) {
        // Catching the marked sheet during the warning dodges the shot.
        const target = targets.find((item) => item.sheet === aimed)
        if (target) lastPoint = target
        const fire = attack >= 1210
        if (fire && !fired) {
          fired = true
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
    } else {
      toad.hidden = true
      delete laser.dataset.laser
    }

    // Let the fake date slip in as the monster leaves.
    const pass = (attack - 1550) / 1800
    const hideDecoy = pass < 0 || pass >= 1
    if (decoy.hidden !== hideDecoy) decoy.hidden = hideDecoy
    if (!decoy.hidden) {
      const x = w * (reduced.matches ? 0.2 : 1.2 - pass * 1.4)
      const y = h * (reduced.matches ? 0.68 : 0.48 + 0.22 * Math.sin(pass * 7 + turn))
      decoy.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${reduced.matches ? 0 : 17 * Math.cos(pass * 7)}deg)`
    }

    for (const { sheet } of targets) {
      const rate = (slow ? 0.35 : 1) * (affected.get(sheet)?.effect === 'gust' ? 4.5 : 1)
      for (const animation of sheet.getAnimations?.() ?? []) {
        if (
          'animationName' in animation &&
          animation.animationName === 'fly' &&
          animation.playbackRate !== rate
        ) {
          animation.playbackRate = rate
        }
      }
    }
  }
}
