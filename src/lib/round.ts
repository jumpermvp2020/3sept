export const TOTAL = 10
export const SERIES_GAP = 1200
export const SLOW_MOTION = 2000

// Records and challenge links use the same hundredths shown on screen.
export function formatTime(ticks: number) {
  const pad = (value: number) => String(Math.floor(value)).padStart(2, '0')
  return `${pad(ticks / 6000)}:${pad((ticks / 100) % 60)},${pad(ticks % 100)}`
}

export function readTime(value: string | null) {
  return value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null
}

export function challengeTime(search: string) {
  const params = new URLSearchParams(search)
  const ticks = readTime(params.get('t'))
  if (ticks) return ticks
  const old = params.get('result')?.match(/^Время: (\d{2,5}):([0-5]\d)[.,](\d\d)$/)
  return old ? Number(old[1]) * 6000 + Number(old[2]) * 100 + Number(old[3]) || null : null
}

export function preference(key: string, value?: string) {
  try {
    if (value === undefined) return localStorage.getItem('3sept.' + key)
    localStorage.setItem('3sept.' + key, value)
  } catch {
    // Storage can be disabled. The round and in-memory best still work.
  }
  return null
}
