// The minigame: hop through the gaps between carrots and pick up food.
// It draws on a small canvas that the page shows larger, so every pixel is a square.
import { body, earsDown, earsUp, hay, pellet } from './rabbitArt'
import type { Art } from './rabbitArt'
import { playCrunch, playHop, playHurt, playPellet } from './sound'

export type Stage = 'ready' | 'playing' | 'over'

const HEIGHT = 180
const WIDEST = 270
const FLOOR = 166 // Where the ground starts.
const STEP = 1 / 120 // The game moves in equal steps, so it plays the same on every screen.

const PULL = 480 // Gravity, in pixels a second, each second.
const HOP = -148
const FASTEST_FALL = 210
const RADIUS = 6 // A little smaller than the rabbit, so close calls are forgiven.

const SPACING = 104 // From one pair of carrots to the next.
const CARROT = 11 // Half as wide as a carrot gets.
const LEAVES = 15
const FOOD = { pellet: { art: pellet, points: 1 }, hay: { art: hay, points: 3 } }

type Carrots = { x: number; top: number; bottom: number }
type Food = { x: number; y: number; kind: keyof typeof FOOD }

const mix = (from: number, to: number, share: number) => from + (to - from) * share

// Half the width of a carrot, this many pixels from its tip.
function girth(fromTip: number, length: number) {
  if (fromTip < 0 || fromTip >= length) return 0
  const shoulder = Math.max(0, 3 - (length - fromTip)) // Rounds the end with the leaves.
  return Math.max(1, Math.round(CARROT * Math.min(1, 0.1 + (fromTip / length) ** 0.62) - shoulder * 1.5))
}

export function startGame(canvas: HTMLCanvasElement, onStage: (stage: Stage) => void, onScore: (score: number) => void) {
  const pen = canvas.getContext('2d')!
  const style = getComputedStyle(canvas)
  const color = (name: string) => style.getPropertyValue(name).trim()
  const ink: Record<string, string> = {
    '#': color('--game-outline'),
    w: color('--game-fur'),
    s: color('--game-shade'),
    d: color('--game-dark'),
  }
  const carrot = color('--game-carrot')
  const carrotShade = color('--game-carrot-shade')
  const crease = color('--game-crease')
  const leaf = color('--game-leaf')
  const paper = color('--bg')
  const ground = color('--dust')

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
    y = 98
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
    const low = Math.max(24 + gap / 2, from - 52)
    const high = Math.min(FLOOR - 24 - gap / 2, from + 52)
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
        const half = Math.max(girth(top - at, top - LEAVES), girth(at - bottom, FLOOR - LEAVES - bottom))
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
    y = Math.min(FLOOR - RADIUS, Math.max(RADIUS + 4, y + speed * STEP))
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

  function draw(art: Art, atX: number, atY: number) {
    art.forEach((row, down) => {
      for (let across = 0; across < row.length; across++) {
        if (row[across] === '.') continue
        pen.fillStyle = ink[row[across]]
        pen.fillRect(Math.round(atX) + across, Math.round(atY) + down, 1, 1)
      }
    })
  }

  // A whole carrot: its tip at the gap, and its leaves at the edge of the picture.
  function drawCarrot(atX: number, tip: number, end: number) {
    const x = Math.round(atX)
    const start = Math.round(tip)
    const way = Math.sign(end - tip)
    const length = Math.abs(end - start) - LEAVES
    for (const [lean, tall] of [[-9, 11], [-4, 14], [0, 16], [4, 14], [9, 11]]) {
      pen.fillStyle = leaf
      for (let i = 0; i < tall; i++) {
        const out = Math.round((lean * i) / 14)
        pen.fillRect(x + out - 1, start + way * (length + i - 1), 2, 1)
      }
    }
    for (let i = 0; i < length; i++) {
      const half = girth(i, length)
      const row = start + way * i
      pen.fillStyle = ink['#']
      pen.fillRect(x - half - 1, row, half * 2 + 2, 1)
      pen.fillStyle = carrot
      pen.fillRect(x - half, row, half * 2, 1)
      pen.fillStyle = carrotShade
      pen.fillRect(x + Math.ceil(half * 0.35), row, half - Math.ceil(half * 0.35), 1)
      // Short creases, on one side and then the other.
      if (i > 8 && i < length - 3 && i % 7 === 0) {
        pen.fillStyle = crease
        const long = Math.round(half * 0.8)
        pen.fillRect(i % 14 ? x - half : x + half - long, row, long, 1)
      }
    }
  }

  function paint(now: number) {
    pen.fillStyle = paper
    pen.fillRect(0, 0, width, HEIGHT)

    // Loose pixels far behind, and the ground with its scattered edge.
    pen.fillStyle = ground
    for (let i = 0; i < 26; i++) {
      const across = (((i * 83 - travelled * (i % 2 ? 0.2 : 0.35)) % (WIDEST + 6)) + WIDEST + 6) % (WIDEST + 6)
      pen.fillRect(Math.round(across), (i * 47) % (FLOOR - 16) + 4, i % 2 ? 1 : 2, i % 2 ? 1 : 2)
    }
    for (const { x, top, bottom } of carrots) {
      drawCarrot(x, top, 0)
      drawCarrot(x, bottom, FLOOR)
    }
    pen.fillStyle = ground
    pen.fillRect(0, FLOOR, width, HEIGHT - FLOOR)
    const first = Math.floor(travelled / 3)
    for (let i = first; i * 3 - travelled < width; i++) {
      const luck = Math.abs(Math.sin(i * 127.1) * 43758.5) % 1
      if (luck < 0.55) pen.fillRect(Math.round(i * 3 - travelled), FLOOR - 3, 3, 3)
      if (luck < 0.18) pen.fillRect(Math.round(i * 3 - travelled), FLOOR - 6, 3, 3)
    }

    for (const { x, y: foodY, kind } of foods) {
      const { art } = FOOD[kind]
      draw(art, x - art[0].length / 2, foodY - art.length / 2)
    }

    // The rabbit blinks for a moment after a crash.
    if (stage === 'over' && now - endedAt < 600 && Math.floor((now - endedAt) / 100) % 2) return
    const bob = stage === 'ready' ? Math.sin(now / 260) * 3 : 0
    const x = rabbitX() - 11
    const top = Math.round(y + bob) - 7
    const pressed = stage === 'ready' ? Math.sin(now / 260) > 0.2 : sinceHop < 0.16
    if (pressed) draw(earsDown, x + 1, top - 3)
    else draw(earsUp, x + 8, top - 7)
    draw(body, x, top)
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
