// The scenery behind the rabbit game: a sun, clouds, mountains and green hills.
// Every layer is drawn once, in blocks of 2 by 2 pixels, and its ends meet, so it can glide forever.
const BLOCK = 2
const ACROSS = 180
const LOOP = ACROSS * BLOCK
const TALL = 90

const SKY = '#6ac4f3'
const SUN = { core: '#ffffff', edge: '#fffd8c', glow: '#94ecf0' }
const CLOUD = { light: '#dbe4f3', middle: '#cad4e3', dark: '#aab5c6' }
const ROCK = { sunny: '#7abcaa', light: '#66979d', shade: '#527386', deep: '#3b4a61' }
const GREEN = { deep: '#69957f', shade: '#78af83', light: '#8bcf7c', sunny: '#bbea89' }

type Layer = { picture: HTMLCanvasElement; pace: number }

// A wave that meets itself at the end of the loop, from -1 to 1.
const wave = (x: number, times: number, shift = 0) => Math.sin(((x / ACROSS) * times + shift) * Math.PI * 2)
const luck = (x: number, y = 0) => Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5) % 1
const around = (x: number) => ((x % ACROSS) + ACROSS) % ACROSS

function layer(pace: number, colorAt: (x: number, y: number) => string | undefined): Layer {
  const picture = document.createElement('canvas')
  picture.width = LOOP
  picture.height = TALL * BLOCK
  const pen = picture.getContext('2d')!
  for (let y = 0; y < TALL; y++) {
    for (let x = 0; x < ACROSS; x++) {
      const color = colorAt(x, y)
      if (!color) continue
      pen.fillStyle = color
      pen.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK)
    }
  }
  return { picture, pace }
}

// Each cloud is a flat base with round heaps on it: [center, half width, height].
type Cloud = { base: number; heaps: [number, number, number][] }

function clouds(pace: number, sky: Cloud[]) {
  const inside = ({ base, heaps }: Cloud, x: number, y: number) =>
    y <= base &&
    heaps.some(([center, wide, tall]) => {
      const away = around(x - center + ACROSS / 2) - ACROSS / 2
      return (away / wide) ** 2 + ((base + 0.5 - y) / tall) ** 2 < 1
    })
  return layer(pace, (x, y) => {
    const cloud = sky.find((one) => inside(one, x, y))
    if (!cloud) return
    if (y === cloud.base) return CLOUD.dark
    // The sun is on the left, so the right and the bottom are in shade.
    if (!inside(cloud, x + 2, y) || y > cloud.base - 3 + wave(x, 11)) return CLOUD.middle
    if (!inside(cloud, x + 5, y - 3) && inside(cloud, x - 4, y - 1)) return CLOUD.middle
    return CLOUD.light
  })
}

// Mountains made of peaks: [center, height]. Their left sides face the sun.
function mountains(pace: number, foot: number, peaks: [number, number][]) {
  const heights = Array.from({ length: ACROSS }, (_, x) => {
    const slopes = peaks.map(([center, tall]) => tall - Math.abs(around(x - center + ACROSS / 2) - ACROSS / 2) * 0.55)
    return Math.max(2, ...slopes) + Math.round(luck(Math.floor(x / 3)) * 1.6)
  })
  return layer(pace, (x, y) => {
    const top = Math.round(foot - heights[x])
    if (y < top) return
    const down = y - top
    // Ridges run down from each peak at an angle.
    const [center, tall] = peaks.reduce((best, peak) => {
      const reach = ([at, high]: [number, number]) => high - Math.abs(around(x - at + ACROSS / 2) - ACROSS / 2) * 0.55
      return reach(peak) > reach(best) ? peak : best
    })
    const side = around(x - center + ACROSS / 2) - ACROSS / 2
    const fold = Math.round(Math.sin(y * 0.9 + center) * 1.5)
    if (side < fold - 1) {
      if (down < 3 + tall / 4) return ROCK.sunny
      return side < -down * 0.7 + fold ? ROCK.light : ROCK.shade
    }
    if (side < 1 + down * 0.3 + fold && down > 1) return ROCK.deep
    return down < 2 ? ROCK.light : ROCK.shade
  })
}

// A hill with long patches of light on it. Blades of grass can stick out of its edge.
function hills(pace: number, edge: (x: number) => number, base: string, patch: string, sunny: string, blades: number) {
  return layer(pace, (x, y) => {
    const top = Math.round(edge(x) - (luck(x, pace) < 0.4 ? luck(x) * blades : 0))
    if (y < top) return
    const down = y - top
    const light = wave(x, 2, y * 0.045) + wave(x, 5, 0.3 - y * 0.06) * 0.6 + wave(x, 1, y * 0.11) * 0.4
    // The ends of a patch are uneven, like tufts.
    const rough = (luck(x, y) - 0.5) * 0.12
    if (down > 1 && light + rough > 1.15) return sunny
    if (down > 1 && light + rough > 0.55) return patch
    return base
  })
}

function makeLayers() {
  return [
    clouds(0.05, [
      { base: 27, heaps: [[62, 12, 7], [70, 9, 4], [54, 9, 4]] },
      { base: 23, heaps: [[118, 20, 11], [134, 22, 17], [150, 14, 9], [102, 14, 5]] },
      { base: 31, heaps: [[146, 13, 5], [158, 12, 7]] },
      { base: 36, heaps: [[8, 14, 8], [22, 12, 4], [176, 10, 5]] },
    ]),
    mountains(0.1, 62, [[14, 17], [38, 10], [60, 13], [88, 8], [112, 16], [136, 21], [160, 11]]),
    hills(0.18, (x) => 57 + wave(x, 2) * 2 + wave(x, 5, 0.4), GREEN.deep, GREEN.shade, GREEN.light, 0),
    hills(0.3, (x) => 65 + wave(x, 1, 0.2) * 3 + wave(x, 3) * 1.5, GREEN.shade, GREEN.light, GREEN.light, 2),
    hills(0.45, (x) => 75 + wave(x, 2, 0.6) * 2.5, GREEN.deep, GREEN.shade, GREEN.shade, 3),
  ]
}

export function makeScene() {
  const layers = makeLayers()

  // The land stays at the bottom. A taller picture shows more sky, which starts below `skyTop`.
  return function draw(pen: CanvasRenderingContext2D, width: number, height: number, skyTop: number, travelled: number) {
    const lower = height - TALL * BLOCK
    pen.fillStyle = SKY
    pen.fillRect(0, 0, width, height)

    // The sun is so far away that it stays in place.
    const sunX = Math.round(width * 0.1) + 2
    const rows = [2, 3, 4, 4, 4, 4, 3, 2] // Half the width of each row, in blocks.
    rows.forEach((half, row) => {
      const y = skyTop + 11 + row * BLOCK
      if (half < 4) {
        pen.fillStyle = SUN.glow
        pen.fillRect(sunX - (half + 1) * BLOCK, y, (half + 1) * BLOCK * 2, BLOCK)
      }
      pen.fillStyle = SUN.edge
      pen.fillRect(sunX - half * BLOCK, y, half * BLOCK * 2, BLOCK)
      if (row === 0 || row === rows.length - 1) return
      pen.fillStyle = SUN.core
      pen.fillRect(sunX - (half - 1) * BLOCK, y, (half - 1) * BLOCK * 2, BLOCK)
    })

    const glide = ({ picture, pace }: Layer, y: number, ahead = 0) => {
      for (let x = -Math.round((travelled * pace + ahead) % LOOP); x < width; x += LOOP) pen.drawImage(picture, x, y)
    }
    // A tall sky has room for a second row of clouds.
    if (lower - skyTop > 40) glide(layers[0], skyTop - 9, LOOP / 2)
    for (const one of layers) glide(one, lower)
  }
}
