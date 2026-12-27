import type { Stage, Frame } from './arcade'

const clamp = (n: number) => Math.max(0, Math.min(1, n))

function lasers({ ctx: c, w, h, reduced, seconds: t }: Frame) {
  const k = reduced ? 0.5 : t
  c.fillStyle = '#171226'
  c.fillRect(0, 0, w, h)
  const y = h * 0.49
  const pulse = 0.45 + Math.sin(k * 4) * 0.08
  const sun = c.createRadialGradient(w * 0.5, y, 0, w * 0.5, y, w * pulse)
  sun.addColorStop(0, '#e72d39')
  sun.addColorStop(0.47, '#8a134f')
  sun.addColorStop(1, '#271330')
  c.fillStyle = sun
  c.fillRect(0, 0, w, y)
  c.save()
  c.lineWidth = 1.8
  c.beginPath()
  for (let j = -12; j <= 12; j++) {
    c.moveTo(w * 0.5 + j * w * 0.012, y)
    c.lineTo(w * 0.5 + j * w * 0.12, h)
  }
  for (let j = 0; j < 10; j++) {
    const depth = (((j + k * 2) % 10) / 10) ** 2
    c.moveTo(0, y + depth * h * 0.51)
    c.lineTo(w, y + depth * h * 0.51)
  }
  c.strokeStyle = '#256974'
  c.stroke()
  c.shadowColor = '#79ffff'
  c.shadowBlur = 8
  c.strokeStyle = '#7cffff'
  for (const side of [-1, 1]) {
    c.beginPath()
    c.moveTo(w * 0.5, y)
    for (let j = 0; j <= 50; j++) {
      const wave = Math.exp(-((j - 24) ** 2) / 60)
      c.lineTo(w * 0.5 + j * w * 0.01 * side, y - h * wave * 0.18 * Math.sin(j * 0.85 + 4 * k))
    }
    c.stroke()
    for (let j = 0; j < 4; j++) {
      c.beginPath()
      c.moveTo(w * 0.5, y)
      c.lineTo(w * (0.5 + 0.51 * side), h * (0.12 * j + 0.08 * Math.sin(k * 2 + j)))
      c.strokeStyle = j % 2 ? '#fd4982' : '#97f8ff'
      c.stroke()
    }
  }
  c.restore()
}

export function createJump(n: number): Stage {
  let line = -1
  const script = [
    ['Какая дата?', 'Третье сентября! Я в шоке!'],
    ['А сейчас какая дата?', 'У Гоку опять третье сентября!'],
    ['Ну? Какое сегодня число?', 'Третье сентября!', 'А Чужой за проезд платил?!'],
  ][n - 1]
  return (frame) => {
    const { ctx: c, w, h, sprite, label, say, seconds: t, reduced } = frame
    lasers(frame)
    const u = Math.min(w, h * 1.52)
    const wide = clamp((w / h - 0.86) / 0.66)
    const k = reduced ? 0 : t
    const arrive = reduced ? 1 : 1 - (1 - clamp(t / 0.73)) ** 3
    const carSize = u * (0.56 - wide * 0.12) * arrive
    const carX = w / 2 - (n === 3 ? 0 : u * 0.047)
    const carY = h * (0.67 + wide * 0.022)
    const radius = Math.min(u * 0.35, h * 0.31) * (0.68 + arrive * 0.32)
    const portalY = carY - carSize * 0.09
    const guest = Math.min(u * 0.37, h * (n === 1 ? 0.29 : 0.35))
    const guestX = w / 2 + u * (n === 3 ? -0.044 : 0.17 + wide * 0.019)
    const guestY = h * 0.306 + guest * 0.49 + u * 0.008 * Math.sin(k * 5)

    if (n === 2) {
      // The car comes through concentric, counter-rotating energy rings.
      c.save()
      c.translate(carX, portalY)
      const energy = c.createRadialGradient(0, 0, 0, 0, 0, radius)
      energy.addColorStop(0, '#121350')
      energy.addColorStop(0.78, '#057bca')
      energy.addColorStop(0.87, '#baffff')
      energy.addColorStop(1, 'transparent')
      c.fillStyle = energy
      c.fillRect(-radius, -radius, radius * 2, radius * 2)
      c.shadowColor = '#22dfff'
      c.shadowBlur = 12
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4 + k * (i % 2 ? 3 : -3)
        c.beginPath()
        c.arc(0, 0, radius * (0.58 + i * 0.03), a, a + 1.7)
        c.strokeStyle = i % 2 ? '#ffda3c' : 'white'
        c.lineWidth = Math.max(1, radius * 0.024)
        c.stroke()
      }
      c.restore()
    }
    c.fillStyle = '#0d0a1b'
    c.beginPath()
    c.ellipse(carX, carY + carSize * 0.42, carSize * 0.55, carSize * 0.074, 0, 0, Math.PI * 2)
    c.fill()
    sprite('car', carX, carY, carSize, carSize)

    c.save()
    c.lineJoin = 'round'
    c.lineCap = 'round'
    if (n === 3) {
      const slip = reduced ? 0 : (1 - clamp(t / 0.63)) ** 2
      const y = guestY - h * slip
      const latch = carY - carSize * 0.05
      // The tail loops around the roof. Acid drips onto the windshield.
      c.beginPath()
      c.moveTo(guestX - guest * 0.24, y + guest * 0.14)
      c.bezierCurveTo(guestX - guest * 0.8, y, carX - carSize * 0.37, latch, carX, latch)
      c.quadraticCurveTo(carX + carSize * 0.23, latch, carX + carSize * 0.26, latch - carSize * 0.1)
      c.strokeStyle = '#141320'
      c.lineWidth = guest * 0.093
      c.stroke()
      c.strokeStyle = '#8998ad'
      c.lineWidth = guest * 0.028
      c.setLineDash([guest * 0.018, guest * 0.023])
      c.stroke()
      c.setLineDash([])
      sprite('alien', guestX, y, guest, guest)
      if (slip === 0) {
        for (let i = 0; i < 3; i++) {
          const drop = (k * 1.15 + i * 0.35) % 1
          c.beginPath()
          c.arc(
            guestX + guest * (0.36 - i * 0.034),
            y + guest * (0.13 + drop * 0.5),
            guest * (0.022 - drop * 0.013),
            0,
            2 * Math.PI,
          )
          c.fillStyle = '#c4ff22'
          c.fill()
        }
      }
    } else {
      sprite(n === 1 ? 'pikachu' : 'goku', guestX, guestY, guest, guest)
      const handX = guestX - guest * (n === 1 ? 0.367 : 0.25)
      const handY = guestY + guest * (n === 1 ? 0.206 : 0.26)
      c.shadowColor = n === 1 ? '#ffae00' : '#62eaff'
      c.shadowBlur = guest * 0.055
      for (const side of [-1, 1]) {
        const endX = carX + (n === 1 ? side * carSize * 0.308 : radius * (side * 0.36 - 0.16))
        const endY = n === 1 ? carY + carSize * 0.14 : portalY - radius * (side > 0 ? 0.85 : 0.7)
        c.beginPath()
        c.moveTo(handX, handY)
        for (let j = 1; j <= 12; j++) {
          const f = j / 12
          const wave = Math.sin(f * Math.PI) * Math.sin(j * 2.8 + k * 14 + side)
          const bend = guest * (n === 1 ? 0.084 : 0.019) * wave
          const arc = n === 2 ? radius * Math.sin(f * Math.PI) * 0.24 : 0
          c.lineTo(handX + f * (endX - handX) + bend, handY + f * (endY - handY) - bend - arc)
        }
        c.strokeStyle = n === 1 ? '#ffd017' : '#18c6ff'
        c.lineWidth = guest * (n === 1 ? 0.039 : 0.08)
        c.stroke()
        c.strokeStyle = '#fff'
        c.lineWidth *= 0.43
        c.stroke()
      }
      c.fillStyle = '#fff'
      c.beginPath()
      c.arc(handX, handY, guest * (0.052 + 0.014 * Math.sin(k * 12)), 0, Math.PI * 2)
      c.fill()
    }
    c.restore()

    const height = Math.min(u * 0.39, h * 0.415)
    const offset = u * (0.306 + wide * 0.07)
    const base = h * 0.97 - height / 2
    c.save()
    c.globalAlpha = reduced ? 1 : clamp((t - 0.33) / 0.27)
    // The passengers trade places for their argument, then stare up at their stowaway.
    const left = n === 2 ? 'debateMarty' : n === 3 ? 'shockDoc' : 'inventor'
    const right = n === 2 ? 'debateDoc' : n === 3 ? 'shockMarty' : 'driver'
    sprite(left, w / 2 - offset, base, height, height)
    sprite(right, w / 2 + offset, base, height, height)
    c.restore()
    const part = t < 0.6 ? -1 : t < 2.03 ? 0 : n === 3 && t > 3.45 ? 2 : 1
    if (part >= 0 && part !== line) {
      line = part
      say(script[part], part === 1 ? 'driver' : 'inventor')
    }
    const size = Math.min(34, w * 0.063, h * 0.069)
    label('ПОПЫТКА № ' + n, w / 2, h * 0.079, size * 0.8, '#ffcf17', 0.03)
    if (part >= 0) {
      const text = script[part]
      const centre = w * ((part === 1) !== (n === 2) ? 0.63 : 0.37)
      c.font = '700 ' + size + 'px Oswald, sans-serif'
      const width = c.measureText(text).width + size * 1.4
      const half = Math.min(w * 0.485, width / 2)
      label(
        text,
        Math.max(half, Math.min(w - half, centre)),
        h * 0.215,
        size * clamp((w * 0.97) / width),
        part === 1 ? '#ffdf36' : '#fff6db',
        part === 1 ? 0.04 : -0.045,
      )
    }
    const end = n === 3 ? 5.2 : 3.94
    return { status: 'Петля времени', progress: clamp(t / end), done: t >= end }
  }
}

export function createPursuit(): Stage {
  let said = 0
  return ({ w, h, seconds: t, sprite, label, say, reduced, ctx }) => {
    const u = Math.min(w * 0.33, h * 0.34)
    const q = reduced ? 0.45 : (t % 5) / 5
    const travel = 0.5 - 0.5 * Math.cos(q * Math.PI * 2)
    const y = h * 0.5 + (reduced ? 0 : Math.sin(t * 5) * h * 0.035)
    const left = u * 0.5 + (w - u * 2.25) * travel
    const right = left + u * 1.25
    const s = Math.max(12, Math.min(w * 0.037, h * 0.06, 25))
    if (!said) {
      say('Сейчас костры рябин зажгу!', 'singer')
      said++
    }
    if (said === 1 && t > 1.82) {
      say('Не надо, не надо!', 'berry')
      said++
    }
    for (let i = 0; i < 3; i++) {
      const decay = 1 - i * 0.28
      const size = u * 0.48 * decay
      sprite('fire', left - u * (0.57 + 0.38 * i), y + u * 0.21, size, size)
    }
    sprite('torch', left, y, u, u, reduced ? 0 : Math.sin(t * 13) * 0.09)
    const step = reduced ? 0 : Math.cos(t * 20) * u * 0.07
    ctx.strokeStyle = '#191712'
    ctx.lineWidth = Math.max(2, u * 0.036)
    for (const dir of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(right + u * 0.06 * dir, y + u * 0.13)
      ctx.lineTo(right + u * 0.13 * dir, y + u * 0.25 + step * dir)
      ctx.lineTo(right + u * 0.2 * dir, y + u * 0.23 + step * dir)
      ctx.stroke()
    }
    sprite('rowan', right, y - u * 0.07, u * 0.65, u * 0.65, step / u)
    if (t % 5 < 1.82)
      label(
        'Сейчас костры рябин зажгу!',
        Math.max(s * 6.7, Math.min(w - s * 6.7, left)),
        y - u * 0.57,
        s,
        '#fff7e4',
        -0.05,
      )
    else label('Не надо, не надо!', Math.min(w - s * 4.6, right), y - u * 0.55, s, '#ffcf17', 0.03)
    return { progress: 0, status: 'Лови ещё две тройки!' }
  }
}
