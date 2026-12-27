import type { Frame, Stage } from './arcade'

type Point = { x: number; y: number }
type Enemy = Point & { kind: 'buckwheat' | 'rice'; hp: number; flash: number }
type Round = { origin: Point; target: Enemy; gun: number; age: number; duration: number }
type Folder = { origin: Point; landing: number; start: number; duration: number; number: number }
type Flash = Point & { text: string; age: number; big: boolean }

const guns = [
  { name: 'Степлер', interval: 0.14, damage: 1 },
  { name: 'Дробовик', interval: 0.62, damage: 4 },
  { name: 'Ракета', interval: 0.96, damage: 6 },
]
const ink = '#211c17'
const paper = '#fff7db'
const red = '#ce2719'
const yellow = '#ffcf16'
const blue = '#28617a'
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// Cut paper skyline. Screen coordinates are only used for drawing and hit distances.
function city({ ctx: c, w, h }: Frame, u: number, ground: number) {
  c.save()
  const sunX = w * 0.23
  const sunY = h * 0.25
  c.fillStyle = '#da5031'
  c.beginPath()
  c.arc(sunX, sunY, u * 48, 0, Math.PI * 2)
  c.fill()
  c.save()
  c.clip()
  c.fillStyle = '#f5efdb66'
  for (let y = -3; y <= 17; y++) {
    c.fillRect(sunX - 50 * u, sunY + y * 3 * u, 100 * u, (0.3 + y * 0.08) * u)
  }
  c.restore()
  for (let i = 0; i < 2; i++) {
    const bw = 37 * u
    const tint = i ? '#695c4e' : '#9f937b'
    for (let j = 0; j < w / bw + 1; j++) {
      const x = j * bw - 12 * u * i
      const y = ground - u * (i ? 26 : 55) - ((j * 13 + i * 19) % 41) * u
      c.globalAlpha = i ? 0.32 : 0.24
      c.fillStyle = tint
      c.fillRect(x, y, bw + 1, ground - y)
      c.fillRect(x + u * 5, y - 5 * u, bw * 0.38, 6 * u)
      if (j % 3 === 1) {
        c.fillRect(x + 8 * u, y - 22 * u, u, 22 * u)
        c.fillRect(x + 2 * u, y - 17 * u, 13 * u, u)
      }
      c.fillStyle = paper
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          if ((row + col + j) % 3) c.fillRect(x + (4 + 8 * col) * u, y + (4 + row * 8) * u, 5 * u, 4 * u)
        }
      }
    }
  }
  c.globalAlpha = 1
  c.fillStyle = ink
  c.fillRect(0, ground, w, h - ground)
  c.fillStyle = paper
  c.fillRect(0, ground + 2 * u, w, u)
  c.fillStyle = '#b49865'
  for (let j = 0; j < w; j += 42 * u) c.fillRect(j, (ground + h) / 2, 24 * u, 2.2 * u)
  c.restore()
}

function ledge(c: CanvasRenderingContext2D, x: number, y: number, width: number, u: number) {
  c.save()
  c.translate(x - width / 2, y)
  c.fillStyle = ink
  c.fillRect(0, 0, width, 9 * u)
  c.fillStyle = yellow
  c.fillRect(u, u, width - 2 * u, 6 * u)
  c.transform(1, 0, -0.62, 1, 0, 0)
  c.fillStyle = ink
  for (let i = 6 * u; i < width - 4 * u; i += 11 * u) c.fillRect(i, u, 5 * u, 6 * u)
  c.restore()
}

function file(c: CanvasRenderingContext2D, x: number, y: number, u: number, angle: number, number: number) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(Math.max(1.26, u), Math.max(1.26, u))
  c.lineWidth = 1.5
  c.fillStyle = '#d4933f'
  c.strokeStyle = ink
  c.beginPath()
  c.moveTo(-21, 9)
  c.lineTo(-21, -12)
  c.lineTo(-5, -12)
  c.lineTo(-2, -9)
  c.lineTo(21, -9)
  c.lineTo(21, 9)
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = paper
  c.fillRect(-19, -8, 38, 15)
  c.fillStyle = red
  c.font = '700 9px Oswald, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('ДЕЛО №' + number, 0, 0, 36)
  c.restore()
}

function street(frame: Frame, withLedges: boolean) {
  const { ctx: c, w, h, reduced, seconds } = frame
  const u = Math.min(w / 365, h / 255)
  const ground = h * 0.86
  const sx = w / 100
  const sy = h / 100
  const px = (p: Point) => p.x * sx
  const py = (p: Point) => ground - p.y * sy
  const distance = (a: Point, b: Point) => Math.hypot(px(a) - px(b), py(a) - py(b)) / u
  const motion = reduced ? 0 : seconds
  const ledges = withLedges
    ? [
        { x: 22 + Math.sin(motion * 1.6) * 6, y: 19, width: 21 },
        { x: 78 - Math.sin(motion * 1.6) * 6, y: 19, width: 21 },
        { x: 50 + Math.sin(motion * 1.2) * 8, y: 37, width: 19 },
      ]
    : []

  city(frame, u, ground)
  for (const p of ledges) ledge(c, px(p), py(p), p.width * sx, u)
  return { u, ground, sx, sy, px, py, distance, ledges, motion }
}

type Street = ReturnType<typeof street>

function createRunner() {
  // x spans 0..100, y is elevation above the street as a percentage of the canvas.
  const hero = { x: 50, y: 0, vy: 0, vx: 0, facing: 1 }
  let floor = 0
  let coyote = 0
  let jumpBuffer = 0

  function move({ dt, keys, pressed, seconds, reduced }: Frame, { ledges, u, sx }: Street) {
    const dir = Number(keys.has('right')) - Number(keys.has('left'))
    const platform = ledges[floor - 1]
    if (platform) {
      const speed =
        floor === 3 ? 9.6 * Math.cos(seconds * 1.2) : (floor === 1 ? 9.6 : -9.6) * Math.cos(seconds * 1.6)
      if (!reduced) hero.x += speed * dt
      if (Math.abs(hero.x - platform.x) > platform.width / 2 + 1) floor = -1
    }
    coyote = floor >= 0 ? 0.1 : coyote - dt
    jumpBuffer = pressed.has('jump') ? 0.14 : jumpBuffer - dt
    if (jumpBuffer > 0 && coyote > 0) {
      jumpBuffer = coyote = 0
      hero.vy = 99
      floor = -1
    }
    hero.vx = mix(hero.vx, dir * 41, Math.min(1, 15 * dt))
    const padding = Math.max(5, (31 * u) / sx)
    hero.x = clamp(hero.x + hero.vx * dt, padding, 100 - padding)
    if (dir) hero.facing = dir
    const prev = hero.y
    hero.vy -= 185 * dt
    hero.y += hero.vy * dt
    if (hero.vy < 0) {
      ledges.forEach((p, i) => {
        if (prev >= p.y && hero.y <= p.y && Math.abs(hero.x - p.x) <= p.width / 2 + 1) {
          hero.y = p.y
          hero.vy = 0
          floor = i + 1
        }
      })
    }
    if (hero.y <= 0) {
      floor = 0
      hero.y = hero.vy = 0
    }
  }

  function draw({ ctx: c, sprite }: Frame, { motion, px, py, ground, u }: Street, shield = false, seat = 0) {
    const step = Math.abs(hero.vx) > 3 && floor >= 0 && seat === 0 ? Math.sin(motion * 19) : 0
    const hx = px(hero)
    const hy = py(hero) - (31 + Math.abs(step) * 3) * u
    c.save()
    c.fillStyle = '#170e0870'
    c.beginPath()
    c.ellipse(hx, ground, 26 * u, 3 * u, 0, 0, 2 * Math.PI)
    c.fill()
    if (shield) {
      c.fillStyle = '#f1ba194d'
      c.strokeStyle = '#ad4217'
      c.lineWidth = 1.6 * u
      c.setLineDash([3 * u, 4 * u])
      c.beginPath()
      c.arc(hx, hy, 35 * u, 0, 2 * Math.PI)
      c.fill()
      c.stroke()
    }
    c.restore()
    const size = (1 - 0.76 * seat) * u * 65
    sprite('hero', hx, hy, size, size, step * 0.09 - hero.vy * 0.0013, hero.facing < 0)

    return { hx, hy, size }
  }

  return { hero, move, draw }
}

export function createPlatform(): Stage {
  const player = createRunner()
  const { hero } = player
  let invincible = 0
  let gun = 0
  let cooldown = 0
  let wave = 0
  const enemies: Enemy[] = []
  const shots: Round[] = []
  const flashes: Flash[] = []

  function flash(where: Point, text: string, big = false) {
    flashes.push({ x: where.x, y: where.y, text, age: 0, big })
  }

  function spawn() {
    wave++
    enemies.push(
      { kind: 'buckwheat', x: 0, y: 0, hp: 6, flash: 0 },
      { kind: 'rice', x: 100, y: 0, hp: 6, flash: 0 },
    )
  }

  spawn()
  return (frame) => {
    const { ctx: c, w, h, dt, keys, pressed, sprite, label, burst, penalty, reduced } = frame
    const field = street(frame, true)
    const { u, sx, sy, px, py, distance, motion } = field
    player.move(frame, field)
    const firing = keys.has('fire') || pressed.has('fire')
    invincible = Math.max(0, invincible - dt)
    cooldown = Math.max(0, cooldown - dt)
    if (pressed.has('switch')) gun = (gun + 1) % guns.length
    if (pressed.has('one')) gun = 0
    if (pressed.has('two')) gun = 1
    if (pressed.has('three')) gun = 2

    const chest = { x: hero.x, y: hero.y + (31 * u) / sy }
    function hurt() {
      if (invincible > 0) return
      invincible = 1.1
      penalty(1)
    }
    for (const enemy of enemies) {
      enemy.flash = Math.max(0, enemy.flash - dt)
      const side = enemy.kind === 'buckwheat' ? -1 : 1
      const edge = (24 * u) / sx
      const goal = clamp(hero.x + (side * 45 * u) / sx, edge, 100 - edge)
      const speed = (13 + wave * 3) * dt
      enemy.x += clamp(goal - enemy.x, -speed, speed)
      enemy.y = ((22 + 6 * Math.abs(Math.sin(9 * motion + side))) * u) / sy
      if (distance(enemy, chest) < 48) hurt()
    }
    const nearest = enemies.reduce<Enemy | undefined>(
      (best, e) => (!best || distance(chest, e) < distance(chest, best) ? e : best),
      undefined,
    )
    if (nearest && firing && cooldown === 0) {
      const delay = [0.32, 0.22, 0.55][gun]
      const length = Math.hypot((nearest.x - chest.x) / 100, (nearest.y - chest.y) / 100)
      const origin = {
        x: chest.x + (Math.sign(nearest.x - chest.x) * 23 * u) / sx,
        y: chest.y + (8 * u) / sy,
      }
      shots.push({ origin, target: nearest, gun, age: 0, duration: Math.max(0.08, length * delay) })
      cooldown = guns[gun].interval
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i]
      shot.age += dt
      if (shot.age < shot.duration) continue
      shots.splice(i, 1)
      for (const foe of enemies) {
        if (foe.hp <= 0) continue
        const splash = shot.gun === 2 && distance(foe, shot.target) < 88
        const spread =
          shot.gun === 1 &&
          Math.abs(foe.y - shot.target.y) * sy < 32 * u &&
          (foe.x - shot.origin.x) * (shot.target.x - shot.origin.x) >= 0
        if (foe !== shot.target && !splash && !spread) continue
        foe.hp -= foe === shot.target ? guns[shot.gun].damage : shot.gun === 2 ? 5 : 3
        foe.flash = 0.095
        if (foe.hp <= 0) flash(foe, 'БАЦ!', true)
        else if (shot.gun !== 0) flash(foe, shot.gun === 2 ? 'БУМ!' : 'ПЫХ!')
      }
    }
    for (let i = enemies.length - 1; i >= 0; i--) {
      if (enemies[i].hp <= 0) enemies.splice(i, 1)
    }

    if (!enemies.length) {
      shots.length = 0
      flashes.length = 0
      if (wave === 3) {
        player.draw(frame, field)
        return { status: 'Гарниры закончились', progress: 1, done: true }
      }
      spawn()
    }

    c.save()
    const quip = ['Рис, прикрой!', 'За гречку!', 'Гарниры, вперёд!'][wave - 1]
    label(quip, w * 0.68, h * 0.22, u * 17, paper, 0.08)

    for (const enemy of enemies) {
      const wobble = 0.17 * Math.sin(motion * 9)
      sprite(enemy.kind, px(enemy), py(enemy), 51 * u, 51 * u, enemy.kind === 'rice' ? -wobble : wobble)
      if (enemy.flash) burst('!', px(enemy), py(enemy) - u * 23, 11 * u, wobble)
    }
    const lock = nearest && nearest.hp > 0 && firing ? nearest : null
    if (lock) hero.facing = lock.x > hero.x ? 1 : -1

    const { hx, hy, size } = player.draw(frame, field, invincible > 0)
    c.save()
    const mx = hx + 0.36 * size * hero.facing
    const my = hy - size * 0.12
    c.translate(mx, my)
    c.rotate(lock ? Math.atan2(py(lock) - my, px(lock) - mx) : hero.facing < 0 ? Math.PI : 0)
    c.scale(u, u)
    c.fillStyle = ink
    const length = [13, 20, 23][gun]
    const radius = [3.5, 4.5, 6][gun]
    c.fillRect(-3, -radius, length, 2 * radius)
    c.fillStyle = [blue, yellow, red][gun]
    c.fillRect(-1, -radius + 1.5, length - 7, radius * 2 - 3)
    if (gun === 1) {
      c.fillStyle = ink
      c.fillRect(0, -0.7, length - 5, 1.4)
    }
    if (cooldown > guns[gun].interval - 0.065 && !reduced) {
      c.fillStyle = yellow
      c.beginPath()
      c.moveTo(length - 2, 0)
      c.lineTo(length + 8, -7)
      c.lineTo(length + 6, 0)
      c.lineTo(length + 11, 5)
      c.closePath()
      c.fill()
    }
    c.restore()
    for (const shot of shots) {
      const t = shot.age / shot.duration
      const angle = Math.atan2(py(shot.target) - py(shot.origin), px(shot.target) - px(shot.origin))
      const x = mix(px(shot.origin), px(shot.target), t)
      const y = mix(py(shot.origin), py(shot.target), t)
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      c.scale(u, u)
      c.fillStyle = ink
      if (shot.gun === 0) {
        c.fillRect(-6, -1.8, 11, 3.6)
        c.fillStyle = yellow
        c.fillRect(-5, -0.8, 9, 1.6)
      } else if (shot.gun === 1) {
        for (let pellet = -2; pellet <= 2; pellet++) {
          c.beginPath()
          c.arc(-Math.abs(pellet) * 2, pellet * (2 + t * 10), 2.1, 0, Math.PI * 2)
          c.fill()
        }
      } else {
        c.fillRect(-8, -4.5, 15, 9)
        c.fillStyle = red
        c.fillRect(-7, -3, 13, 6)
        c.fillStyle = yellow
        c.beginPath()
        c.moveTo(-8, -3)
        c.lineTo(-22, 0)
        c.lineTo(-8, 3)
        c.fill()
      }
      c.restore()
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i]
      f.age += dt
      if (f.age > (f.big ? 0.38 : 0.22)) flashes.splice(i, 1)
      else
        burst(
          f.text,
          clamp(px(f), 29 * u, w - 29 * u),
          py(f) - (reduced ? 0 : f.age * 47 * u),
          (f.big ? 30 : 20) * u,
          -0.13,
        )
    }
    c.restore()

    const hp = enemies.reduce((sum, e) => sum + Math.max(0, e.hp), 0)

    return {
      status: `Гарниры ${wave}/3. Зажми огонь`,
      progress: (12 * wave - hp) / 36,
      weapon: guns[gun].name,
    }
  }
}

const dodgeSeconds = 10
const totalFolders = 9

// Once a folder leaves the eye, its landing spot stays put, even if the player changes direction.
function landingMark(c: Frame['ctx'], x: number, ground: number, half: number, t: number) {
  c.save()
  c.translate(x, ground)
  c.fillStyle = '#cf271947'
  c.fillRect(-half, -half * 0.8, half * 2, half * 0.8)
  c.fillStyle = yellow
  c.fillRect(-half, 0, 2 * half, 5)
  c.fillStyle = red
  c.fillRect(-half, 0, 2 * half * t, 5)
  for (const sign of [-1, 1]) {
    c.beginPath()
    c.moveTo(sign * half, -half * 0.22)
    c.lineTo(sign * half * 1.28, -half * 0.7)
    c.lineTo(sign * half * 0.72, -half * 0.7)
    c.fill()
  }
  c.restore()
}

export function createDodge(): Stage {
  const player = createRunner()
  const { hero } = player
  const folders: Folder[] = []
  let issued = 0
  let dodged = 0
  let linesSpoken = 0
  let boarding: (Point & { start: number }) | undefined

  return (frame) => {
    const { ctx: c, w, h, seconds, sprite, label, reduced } = frame
    const field = street(frame, false)
    const { u, ground, sx, sy, motion, px, py } = field
    if (!boarding) player.move(frame, field)
    const remaining = Math.ceil(dodgeSeconds - seconds - 1e-8)
    if (remaining > 0) {
      const talk = 'Ха-ха! Могу посадить!'
      if (seconds >= linesSpoken * 3.4) {
        linesSpoken++
        frame.say(talk, 'prosecutor')
      }
      sprite('prosecutor', w * 0.19, h * 0.28, 76 * u, 76 * u, 0.09 * Math.sin(motion * 14))
      if (seconds % 3.4 < 2.3) label(talk, w * 0.27, h * 0.087, 13 * u, yellow, -0.05)

      const bx = (73 + 9 * Math.sin(motion * 1.8)) * sx
      const by = ground - (54 + 5 * Math.sin(motion * 2.4)) * sy
      const bh = 132 * u
      const bw = bh * 0.94
      sprite('boss', bx, by, bw, bh)
      const nextTime = 0.5 + issued
      const nextEye = issued % 2 === 0 ? -1 : 1
      for (const side of [-1, 1]) {
        const x = bx + side * 0.121 * bw
        const y = by + 0.036 * bh
        const direction = Math.atan2(py(hero) - 31 * u - y, px(hero) - x)
        const ready = issued < totalFolders && side === nextEye
        const warning = ready && nextTime - seconds < 0.25
        c.fillStyle = warning ? yellow : paper
        c.beginPath()
        c.arc(x, y, bw * 0.06, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = warning ? red : ink
        c.beginPath()
        c.arc(
          x + Math.cos(direction) * bw * 0.033,
          y + Math.sin(direction) * bw * 0.033,
          bw * 0.026,
          0,
          2 * Math.PI,
        )
        c.fill()
        if (ready && seconds >= nextTime) {
          folders.push({
            number: 3 + issued,
            origin: { x: x / sx, y: (ground - y) / sy },
            landing: hero.x,
            start: nextTime,
            duration: side < 0 ? 1.16 : 0.96,
          })
          issued++
        }
      }

      for (let i = folders.length - 1; i >= 0; i--) {
        const f = folders[i]
        const t = (seconds - f.start) / f.duration
        const scale = Math.max(1.26, u)
        const half = 18 * scale + 7 * u
        if (t >= 1) {
          // A low jump over the marked strip is enough. Resolve each landing just once.
          if (Math.abs(hero.x - f.landing) * sx < half && hero.y * sy < Math.min(20 * scale, h * 0.16)) {
            frame.penalty(1)
          } else dodged++
          folders.splice(i, 1)
          continue
        }
        const x = mix(px(f.origin), f.landing * sx, t)
        const y = mix(py(f.origin), ground - 10 * scale, t) - (f.number % 2 ? 44 : 16) * sy * t * (1 - t)
        landingMark(c, f.landing * sx, ground, half, t)
        file(c, x, y, u, reduced ? 0 : 0.36 * Math.sin(10 * t), f.number)
      }
      player.draw(frame, field)
      return {
        status: `Уклоняйся! ${remaining} с · Увернулся ${dodged}/${totalFolders}`,
        progress: (0.94 * seconds) / dodgeSeconds,
      }
    }

    if (!boarding && hero.x >= 76 && hero.y < 5 && seconds >= dodgeSeconds + 0.35) {
      boarding = { x: hero.x, y: hero.y, start: seconds }
    }
    const elapsed = boarding ? seconds - boarding.start : 0
    const seat = clamp(elapsed / 0.46)
    const drive = clamp((elapsed - 0.5) / 0.6)
    if (boarding) {
      hero.x = mix(boarding.x, 78, seat)
      hero.y = mix(boarding.y, (22 * u) / sy, seat) + 5 * Math.sin(Math.PI * seat)
    }
    const carX = w * 0.81
    const size = u * 137 * (1 + (reduced ? 0 : drive * drive))
    sprite('car', carX, ground - size * 0.45 + drive ** 2 * h * 1.5, size, size)
    const copSize = Math.min(w * 0.27, h * 0.34)
    sprite('robocop', w * 0.205, h * 0.38, copSize, copSize, -0.055)
    label(
      'Проезд открыт!',
      w * 0.205,
      h * 0.38 + copSize * 0.403,
      Math.min(w * 0.04, h * 0.063),
      yellow,
      -0.055,
    )
    if (!boarding) label('Сюда!', carX, ground - size * 1.02, 14 * u, yellow, -0.1)
    if (seat < 1) player.draw(frame, field, false, seat)
    return {
      status: `${boarding ? 'Поехали!' : 'Вправо к машине!'} Увернулся ${dodged}/${totalFolders}`,
      progress: 0.94 + 0.06 * drive,
      done: elapsed >= 1.1,
    }
  }
}
