// The minigame: hop through the gaps between carrots and pick up food.
// It draws on a small canvas that the page shows larger, so every pixel is a square.
import { body, carrotPaint, earsDown, earsUp, fur, hay, hayPaint, land, pellet, pelletPaint } from './rabbitArt'
import type { Art, Paint } from './rabbitArt'
import { makeScene } from './rabbitScene'
import { playCrunch, playHop, playHurt, playPellet } from './sound'

export type Stage = 'ready' | 'playing' | 'over'

const HEIGHT = 180
const WIDEST = 270
const GROUND = 16 // How deep the land at the bottom is.
const TURF = 7 // How much of the land is grass, at most.
const PHONE = '(max-width: 760px), (max-height: 520px) and (pointer: coarse)' // As the phone variant in index.css.
const TOP_BAR = 52 // The score and the close button on a phone, in pixels of the screen.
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
  const drawScene = makeScene()

  let width = WIDEST
  let height = HEIGHT
  let floor = HEIGHT - GROUND // Where the ground starts.
  let ceiling = 9 // Where the land at the top ends.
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

  const center = () => (ceiling + floor) / 2
  const rabbitX = () => Math.round(width * 0.27)

  function reset() {
    y = center() + 25
    speed = 0
    travelled = 0
    score = 0
    carrots = []
    foods = []
    onScore(0)
  }

  // Fits the game to the space it gets, in steps of half a pixel so the squares stay even.
  // On a phone it covers the whole screen, with more sky or a wider view.
  function fit() {
    const box = canvas.parentElement!.getBoundingClientRect()
    const whole = matchMedia(PHONE).matches
    const across = whole ? 125 : 112
    const scale = [3, 2.5, 2, 1.5, 1].find((size) => HEIGHT * size <= box.height && across * size <= box.width) ?? 1
    const before = center()
    width = whole ? Math.ceil(box.width / scale) : Math.min(WIDEST, Math.floor(box.width / scale))
    height = whole ? Math.max(HEIGHT, Math.ceil(box.height / scale)) : HEIGHT
    floor = height - GROUND
    ceiling = whole ? Math.ceil(TOP_BAR / scale) + TURF : 9
    canvas.width = width
    canvas.height = height
    canvas.style.width = `${width * scale}px`
    canvas.style.height = `${height * scale}px`
    // The message at the end is centered on the game, not on the space around it.
    canvas.parentElement!.style.setProperty('--middle', `${(height * scale) / 2}px`)

    // Turning the phone moves everything to the new middle. The gaps stay as wide as they were.
    const moved = center() - before
    y += moved
    for (const food of foods) food.y = Math.min(floor - 12, Math.max(ceiling + 12, food.y + moved))
    for (const pair of carrots) {
      const half = (pair.bottom - pair.top) / 2
      const middle = Math.min(floor - 8 - half, Math.max(ceiling + 8 + half, pair.top + half + moved))
      pair.top = middle - half
      pair.bottom = middle + half
    }
  }

  function addCarrots(x: number) {
    const before = carrots.at(-1)
    const gap = Math.max(48, 62 - travelled / 260)
    const from = before ? (before.top + before.bottom) / 2 : center()
    const low = Math.max(ceiling + 20 + gap / 2, from - 52)
    const high = Math.min(floor - 20 - gap / 2, from + 52)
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
    if (y + RADIUS >= floor) return true
    for (const { x, top, bottom } of carrots) {
      if (Math.abs(x - rabbitX()) > CARROT + RADIUS) continue
      for (let dy = -RADIUS; dy <= RADIUS; dy++) {
        const reach = Math.sqrt(RADIUS ** 2 - dy ** 2)
        const at = y + dy
        const half = Math.max(girth(top - at, top - ceiling), girth(at - bottom, floor - bottom))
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
    y = Math.min(floor - RADIUS, Math.max(ceiling + RADIUS + 2, y + speed * STEP))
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
    const deep = Math.abs(far - edge)
    const turf = Math.min(TURF, Math.round(deep * 0.45))
    const [soilY, soilTall] = strip(0, deep)
    pen.fillStyle = land.soil
    pen.fillRect(0, soilY, width, soilTall)
    const first = Math.floor(travelled / 2)
    for (let i = first; i * 2 - travelled < width; i++) {
      const luck = Math.abs(Math.sin(i * 127.1 + edge) * 43758.5) % 1
      const x = Math.round(i * 2 - travelled)
      const blade = luck < 0.4 ? 2 + Math.round(luck * 5) : 0
      const [grassY, grassTall] = strip(-blade, blade + turf + (luck > 0.6 ? 2 : 0))
      pen.fillStyle = land.grass
      pen.fillRect(x, grassY, 2, grassTall)
      const [tipY, tipTall] = strip(-blade, 2)
      pen.fillStyle = land.tip
      pen.fillRect(x, tipY, 2, tipTall)
      if (luck > 0.88) {
        const [y, tall] = strip(turf + 4, 2)
        pen.fillStyle = land.stone
        pen.fillRect(x, y, 2, tall)
      }
    }
  }

  function paint(now: number) {
    drawScene(pen, width, height, ceiling, travelled)
    drawLand(ceiling, 0)
    drawLand(floor, height)
    for (const { x, top, bottom } of carrots) {
      drawCarrot(x, top, ceiling)
      drawCarrot(x, bottom, floor)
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
