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
    ['Какая дата?', 'Третье сентября!'],
    ['А сейчас какая дата?', 'Снова третье сентября!'],
    ['Ну? Какое сегодня число?', 'Третье сентября!', 'Да что ж такое?!'],
  ][n - 1]
  return (frame) => {
    const { ctx: c, w, h, sprite, label, say, seconds: t, reduced } = frame
    lasers(frame)
    const u = Math.min(w, h * 1.35)
    const scale = reduced ? 1 : 0.05 + 0.95 * (1 - (1 - clamp(t / 0.68)) ** 3)
    const carY = h * 0.55
    const carSize = u * 0.58 * scale
    c.fillStyle = '#0d0a1b'
    c.beginPath()
    c.ellipse(w * 0.5, carY + carSize * 0.42, carSize * 0.55, carSize * 0.074, 0, 0, Math.PI * 2)
    c.fill()
    sprite('car', w * 0.5, carY, carSize, carSize)
    const open = clamp((t - 0.51) / 0.54)
    const height = u * 0.34
    const walk = reduced ? 0 : Math.sin(open * Math.PI * 3) * 0.12
    for (const dir of [-1, 1]) {
      const x = w * 0.5 + dir * (u * (0.12 + 0.19 * open))
      sprite(
        dir < 0 ? 'inventor' : 'driver',
        x,
        carY + height * (0.13 + open * 0.26),
        height * open,
        height * open,
        dir * walk,
      )
    }
    const part = t < 0.74 ? -1 : t < 2.03 ? 0 : n === 3 && t > 3.45 ? 2 : 1
    if (part >= 0 && part !== line) {
      line = part
      say(script[part], part === 1 ? 'driver' : 'inventor')
    }
    const size = Math.max(14, Math.min(32, w * 0.047, h * 0.064))
    label('ПОПЫТКА № ' + n, w * 0.5, h * 0.084, Math.min(size * 0.77, h * 0.065), '#ffcf17', 0.03)
    if (part >= 0) {
      const text = script[part]
      const centre = w * (part === 1 ? 0.63 : 0.37)
      const half = Math.min(w * 0.485, ((text.length * 0.53 + 1.6) * size) / 2)
      label(
        text,
        Math.max(half, Math.min(w - half, centre)),
        h * 0.226,
        Math.min(size, w / (text.length * 0.55 + 2)),
        part === 1 ? '#ffdf36' : '#fff6db',
        part === 1 ? 0.04 : -0.045,
      )
    }
    const end = n === 3 ? 4.97 : 3.58
    return { status: 'Петля времени', progress: t / end, done: t >= end }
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
