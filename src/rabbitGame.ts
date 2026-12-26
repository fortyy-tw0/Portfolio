// The minigame: hop through the gaps between carrots and pick up food.
// It draws on a small canvas that the page shows larger, so every pixel is a square.
import { body, carrotPaint, cloud, earsDown, earsUp, fur, hay, hayPaint, land, pellet, pelletPaint, sky } from './rabbitArt'
import type { Art, Paint } from './rabbitArt'
import { playCrunch, playHop, playHurt, playPellet } from './sound'

export type Stage = 'ready' | 'playing' | 'over'

const HEIGHT = 180
const WIDEST = 270
const FLOOR = 164 // Where the ground starts.
const CEILING = 9 // Where the land at the top ends.
const STEP = 1 / 120 // The game moves in equal steps, so it plays the same on every screen.

const PULL = 480 // Gravity, in pixels a second, each second.
const HOP = -148
const FASTEST_FALL = 210
const RADIUS = 6 // A little smaller than the rabbit, so close calls are forgiven.

const SPACING = 104 // From one pair of carrots to the next.
const CARROT = 11 // Half as wide as a carrot gets.
const FOOD = { pellet: { art: pellet, paint: pelletPaint, points: 1 }, hay: { art: hay, paint: hayPaint, points: 3 } }

type Carrots = { x: number; top: number; bottom: number }
type Food = { x: number; y: number; kind: keyof typeof FOOD }

const mix = (from: number, to: number, share: number) => from + (to - from) * share

// Half the width of a carrot, this many pixels from its tip. It is widest where it is planted.
function girth(fromTip: number, length: number) {
  if (fromTip < 0 || fromTip >= length) return 0
  return Math.max(1, Math.round(CARROT * Math.min(1, 0.1 + (fromTip / length) ** 0.62)))
}

export function startGame(canvas: HTMLCanvasElement, onStage: (stage: Stage) => void, onScore: (score: number) => void) {
  const pen = canvas.getContext('2d')!

  let width = WIDEST
  let stage: Stage = 'ready'
  let y = 0
  let speed = 0
  let travelled = 0
  let sinceHop = 1
  let endedAt = 0
  let score = 0
  let carrots: Carrots[] = []
  let foods: Food[] = []
  let left = 0 // Time that is not played yet.
  let last = performance.now()

  const rabbitX = () => Math.round(width * 0.27)

  function reset() {
    y = 112
    speed = 0
    travelled = 0
    score = 0
    carrots = []
    foods = []
    onScore(0)
  }

  // Fits the game to the space it gets, in steps of half a pixel so the squares stay even.
  function fit() {
    const box = canvas.parentElement!.getBoundingClientRect()
    const scale = [3, 2.5, 2, 1.5, 1].find((size) => HEIGHT * size <= box.height && 112 * size <= box.width) ?? 1
    width = Math.min(WIDEST, Math.floor(box.width / scale))
    canvas.width = width
    canvas.height = HEIGHT
    canvas.style.width = `${width * scale}px`
    canvas.style.height = `${HEIGHT * scale}px`
  }

  function addCarrots(x: number) {
    const before = carrots.at(-1)
    const gap = Math.max(48, 62 - travelled / 260)
    const from = before ? (before.top + before.bottom) / 2 : 88
    const low = Math.max(CEILING + 20 + gap / 2, from - 52)
    const high = Math.min(FLOOR - 20 - gap / 2, from + 52)
    const middle = mix(low, high, Math.random())
    carrots.push({ x, top: middle - gap / 2, bottom: middle + gap / 2 })

    // Food waits in the gap, and often on the way there.
    foods.push({ x, y: middle, kind: Math.random() < 0.3 ? 'hay' : 'pellet' })
    if (before && Math.random() < 0.7) {
      for (const share of [0.38, 0.5, 0.62]) {
        foods.push({ x: x - SPACING * (1 - share), y: mix(from, middle, share), kind: 'pellet' })
      }
    }
  }

  function crashed() {
    if (y + RADIUS >= FLOOR) return true
    for (const { x, top, bottom } of carrots) {
      if (Math.abs(x - rabbitX()) > CARROT + RADIUS) continue
      for (let dy = -RADIUS; dy <= RADIUS; dy++) {
        const reach = Math.sqrt(RADIUS ** 2 - dy ** 2)
        const at = y + dy
        const half = Math.max(girth(top - at, top - CEILING), girth(at - bottom, FLOOR - bottom))
        if (half && Math.abs(x - rabbitX()) < half + reach - 1) return true
      }
    }
    return false
  }

  function step() {
    sinceHop += STEP
    if (stage === 'ready') {
      travelled += 40 * STEP
      return
    }
    speed = Math.min(FASTEST_FALL, speed + PULL * STEP)
    y = Math.min(FLOOR - RADIUS, Math.max(CEILING + RADIUS + 2, y + speed * STEP))
    if (stage === 'over') return

    const moved = Math.min(96, 64 + travelled / 120) * STEP
    travelled += moved
    for (const thing of [...carrots, ...foods]) thing.x -= moved
    carrots = carrots.filter(({ x }) => x > -20)
    const next = (carrots.at(-1)?.x ?? width + 24 - SPACING) + SPACING
    if (next < width + 20 + SPACING / 2) addCarrots(next)

    foods = foods.filter((food) => {
      if (food.x < -12) return false
      if (Math.hypot(food.x - rabbitX(), food.y - y) > (food.kind === 'hay' ? 14 : 12)) return true
      score += FOOD[food.kind].points
      onScore(score)
      if (food.kind === 'hay') playCrunch()
      else playPellet()
      return false
    })

    if (crashed()) {
      stage = 'over'
      endedAt = performance.now()
      speed = -110
      playHurt()
      onStage(stage)
    }
  }

  function draw(art: Art, paint: Paint, atX: number, atY: number) {
    art.forEach((row, down) => {
      for (let across = 0; across < row.length; across++) {
        if (row[across] === '.') continue
        pen.fillStyle = paint[row[across]]
        pen.fillRect(Math.round(atX) + across, Math.round(atY) + down, 1, 1)
      }
    })
  }

  // A carrot, from its tip to the land it is planted in.
  function drawCarrot(atX: number, tip: number, end: number) {
    const x = Math.round(atX)
    const start = Math.round(tip)
    const way = Math.sign(end - tip)
    const length = Math.abs(end - start)
    for (let i = 0; i < length; i++) {
      const half = girth(i, length)
      const lit = Math.ceil(half * 0.35)
      const row = start + way * i
      pen.fillStyle = carrotPaint.edge
      pen.fillRect(x - half - 1, row, half * 2 + 2, 1)
      pen.fillStyle = carrotPaint.main
      pen.fillRect(x - half, row, half * 2, 1)
      pen.fillStyle = carrotPaint.shade
      pen.fillRect(x + lit, row, half - lit, 1)
      // Short creases, on one side and then the other.
      if (i > 8 && i < length - 3 && i % 7 === 0) {
        pen.fillStyle = carrotPaint.crease
        const long = Math.round(half * 0.8)
        pen.fillRect(i % 14 ? x - half : x + half - long, row, long, 1)
      }
    }
    // The soil it pushed up.
    pen.fillStyle = land.soil
    pen.fillRect(x - CARROT - 4, end - (way > 0 ? 2 : 0), CARROT * 2 + 8, 2)
    pen.fillRect(x - CARROT - 1, end - (way > 0 ? 4 : -2), CARROT * 2 + 2, 2)
  }

  // A strip of land with a scattered edge of grass. It faces up, or down from the top.
  function drawLand(edge: number, far: number) {
    const way = Math.sign(far - edge)
    const strip = (from: number, tall: number) => [way > 0 ? edge + from : edge - from - tall, tall] as const
    const [soilY, soilTall] = strip(0, Math.abs(far - edge))
    pen.fillStyle = land.soil
    pen.fillRect(0, soilY, width, soilTall)
    const first = Math.floor(travelled / 3)
    for (let i = first; i * 3 - travelled < width; i++) {
      const luck = Math.abs(Math.sin(i * 127.1 + edge) * 43758.5) % 1
      const x = Math.round(i * 3 - travelled)
      if (luck > 0.86) {
        const [y, tall] = strip(5 + Math.floor(luck * 700) % 8, 2)
        pen.fillStyle = land.stone
        pen.fillRect(x, y, 3, tall)
      }
      const [grassY, grassTall] = strip(0, luck < 0.5 ? 3 : 2)
      pen.fillStyle = land.grass
      pen.fillRect(x, grassY, 3, grassTall)
      if (luck < 0.45) {
        const [bladeY, bladeTall] = strip(-2, 2)
        pen.fillStyle = luck < 0.2 ? land.blade : land.grass
        pen.fillRect(x, bladeY, 3, bladeTall)
      }
    }
  }

  function drawSky() {
    pen.fillStyle = sky.top
    pen.fillRect(0, 0, width, HEIGHT)
    // The lower half is paler, and the two meet in a checkered band.
    pen.fillStyle = sky.low
    pen.fillRect(0, 100, width, HEIGHT - 100)
    for (let row = 0; row < 4; row++) {
      for (let x = (row % 2) * 2; x < width; x += 4) pen.fillRect(x, 92 + row * 2, 2, 2)
    }
    const paint = { w: sky.cloud, s: sky.mist }
    const loop = WIDEST + 40
    for (const [start, y, pace] of [[20, 34, 0.12], [150, 58, 0.2], [235, 26, 0.12], [80, 112, 0.28], [205, 126, 0.28]]) {
      draw(cloud, paint, ((((start - travelled * pace) % loop) + loop) % loop) - 24, y)
    }
  }

  function paint(now: number) {
    drawSky()
    drawLand(CEILING, 0)
    drawLand(FLOOR, HEIGHT)
    for (const { x, top, bottom } of carrots) {
      drawCarrot(x, top, CEILING)
      drawCarrot(x, bottom, FLOOR)
    }

    for (const { x, y: foodY, kind } of foods) {
      const { art, paint } = FOOD[kind]
      draw(art, paint, x - art[0].length / 2, foodY - art.length / 2)
    }

    // The rabbit blinks for a moment after a crash.
    if (stage === 'over' && now - endedAt < 600 && Math.floor((now - endedAt) / 100) % 2) return
    const bob = stage === 'ready' ? Math.sin(now / 260) * 3 : 0
    const x = rabbitX() - 11
    const top = Math.round(y + bob) - 7
    const pressed = stage === 'ready' ? Math.sin(now / 260) > 0.2 : sinceHop < 0.16
    if (pressed) draw(earsDown, fur, x + 1, top - 3)
    else draw(earsUp, fur, x + 8, top - 7)
    draw(body, fur, x, top)
  }

  function frame(now: number) {
    // Coming back from another tab does not skip ahead.
    left += Math.min(0.05, (now - last) / 1000)
    last = now
    while (left >= STEP) {
      step()
      left -= STEP
    }
    paint(now)
    request = requestAnimationFrame(frame)
  }

  function hop() {
    if (stage === 'over') {
      // A late press belongs to the last round.
      if (performance.now() - endedAt < 700) return
      reset()
    }
    if (stage !== 'playing') {
      stage = 'playing'
      onStage(stage)
    }
    speed = HOP
    sinceHop = 0
    playHop()
  }

  fit()
  reset()
  let request = requestAnimationFrame(frame)
  addEventListener('resize', fit)

  return {
    hop,
    stop() {
      cancelAnimationFrame(request)
      removeEventListener('resize', fit)
    },
  }
}
