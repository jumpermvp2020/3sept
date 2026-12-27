import type { Frame, Stage } from './arcade'

const ink = '#201e19'
const paper = '#fff3cf'
const red = '#d6321a'
const finish = 11.25
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n))

// Distances are in seconds at unit speed. A pair always leaves a free lane.
const traffic = [
  [1.75, 0, 'old'],
  [3.1, 1, 'hat'],
  [4.6, -1, 'wreck'],
  [4.6, 0, 'hole'],
  [6.1, 1, 'goat'],
  [7.55, 0, 'drunk'],
  [9, -1, 'hole'],
  [9, 1, 'wreck'],
] as const

function polygon(ctx: Frame['ctx'], color: string, ...coords: number[]) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(coords[0], coords[1])
  for (let i = 2; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i + 1])
  ctx.fill()
}

function shadow(ctx: Frame['ctx'], x: number, y: number, width: number) {
  ctx.fillStyle = '#18150f85'
  ctx.beginPath()
  ctx.ellipse(x, y, width * 0.5, width * 0.065, 0, 0, Math.PI * 2)
  ctx.fill()
}

function skyline({ ctx, w, h, sprite }: Frame, horizon: number, shift: number) {
  const sun = w * 0.76 + shift * 0.3
  ctx.fillStyle = '#f6dca2'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#ee5a27'
  ctx.beginPath()
  ctx.arc(sun, horizon * 0.6, horizon * 0.47, 0, Math.PI * 2)
  ctx.fill()
  for (let i = 1; i < 7; i++) ctx.fillRect(sun, horizon * (0.32 + i * 0.075), w, 1 + i * 0.25)

  // Two strips of clipped apartment blocks move at different depths.
  const block = horizon * 0.67
  for (let i = -3; i < w / block + 3; i++) {
    const x = i * block + shift * 0.3
    const y = horizon * (0.69 + 0.14 * Math.sin(i * 7.63))
    ctx.fillStyle = '#ad9572'
    ctx.fillRect(x, y, block + 1, horizon - y)
    ctx.fillRect(x + block * 0.75, y - block * 0.1, block * 0.07, block * 0.1)
    ctx.fillStyle = '#78624d'
    for (let j = 0; j < 6; j++) ctx.fillRect(x + ((j + 0.25) * block) / 6, y + 3, block * 0.08, block * 0.08)
  }
  const size = horizon * 1.8
  for (let i = -2; i <= Math.ceil(w / size) + 1; i++) {
    const height = horizon * (0.7 + 0.15 * Math.cos(i * 4))
    sprite('house', size * i + shift, horizon - height * 0.43, size, height, 0, i % 2 === 0)
  }
}

// A continuous projection, shared by the lane markings, trees and moving targets.
function roadway(frame: Frame, distance: number, speed: number) {
  const { ctx, w, h, sprite, reduced } = frame
  const radius = Math.min(w * 0.54, h * 0.92)
  const horizon = Math.min(h * 0.28, Math.max(h * 0.2, w * 0.2))
  const bend = reduced ? 0 : radius * 0.46 * Math.sin(distance * 1.44) * clamp(finish - distance)
  const depth = (z: number) => 0.82 / (1 + z * 1.18)
  const x = (q: number, side: number) => w / 2 + bend * (1 - q) ** 2 + side * radius * q
  const y = (q: number) => horizon + (h - horizon) * q
  skyline(frame, horizon, bend * 0.65)
  ctx.fillStyle = '#d4a64f'
  ctx.fillRect(0, horizon, w, h - horizon)

  // Subdivide near the camera so the curved kerbs remain flush with the tarmac.
  function strip(color: string, a: number, b: number, left: number, right: number) {
    polygon(ctx, color, x(a, left), y(a), x(b, left), y(b), x(b, right), y(b), x(a, right), y(a))
  }
  for (let i = 0; i < 30; i++) {
    const a = i / 30,
      b = (i + 1) / 30 + 0.001
    strip(i % 2 ? '#474540' : '#484640', a, b, -1.07, 1.07)
    for (const side of [-1, 1]) {
      strip(paper, a, b, side * 0.99, side * 1.055)
      strip('#363532', a, b, side * 0.48, side * 0.55)
    }
  }
  const phase = reduced ? distance * 0.18 : distance
  for (let i = 27; i >= -1; i--) {
    const z = i * 0.32 - (phase % 0.32)
    const a = depth(z + 0.16),
      b = depth(z)
    if (a > 1) continue
    for (const side of [-1, 1]) {
      strip(red, a, b, side * 0.99, side * 1.055)
      strip('#fff4d8', a, b, side * 0.316, side * 0.35)
      strip('#80582355', a, b, side * 1.1, side * 2.2)
    }
  }

  for (let i = 9; i >= -1; i--) {
    const z = i * 0.77 - (phase % 0.77)
    for (const side of [-1, 1]) {
      const q = depth(z + side * 0.14)
      if (q <= 0 || q > 1.02) continue
      const cx = x(q, side * 1.45),
        size = radius * q * 0.84
      shadow(ctx, cx, y(q), size * 0.66)
      sprite('tree', cx, y(q) - size * 0.45, size, size, side * 0.05, side < 0)
      const post = x(q, side * 1.13)
      ctx.fillStyle = paper
      ctx.fillRect(post, y(q) - size * 0.2, size * 0.034, size * 0.2)
      ctx.fillStyle = ink
      ctx.fillRect(post, y(q) - size * 0.18, size * 0.034, size * 0.065)
    }
  }
  if (!reduced && speed > 1) {
    for (let i = 0; i < 10; i++) {
      const q = 0.34 + ((phase * 1.53 + i * 0.387) % 0.65)
      const side = (i % 2 ? 1 : -1) * (0.82 + (i % 5) * 0.08)
      strip('#fff7cd90', q, q + (speed - 1) * q, side, side + 0.006)
    }
  }
  return { depth, x, y, radius }
}

function wall({ ctx, w, h }: Frame, scale: number, center: number, bottom: number) {
  ctx.save()
  ctx.translate(center, bottom)
  ctx.scale(scale, scale)
  const height = h * 0.64
  const brick = height / 11
  const width = w * 1.24
  ctx.translate(0, -height)
  ctx.fillStyle = ink
  ctx.fillRect(-width / 2 - 3, -3, width + 6, height + 8)
  ctx.fillStyle = '#80513a'
  ctx.fillRect(-width / 2, 0, width, height)
  for (let row = 0; row < 11; row++) {
    for (let col = -1; col < width / (brick * 2.65); col++) {
      const left = (col + (row % 2) / 2) * brick * 2.65
      ctx.fillStyle = ['#c37b53', '#d78d61', '#db996e', '#ca7950'][(row * 7 + col + 1) % 4]
      const start = Math.max(0, left)
      const end = Math.min(width, left + brick * 2.65)
      if (end > start) ctx.fillRect(start - width / 2, row * brick, end - start - 1.5, brick - 1.5)
    }
  }
  ctx.fillStyle = '#ffe3aa'
  ctx.fillRect(-width / 2, 0, width, brick * 0.25)
  ctx.translate(0, height * 0.43)
  ctx.rotate(-0.075)
  const size = Math.min(w / 6, height * 0.35)
  ctx.font = 'italic 700 ' + size + 'px Oswald, Impact, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  const maxWidth = w * 0.88
  for (const [word, row, color] of [
    ['И снова', -0.49, ink],
    ['3 сентября', 0.55, red],
  ] as const) {
    ctx.strokeStyle = ink
    ctx.lineWidth = size * 0.21
    ctx.strokeText(word, 0, size * (row + 0.04), maxWidth)
    ctx.strokeStyle = paper
    ctx.lineWidth = size * 0.16
    ctx.strokeText(word, 0, size * row, maxWidth)
    ctx.fillStyle = color
    ctx.fillText(word, 0, size * row, maxWidth)
  }
  polygon(ctx, red, -size * 1.98, size * 1.27, size * 2.3, size, size * 1.6, size * 1.18)
  ctx.restore()
}

function finale(frame: Frame, t: number) {
  const { ctx, w, h, sprite, burst, reduced } = frame
  const size = Math.min(w, h)
  if (t > 0.36) {
    const car = size * 0.52
    const foot = h * 0.92
    const x = w / 2 - car * 0.37
    shadow(ctx, x, foot, car)
    sprite('car', x, foot - car * 0.29, car, car * 0.62, -0.04)
    const walk = reduced ? 1 : ease((t - 0.44) / 0.82)
    const brush = reduced ? 0 : Math.sin(t * 33) * Math.sin(clamp((t - 1.28) / 0.65) * Math.PI)
    const man = Math.min(size * 0.44, h * 0.35)
    const cx = x + car * (0.28 + walk * 0.68)
    const look = t >= 1.97
    const hop = reduced || walk >= 1 ? 0 : Math.abs(Math.sin(walk * 10)) * man * 0.07
    shadow(ctx, cx, foot, man * 0.54)
    sprite('hero', cx, foot - man * 0.48 - hop, man * 0.82, man, look ? 0.14 : brush * 0.15, look)
    if (!reduced && t > 1.23 && t < 2) {
      for (let i = 0; i < 10; i++) {
        const k = ((t - 1.23) * 1.55 + i * 0.19) % 1
        ctx.fillStyle = paper
        ctx.beginPath()
        ctx.arc(
          cx + (i % 2 ? -1 : 1) * man * (0.2 + k * 0.32),
          foot - man * (0.32 + (i % 3) * 0.13 + k * 0.2),
          man * (1 - k) * 0.08,
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
    }
  }
  if (t < 0.76) {
    const r = size * 0.39 * (reduced ? 1 : (0.48 + 0.62 * ease(t / 0.13)) * ease((0.76 - t) / 0.27))
    burst('БАХ!', w * 0.5, h * 0.51, r, -0.12)
  }
}

export function createRace(): Stage {
  let lane = 0,
    steering = 0,
    hold = 0,
    direction = 0
  let distance = 0,
    speed = 0.78,
    safeUntil = 0,
    crash = -1
  return (frame) => {
    const { ctx, w, h, dt, seconds, keys, pressed, sprite, penalty, reduced, label } = frame
    const braking = keys.has('brake')
    const gas = keys.has('gas')
    const previous = distance
    if (crash < 0) {
      const dir =
        Number(keys.has('right') || pressed.has('right')) - Number(keys.has('left') || pressed.has('left'))
      hold -= dt
      if (dir && (dir !== direction || hold <= 0 || pressed.has(dir > 0 ? 'right' : 'left'))) {
        lane = Math.max(-1, Math.min(1, lane + dir))
        hold = 0.38
      }
      direction = dir
      steering += Math.max(-5.3 * dt, Math.min(5.3 * dt, lane - steering))
      const target = braking ? 0.32 : gas ? 1.21 : 0.88
      speed += Math.max(-2.3 * dt, Math.min(0.97 * dt, target - speed))
      distance = Math.min(finish, distance + dt * speed)
      if (distance === finish) crash = seconds
    }
    const t = crash < 0 ? -1 : seconds - crash
    ctx.save()
    const road = roadway(frame, distance, speed)
    const { x, y, depth, radius } = road
    const approach = clamp(1 - (finish - distance) / 2.1)
    if (approach > 0) {
      const scale = approach ** 2
      wall(frame, scale, x(0.65 * scale, 0), y(0) + (h * 0.69 - y(0)) * scale)
    }
    for (let i = traffic.length - 1; i >= 0; i--) {
      const [at, side, kind] = traffic[i]
      const z = at - distance
      if (z > 3.7 || z < -0.28) continue
      const sway = kind === 'drunk' && !reduced ? Math.sin(seconds * 4.3) : 0
      const pos = side + sway * 0.33
      if (previous < at && distance >= at && seconds >= safeUntil && Math.abs(pos - steering) < 0.61) {
        safeUntil = seconds + 1.1
        penalty(1)
        speed = Math.min(speed, 0.44)
      }
      const q = depth(z)
      const cx = x(q, (pos * 2) / 3)
      const size = q * radius * (kind === 'wreck' || kind === 'goat' ? 0.55 : 0.45)
      const height = size * 0.91
      ctx.globalAlpha = clamp((3.7 - z) * 2) * clamp((z + 0.28) * 5)
      if (kind !== 'hole') shadow(ctx, cx, y(q), size * 0.87)
      sprite(kind, cx, y(q) - height * (kind === 'hole' ? 0.1 : 0.45), size, height, sway * 0.19)
      ctx.globalAlpha = 1
    }

    if (t <= 0.36) {
      const car = radius * 0.47
      const cx = x(0.82, steering * (2 / 3) * (1 - ease((approach - 0.48) * 2)))
      const bob = reduced || t >= 0 ? 0 : Math.sin(distance * 86) * car * 0.009
      const base = y(0.82) + bob
      shadow(ctx, cx, base, car)
      if (braking && t < 0) {
        for (const side of [-1, 1]) {
          const wheel = cx + side * car * 0.33
          polygon(
            ctx,
            ink,
            wheel,
            base,
            wheel + car * 0.085,
            base,
            wheel + side * car * 0.09 + car * 0.1,
            h,
            wheel + side * car * 0.09,
            h,
          )
        }
      }
      const hit = seconds < safeUntil
      if (hit) ctx.globalAlpha = reduced ? 0.72 : 0.7 + Math.sin(seconds * 21) * 0.2
      sprite('rear', cx, base - car * 0.31, car, car * 0.69, reduced ? 0 : (steering - lane) * 0.105)
      ctx.globalAlpha = 1
      if (hit && safeUntil - seconds > 0.46) frame.burst('БИП!', cx, base - car * 0.77, car * 0.34, 0.1)
    }
    if (t >= 0) finale(frame, t)
    else {
      const font = Math.max(12, Math.min(25, h * 0.046, w * 0.052))
      label(
        Math.round(speed * 105) + ' км/ч',
        font * 2.9,
        font * 1.4,
        font,
        gas && !braking ? '#ffcd13' : paper,
        -0.055,
      )
    }
    ctx.restore()
    return {
      progress: distance / finish,
      status: t >= 0 ? 'И снова 3 сентября!' : braking ? 'Тормозим!' : gas ? 'Газ в пол!' : 'Жми на газ!',
      done: t > 2.95,
    }
  }
}
