export type Voice = 'metal' | 'singer' | 'berry' | 'driver' | 'inventor' | 'prosecutor' | 'moon'
export type Say = (line: string, voice: Voice) => void
export type Key = 'left' | 'right' | 'switch' | 'fire' | 'jump' | 'gas' | 'brake' | 'one' | 'two' | 'three'
export type StageState = { progress: number; status: string; weapon?: string; done?: boolean }
export type Frame = {
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  dt: number
  seconds: number
  reduced: boolean
  keys: ReadonlySet<Key>
  pressed: ReadonlySet<Key>
  penalty: (seconds: number) => void
  say: Say
  sprite: (
    id: Sprite,
    x: number,
    y: number,
    width: number,
    height: number,
    angle?: number,
    flip?: boolean,
  ) => void
  label: (text: string, x: number, y: number, size: number, fill?: string, angle?: number) => void
  burst: (text: string, x: number, y: number, radius: number, angle?: number) => void
}
export type Stage = (frame: Frame) => StageState

// Coordinates in the original printed sheets, independent of the encoded WebP resolution.
// prettier-ignore
const tiles = {
  hero: ['quest', 17, 12, 398, 440], torch: ['quest', 479, 0, 382, 452],
  boss: ['quest', 1331, 0, 440, 449],
  car: ['delorean', 0, 0, 304, 278], rear: ['quest', 444, 542, 442, 329],
  inventor: ['doc', 9, 59, 386, 436], driver: ['marty', 0, 15, 210, 269],
  debateDoc: ['debate', 220, 40, 210, 230], debateMarty: ['debate', 16, 15, 250, 255],
  shockDoc: ['shock', 0, 22, 286, 288], shockMarty: ['shock', 306, 32, 158, 278],
  pikachu: ['pikachu', 1, 0, 202, 193], goku: ['goku', 0, 0, 254, 343],
  alien: ['alien', 1, 1, 315, 314], robocop: ['robocop', 0, 0, 190, 191],
  prosecutor: ['september', 462, 0, 370, 447],
  fire: ['september', 10, 439, 403, 448], rowan: ['september', 427, 440, 437, 445],
  buckwheat: ['september', 865, 474, 459, 397], rice: ['september', 1325, 475, 449, 395],
  old: ['traffic', 55, 0, 325, 445], hat: ['traffic', 520, 0, 263, 454],
  wreck: ['traffic', 886, 80, 427, 353], goat: ['traffic', 1323, 61, 451, 362],
  drunk: ['traffic', 23, 450, 419, 437], hole: ['traffic', 444, 585, 443, 251],
  tree: ['traffic', 1003, 443, 192, 444], house: ['traffic', 1329, 468, 429, 397],
} as const
export type Sprite = keyof typeof tiles
const pictures = new Map<string, HTMLImageElement>()

export function picture(name: string) {
  let image = pictures.get(name)
  if (!image) {
    image = new Image()
    image.src = '/' + name + '.webp'
    pictures.set(name, image)
  }
  return image
}

// Jagged, hand-cut contours in percent. Keep a thin paper rim on the newsprint.
// prettier-ignore
const contours: Partial<Record<Sprite,number[]>> = {
  old:[19,26,24,22,22,6,48,0,74,5,76,20,89,28,99,34,91,46,82,44,83,74,77,88,63,92,56,100,42,100,32,92,13,87,18,47,0,39,1,30],
  hat:[9,26,7,18,26,13,27,4,59,0,87,4,94,24,82,26,99,44,94,55,82,55,76,92,62,95,56,100,44,100,38,96,19,95,21,67,12,54,1,50,6,35,17,28],
  wreck:[1,41,10,35,15,8,36,0,75,2,86,8,89,33,97,42,99,79,94,82,90,99,74,98,70,87,25,88,21,99,7,97,5,83,0,71],
  goat:[1,47,11,24,26,20,30,28,23,36,40,45,54,39,57,10,74,0,88,2,98,23,100,71,93,97,71,98,56,76,49,92,38,95,30,83,26,94,19,95,14,79,10,88,5,86,12,64,1,63],
  drunk:[1,42,16,5,24,8,31,2,60,0,65,13,96,15,100,28,91,34,81,36,73,48,81,71,95,66,99,77,76,96,54,72,32,98,21,99,17,88,21,77,14,59,24,45,9,44],
  hole:[0,39,7,19,38,5,63,2,84,12,99,41,96,70,72,88,43,94,16,87,0,77],
  tree:[8,39,24,17,49,0,70,8,99,37,88,72,64,85,76,99,22,99,32,83,5,68],
  house:[0,25,15,12,24,13,25,0,84,1,85,10,99,15,97,98,73,97,57,100,1,97],
}

// Source-space paths follow the silhouettes in the supplied photographs and poster crops.
// Keep these separate from the percentage-based road cutouts.
// prettier-ignore
const clippings: Partial<Record<Sprite, number[]>> = {
  inventor:[13,360,22,314,48,254,94,196,136,185,121,93,133,91,157,184,180,176,163,120,176,84,205,65,263,72,299,116,280,166,251,193,262,202,311,227,386,313,391,365,370,438,360,459,330,471,296,459,279,487,184,482,126,494,53,469,70,370,27,380],
  driver:[7,223,8,186,23,148,46,135,35,111,44,93,67,75,75,47,89,50,98,28,137,22,166,47,151,114,179,137,193,183,208,274,166,280,111,275,25,281,33,244],
  debateDoc:[224,171,236,132,266,117,279,93,283,69,313,44,353,51,378,87,362,141,390,164,427,267,258,269,240,242,239,203],
  debateMarty:[19,267,36,177,77,144,111,130,118,81,137,36,176,20,202,27,213,48,244,53,237,73,216,79,221,101,210,107,209,129,183,134,206,148,227,197,263,267,115,264],
  shockDoc:[0,205,40,171,88,163,80,103,94,68,149,28,183,32,238,75,222,143,193,157,245,176,273,221,284,276,267,308,0,310],
  shockMarty:[317,308,314,279,324,242,312,225,344,192,325,150,310,130,315,64,336,44,375,38,421,77,424,122,411,143,431,164,463,176,464,283,444,308],
  pikachu:[3,129,20,124,26,94,38,74,57,46,52,86,72,79,95,64,137,47,107,99,142,110,151,93,132,46,199,12,192,51,178,59,188,88,163,101,161,121,166,182,151,183,133,167,107,183,95,179,69,187,67,170,37,159,12,179,4,172,20,144],
  goku:[7,160,25,130,58,151,44,96,74,118,61,81,94,102,105,63,119,90,156,47,153,80,193,50,179,93,209,71,184,121,219,109,177,169,219,174,249,254,222,276,192,261,187,274,215,308,193,339,40,339,79,302,120,279,109,262,72,287,38,285,25,258,31,243,48,233,74,247,80,213,57,184,31,206],
  alien:[3,113,19,95,59,128,19,70,28,55,81,105,98,83,89,39,119,11,163,6,226,20,280,59,314,126,303,164,284,208,255,207,229,167,225,213,210,256,136,279,122,304,111,246,91,228,63,217,41,235,30,210,59,169,15,144],
  robocop:[3,142,19,107,48,92,73,91,67,26,77,8,104,3,125,12,134,31,128,73,125,87,164,85,185,107,172,117,138,141,111,165,107,177,46,189,26,163,5,158],
}

export function brushes(ctx: CanvasRenderingContext2D) {
  const sprite: Frame['sprite'] = (id, x, y, w, h, angle = 0, flip = false) => {
    const [name, sx, sy, sw, sh] = tiles[id]
    const img = picture(name)
    if (!img.complete || !img.naturalWidth || w <= 0 || h <= 0) return
    const paperCut = clippings[id]
    const ratio = paperCut || name === 'delorean' ? 1 : img.naturalWidth / 1774
    const scale = Math.min(w / sw, h / sh)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    if (flip) ctx.scale(-1, 1)
    const cut = contours[id]
    if (paperCut) {
      ctx.beginPath()
      for (let i = 0; i < paperCut.length; i += 2)
        ctx.lineTo((paperCut[i] - sx - sw / 2) * scale, (paperCut[i + 1] - sy - sh / 2) * scale)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#181515'
      ctx.lineWidth = Math.max(5, scale * 19)
      ctx.stroke()
      ctx.strokeStyle = '#fff1ce'
      ctx.lineWidth = Math.max(3, scale * 14)
      ctx.stroke()
      ctx.clip()
    } else if (cut) {
      ctx.beginPath()
      for (let i = 0; i < cut.length; i += 2)
        ctx.lineTo((cut[i] / 100 - 0.5) * sw * scale, (cut[i + 1] / 100 - 0.5) * sh * scale)
      ctx.closePath()
      ctx.clip()
    }
    ctx.drawImage(
      img,
      sx * ratio,
      sy * ratio,
      sw * ratio,
      sh * ratio,
      (-sw * scale) / 2,
      (-sh * scale) / 2,
      sw * scale,
      sh * scale,
    )
    ctx.restore()
  }

  const label: Frame['label'] = (text, x, y, size, fill = '#ffcf17', angle = -0.035) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.font = '700 ' + size + 'px Oswald, sans-serif'
    const half = ctx.measureText(text).width / 2 + size * 0.59
    const height = size * 0.82
    ctx.beginPath()
    ctx.moveTo(-half, -height + 0.7)
    ctx.lineTo(half - 1, -height)
    for (const sign of [1, -1]) {
      for (let i = 1; i < 7; i++)
        ctx.lineTo(sign * (half - (i % 2) * size * 0.105), sign * height * (i / 3.5 - 1))
      ctx.lineTo(sign * half, sign * height)
      ctx.lineTo(-sign * half, sign * (height - 0.8))
    }
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.shadowColor = '#1b1513'
    ctx.shadowOffsetY = 2
    ctx.fill()
    ctx.shadowOffsetY = 0
    ctx.lineWidth = 1.4
    ctx.strokeStyle = '#191817'
    ctx.stroke()
    ctx.fillStyle = '#191817'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 0, -size * 0.025)
    ctx.restore()
  }

  const burst: Frame['burst'] = (text, x, y, r, angle = -0.1) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    for (const scale of [1, 0.8]) {
      ctx.beginPath()
      for (let j = 0; j < 30; j++) {
        const radius = r * scale * (j % 2 ? 0.58 : 1.1 + Math.sin(j * 7.6) * 0.23)
        const a = (j * Math.PI) / 15
        ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius * 0.86)
      }
      ctx.closePath()
      ctx.fillStyle = scale === 1 ? '#e72c0e' : '#ffdc30'
      ctx.lineWidth = Math.max(1, r * 0.04)
      ctx.strokeStyle = '#161411'
      ctx.fill()
      ctx.stroke()
    }
    ctx.font = '700 ' + r * 0.57 + 'px Oswald, sans-serif'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#14110d'
    ctx.fillText(text, 0, 0, r * 1.48)
    ctx.restore()
  }
  return { sprite, label, burst }
}
