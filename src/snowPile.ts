// Snow that settles on the line above the contact section. Press it to scoop up a
// snowball, drag through the snow to grow it, then drop it to build a pile or
// flick it to throw it.
import { playScoop, playSplat } from './sound'

const CELL = 3 // One pixel of snow, in screen pixels. The falling snow uses the same grid.
// How many cells a pile can rise per step before it slides. Tops are rounder.
const steep = (height: number) => (height > 11 ? 1 : 2)
const DEEP = 8 // Falling snow stops adding to a pile this high.
const TALLEST = 17 // Nothing piles higher, so it stays clear of the section above.
const BIGGEST = 230 // Grains in the largest snowball.
const GRAVITY = 1700 // Screen pixels per second, per second.
const FASTEST = 1900

type Speck = { x: number; y: number; vx: number; vy: number }
type Ball = Speck & { grains: number }

export function startSnowPile(canvas: HTMLCanvasElement, handle: HTMLElement) {
  const pen = canvas.getContext('2d')
  const section = canvas.parentElement
  if (!pen || !section) return () => {}
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Positions are in cells. The line is at y = line and runs from x = start.
  let line = 0
  let start = 0
  let pile: number[] = []
  let flakes: Speck[] = []
  let grains: Speck[] = []
  let balls: Ball[] = []
  let held: Ball | undefined
  let trail: { x: number; y: number; time: number }[] = []
  let due = 0

  function fit() {
    const box = section!.getBoundingClientRect()
    const wide = document.documentElement.clientWidth
    const above = Math.ceil(innerHeight / CELL)
    canvas.width = Math.ceil(wide / CELL)
    canvas.height = above + Math.ceil((box.height + 170) / CELL)
    canvas.style.width = `${canvas.width * CELL}px`
    canvas.style.height = `${canvas.height * CELL}px`
    canvas.style.left = `${-box.left}px`
    canvas.style.top = `${-above * CELL - 1}px`
    line = above
    start = Math.round(box.left / CELL)
    const columns = Math.floor(box.width / CELL)
    if (columns === pile.length) return
    // A little snow is already there, in soft drifts.
    const shift = Math.random() * 9
    pile = Array.from({ length: columns }, (_, i) => {
      const drift = 3.2 + 1.6 * Math.sin(i / 17 + shift) + 1.1 * Math.sin(i / 7.3 + shift * 2)
      return Math.round(Math.min(drift, i / 2, (columns - 1 - i) / 2))
    })
  }

  // Snow slides to the lower side until no step is too steep, and falls off the ends.
  function settle() {
    for (let pass = 0; pass < 6; pass++) {
      let moved = false
      for (let i = 0; i < pile.length; i++) {
        const left = pile[i - 1] ?? 0
        const right = pile[i + 1] ?? 0
        if (pile[i] - Math.min(left, right) <= steep(pile[i]) && pile[i] <= TALLEST) continue
        const side = left === right ? (Math.random() < 0.5 ? -1 : 1) : left < right ? -1 : 1
        pile[i]--
        moved = true
        if (pile[i + side] !== undefined) pile[i + side]++
        else grains.push({ x: start + i + side, y: line - 1, vx: side * 20, vy: 0 })
      }
      if (!moved) return
    }
  }

  const depth = (x: number) => pile[Math.round(x) - start]

  // True once a speck has reached the snow or the line under it.
  const landed = (speck: Speck) => {
    const snow = depth(speck.x)
    return snow !== undefined && speck.vy >= 0 && speck.y >= line - snow - 1 && speck.y < line + 10
  }

  function move(speck: Speck, seconds: number) {
    speck.vy += (GRAVITY / CELL) * seconds
    speck.x += speck.vx * seconds
    speck.y += speck.vy * seconds
  }

  const gone = (speck: Speck) => speck.y > canvas.height + 20 || speck.x < -20 || speck.x > canvas.width + 20

  const sizeOf = (ball: Ball) => Math.sqrt(ball.grains / Math.PI)

  // Takes snow from around the pointer, a few grains from each column at a time.
  function scoop(ball: Ball, bite: number) {
    const reach = Math.round(sizeOf(ball)) + 4
    const middle = Math.round(ball.x) - start
    for (let i = middle - reach; i <= middle + reach; i++) {
      const take = Math.min(bite, pile[i] ?? 0, BIGGEST - ball.grains)
      if (take <= 0) continue
      pile[i] -= take
      ball.grains += take
    }
  }

  // A gentle drop leaves a heap. A hard throw sprays.
  function burst(ball: Ball) {
    const force = Math.min(1, Math.hypot(ball.vx, ball.vy) / (FASTEST / CELL))
    const size = sizeOf(ball)
    for (let i = 0; i < ball.grains; i++) {
      const angle = Math.random() * Math.PI * 2
      const away = Math.sqrt(Math.random()) * size
      grains.push({
        x: ball.x + Math.cos(angle) * away,
        y: Math.min(ball.y, line - 1) - Math.abs(Math.sin(angle)) * away,
        vx: ball.vx * 0.25 * Math.random() + (Math.random() - 0.5) * 190 * force,
        vy: -Math.random() * 210 * force,
      })
    }
    playSplat(ball.grains / BIGGEST)
  }

  function update(seconds: number) {
    if (!still) {
      due += seconds * (pile.length / 40)
      for (; due > 1; due--) {
        flakes.push({
          x: start + Math.random() * pile.length,
          y: line - 45 - Math.random() * 45,
          vx: 0,
          vy: 11 + Math.random() * 8,
        })
      }
    }
    flakes = flakes.filter((flake) => {
      flake.y += flake.vy * seconds
      if (!landed(flake)) return !gone(flake)
      const at = Math.round(flake.x) - start
      for (const i of [at - 1, at, at + 1]) if (pile[i] < DEEP) pile[i]++
      return false
    })

    if (held && held.y >= line - (depth(held.x) ?? -99) - 1) scoop(held, 1)

    balls = balls.filter((ball) => {
      move(ball, seconds)
      // The bottom of the ball touches first.
      if (!landed({ ...ball, y: ball.y + sizeOf(ball) * 0.6 })) return !gone(ball)
      burst(ball)
      return false
    })
    grains = grains.filter((grain) => {
      move(grain, seconds)
      if (!landed(grain)) return !gone(grain)
      pile[Math.round(grain.x) - start]++
      return false
    })
    settle()
  }

  function disc(x: number, y: number, size: number, color: string) {
    pen!.fillStyle = color
    for (let row = -Math.floor(size); row <= size; row++) {
      const half = Math.floor(Math.sqrt(size * size - row * row))
      pen!.fillRect(x - half, y + row, half * 2 + 1, 1)
    }
  }

  function draw() {
    const style = getComputedStyle(canvas)
    const body = style.getPropertyValue('--pile')
    const edge = style.getPropertyValue('--pile-edge')
    pen!.clearRect(0, 0, canvas.width, canvas.height)

    pen!.fillStyle = style.color
    for (const flake of flakes) pen!.fillRect(Math.round(flake.x), Math.round(flake.y), 1, 1)

    // The line becomes a ledge, one cell thick, so the snow has something to rest on.
    pen!.fillStyle = style.getPropertyValue('--ledge')
    pen!.fillRect(start, line, pile.length, 1)
    pen!.fillStyle = body
    pile.forEach((snow, i) => snow > 0 && pen!.fillRect(start + i, line - snow, 1, snow))
    pen!.fillStyle = edge
    pile.forEach((snow, i) => {
      if (snow <= 0) return
      // The edge also covers the step down to a lower neighbor, so it has no gaps.
      const low = Math.min(pile[i - 1] ?? 0, pile[i + 1] ?? 0)
      pen!.fillRect(start + i, line - snow, 1, Math.max(1, snow - low))
    })
    for (const grain of grains) pen!.fillRect(Math.round(grain.x), Math.round(grain.y), 1, 1)

    for (const ball of held ? [...balls, held] : balls) {
      const x = Math.round(ball.x)
      const y = Math.round(ball.y)
      disc(x, y, sizeOf(ball) + 0.5, edge)
      disc(x, y, sizeOf(ball) - 0.7, body)
    }
  }

  let frame = 0
  let last = 0
  function run(now: number) {
    const seconds = Math.min(now - last, 50) / 1000
    last = now
    // Short steps, so a fast snowball can't pass through the line.
    const steps = Math.ceil(seconds / 0.006)
    for (let i = 0; i < steps; i++) update(seconds / steps)
    draw()
    frame = requestAnimationFrame(run)
  }

  const place = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    return { x: (event.clientX - box.left) / CELL, y: (event.clientY - box.top) / CELL }
  }

  function grab(event: PointerEvent) {
    if (held || event.button) return
    const ball = { ...place(event), vx: 0, vy: 0, grains: 0 }
    scoop(ball, 5)
    if (!ball.grains) return
    held = ball
    trail = [{ x: ball.x, y: ball.y, time: event.timeStamp }]
    handle.setPointerCapture(event.pointerId)
    handle.dataset.holding = ''
    playScoop()
  }

  function drag(event: PointerEvent) {
    if (!held) return
    Object.assign(held, place(event))
    trail.push({ x: held.x, y: held.y, time: event.timeStamp })
    trail = trail.filter(({ time }) => event.timeStamp - time < 90)
  }

  function release(event: PointerEvent) {
    if (!held) return
    // The speed over the last moment, so stopping first means dropping it.
    const recent = trail.filter(({ time }) => event.timeStamp - time < 90)
    if (recent.length > 1) {
      const [first, end] = [recent[0], recent[recent.length - 1]]
      const seconds = Math.max(0.016, (end.time - first.time) / 1000)
      held.vx = (end.x - first.x) / seconds
      held.vy = (end.y - first.y) / seconds
      const tooFast = Math.hypot(held.vx, held.vy) / (FASTEST / CELL)
      if (tooFast > 1) {
        held.vx /= tooFast
        held.vy /= tooFast
      }
    }
    // It can't start below the line.
    if (depth(held.x) !== undefined) held.y = Math.min(held.y, line - 1)
    balls.push(held)
    held = undefined
    delete handle.dataset.holding
  }

  // Runs only while it can be seen.
  const watcher = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame)
    if (!entry.isIntersecting) return
    last = performance.now()
    frame = requestAnimationFrame(run)
  })
  const sizes = new ResizeObserver(fit)

  fit()
  draw()
  watcher.observe(section)
  sizes.observe(section)
  addEventListener('resize', fit)
  handle.addEventListener('pointerdown', grab)
  handle.addEventListener('pointermove', drag)
  handle.addEventListener('pointerup', release)
  handle.addEventListener('pointercancel', release)
  return () => {
    cancelAnimationFrame(frame)
    watcher.disconnect()
    sizes.disconnect()
    removeEventListener('resize', fit)
    handle.removeEventListener('pointerdown', grab)
    handle.removeEventListener('pointermove', drag)
    handle.removeEventListener('pointerup', release)
    handle.removeEventListener('pointercancel', release)
  }
}
