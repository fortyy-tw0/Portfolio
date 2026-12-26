// Snow that settles on the line above the contact section. Press it to scoop up a
// snowball and drag through the snow to grow it. The ball stays a ball: it can be
// put down, thrown and picked up again. Balls stacked on each other make a snowman,
// until a snowball hits it or one ball too many lands on it.
import { playCrash, playScoop, playSnowman, playSplat } from './sound'
import { dressSnowman, snowmanColors } from './snowman'

const CELL = 3 // One pixel of snow, in screen pixels. The falling snow uses the same grid.
const DEEP = 8 // Falling snow stops adding to a pile this high.
const TALLEST = 17 // Nothing piles higher, so it stays clear of the section above.
const BIGGEST = 95 // Grains in the largest snowball.
const HANDFUL = 22 // Grains in a new snowball.
const GROWTH = 1 // Grains it gains for each cell it is rolled.
const SMALLEST = 14 // With less, it is only a pinch of loose snow.
const MOST = 9 // The oldest ball melts when there are more.
const STACK = 3 // Balls in the tallest snowman.
const GRAVITY = 1700 // Screen pixels per second, per second.
const FASTEST = 1900
const KNOCK = 560 // A ball thrown sideways this fast sends a loose ball flying.
const HIT = 150 // A snowman breaks when a ball strikes its side this fast.
const HIT_ABOVE = 420 // Landing on top may be faster, so stacking in a hurry still works.

// How many cells a pile can rise per step before it slides. Tops are rounder.
const steep = (height: number) => (height > 11 ? 1 : 2)

type Speck = { x: number; y: number; vx: number; vy: number }
type Grain = Speck & { color?: string } // Colored ones are bits of a hat, scarf or carrot.
type Ball = Speck & {
  grains: number
  size: number
  state: 'held' | 'moving' | 'resting' | 'gone'
  under?: Ball // The ball it sits on.
  moving: number // Seconds since it was let go.
  grip: HTMLElement // What the pointer takes hold of.
}

const sizeOf = (grains: number) => Math.sqrt((grains * 1.8) / Math.PI)

export function startSnowPile(canvas: HTMLCanvasElement, handles: HTMLElement) {
  const pen = canvas.getContext('2d')
  const section = canvas.parentElement
  if (!pen || !section) return () => {}
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Positions are in cells. The line is at y = line and runs from x = start.
  let line = 0
  let start = 0
  let pile: number[] = []
  let flakes: Speck[] = []
  let grains: Grain[] = []
  let balls: Ball[] = [] // From the oldest to the newest.
  let held: Ball | undefined
  let trail: { x: number; y: number; time: number }[] = []
  let due = 0
  let rolled = 0

  function fit() {
    const box = section!.getBoundingClientRect()
    const wide = document.documentElement.clientWidth
    const above = Math.ceil(innerHeight / CELL)
    const from = Math.round(box.left / CELL)
    canvas.width = Math.ceil(wide / CELL)
    canvas.height = above + Math.ceil((box.height + 170) / CELL)
    canvas.style.width = `${canvas.width * CELL}px`
    canvas.style.height = `${canvas.height * CELL}px`
    canvas.style.left = `${-box.left}px`
    canvas.style.top = `${-above * CELL - 1}px`
    // Everything keeps its place on the line when the window changes.
    for (const speck of [...flakes, ...grains, ...balls]) {
      speck.x += from - start
      speck.y += above - line
    }
    line = above
    start = from
    const columns = Math.floor(box.width / CELL)
    if (columns === pile.length) return
    for (const ball of balls) ball.x = Math.min(ball.x, start + columns - 1)
    // A little snow is already there, in soft drifts.
    const shift = Math.random() * 9
    pile = Array.from({ length: columns }, (_, i) => {
      const drift = 3.6 + 1.6 * Math.sin(i / 17 + shift) + 1.1 * Math.sin(i / 7.3 + shift * 2)
      return Math.round(Math.min(drift, i / 2, (columns - 1 - i) / 2))
    })
  }

  // Loose snow -------------------------------------------------------------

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
    return snow !== undefined && speck.vy >= 0 && speck.y >= line - snow - 1 && speck.y < line + 4
  }

  function move(speck: Speck, seconds: number) {
    speck.vy += (GRAVITY / CELL) * seconds
    speck.x += speck.vx * seconds
    speck.y += speck.vy * seconds
  }

  const gone = (speck: Speck) => speck.y > canvas.height + 20 || speck.x < -20 || speck.x > canvas.width + 20

  function crumble(ball: Ball) {
    for (let i = 0; i < ball.grains; i++) {
      const angle = Math.random() * Math.PI * 2
      const away = Math.sqrt(Math.random()) * ball.size
      grains.push({
        x: ball.x + Math.cos(angle) * away,
        y: Math.min(ball.y + Math.sin(angle) * away, line - 1),
        vx: 0,
        vy: 0,
      })
    }
    remove(ball)
  }

  // Snowballs --------------------------------------------------------------

  const stackOn = (base: Ball) => {
    const stack = [base]
    for (let next; (next = balls.find((ball) => ball.under === stack[stack.length - 1])); ) stack.push(next)
    return stack
  }

  const stackWith = (ball: Ball) => {
    let base = ball
    while (base.under) base = base.under
    return stackOn(base)
  }

  function loosen(ball: Ball) {
    ball.state = 'moving'
    ball.under = undefined
    ball.moving = 0
  }

  // Whatever sat on this ball starts to fall.
  function free(ball: Ball) {
    for (const upper of stackOn(ball).slice(1)) loosen(upper)
    ball.under = undefined
  }

  function remove(ball: Ball) {
    free(ball)
    ball.state = 'gone'
    ball.grip.remove()
    balls = balls.filter((other) => other !== ball)
  }

  // Takes up to this many grains from around the ball, the nearest columns first.
  function scoop(ball: Ball, most: number) {
    const reach = Math.round(ball.size) + 5
    const middle = Math.round(ball.x) - start
    let wanted = Math.min(most, BIGGEST - ball.grains)
    for (let bite = 0; bite < 4; bite++) {
      for (let away = 0; away <= reach * 2 && wanted > 0; away++) {
        const i = middle + (away % 2 ? 1 : -1) * Math.ceil(away / 2)
        if (!(pile[i] > 0)) continue
        pile[i]--
        ball.grains++
        wanted--
      }
    }
    ball.size = sizeOf(ball.grains)
  }

  // The whole snowman bursts into loose snow, and its clothes fly off in bits.
  function destroy(stack: Ball[], push: number) {
    const head = stack[stack.length - 1]
    const { coal, carrot, red, deep, trim } = snowmanColors
    for (const color of [red, red, red, red, red, red, red, deep, deep, deep, trim, trim, trim, carrot, carrot, coal, coal]) {
      grains.push({
        x: head.x + (Math.random() - 0.5) * head.size * 2,
        y: head.y - Math.random() * head.size * 1.6,
        vx: push * 0.5 + (Math.random() - 0.5) * 130,
        vy: -60 - Math.random() * 130,
        color,
      })
    }
    for (const ball of stack) {
      const from = grains.length
      crumble(ball)
      for (const grain of grains.slice(from)) {
        grain.vx = push * 0.45 * Math.random() + (Math.random() - 0.5) * 130
        grain.vy = -20 - Math.random() * 130
      }
    }
    playCrash()
  }

  // Meets a resting ball: it lands on top, breaks a snowman, or is pushed to the side.
  function meet(ball: Ball, other: Ball) {
    const reach = ball.size + other.size
    const dx = ball.x - other.x
    if (Math.hypot(dx, ball.y - other.y) > reach * 0.92) return

    const stack = stackWith(other)
    const onTop = ball.vy >= 0 && Math.abs(dx) < reach * 0.72
    const full = onTop && stack.length === STACK
    if (stack.length > 1 && (full || Math.abs(ball.vx) > (onTop ? HIT_ABOVE : HIT) / CELL)) {
      destroy(stack, ball.vx)
      ball.vx *= 0.35
      ball.vy *= 0.35
      return
    }
    if (Math.abs(ball.vx) > KNOCK / CELL) {
      loosen(other)
      other.vx = ball.vx * (0.35 + Math.random() * 0.3)
      other.vy = -40 - Math.random() * 70
      ball.vx *= 0.3
      ball.vy *= 0.3
      playSplat(1)
      return
    }
    if (onTop) {
      ball.under = stack[stack.length - 1]
      ball.state = 'resting'
      ball.vx = 0
      ball.vy = 0
      playSplat(0.4)
      playSnowman(stack.length + 1)
      return
    }
    const side = Math.sign(dx) || (Math.random() < 0.5 ? -1 : 1)
    ball.x += side * 0.5
    ball.vx = side * Math.max(14, Math.abs(ball.vx) * 0.4)
  }

  function roll(ball: Ball, seconds: number) {
    ball.moving += seconds
    move(ball, seconds)
    for (const other of balls) {
      if (other !== ball && other.state === 'resting') meet(ball, other)
      if (ball.state === 'resting') return
    }
    const bottom = ball.y + ball.size
    const above = ball.x >= start - 1 && ball.x <= start + pile.length
    if (!above || ball.vy < 0 || bottom < line || ball.y > line + 6) return
    ball.y = line - ball.size
    if (ball.vy > 90) {
      playSplat(Math.min(1, ball.vy / 400))
      ball.vy *= -0.2
      ball.vx *= 0.7
      return
    }
    ball.vy = 0
    ball.vx *= 1 - 2.4 * seconds
    const alone = balls.every(
      (other) => other === ball || other.state !== 'resting' || Math.hypot(ball.x - other.x, ball.y - other.y) > (ball.size + other.size) * 0.92,
    )
    if (Math.abs(ball.vx) < 8 && (alone || ball.moving > 5)) {
      ball.state = 'resting'
      ball.vx = 0
    }
  }

  function rest(ball: Ball, seconds: number) {
    if (!ball.under) {
      ball.y = line - ball.size
      return
    }
    ball.x += (ball.under.x - ball.x) * Math.min(1, seconds * 16)
    ball.y = ball.under.y - (ball.under.size + ball.size) * 0.84
  }

  // Each frame -------------------------------------------------------------

  function update(seconds: number) {
    if (!still) {
      due += (seconds * Math.max(pile.length, 200)) / 36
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

    for (const ball of [...balls]) {
      if (ball.state === 'moving') roll(ball, seconds)
      else if (ball.state === 'resting') rest(ball, seconds)
      if (ball.state === 'moving' && gone(ball)) remove(ball)
    }
    grains = grains.filter((grain) => {
      move(grain, seconds)
      if (!landed(grain)) return !gone(grain)
      if (!grain.color) pile[Math.round(grain.x) - start]++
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
    const color = (name: string) => style.getPropertyValue(name)
    const edge = color('--pile-edge')
    pen!.clearRect(0, 0, canvas.width, canvas.height)

    pen!.fillStyle = style.color
    for (const flake of flakes) pen!.fillRect(Math.round(flake.x), Math.round(flake.y), 1, 1)

    pen!.fillStyle = color('--pile')
    pile.forEach((snow, i) => snow > 0 && pen!.fillRect(start + i, line - snow, 1, snow))
    pen!.fillStyle = edge
    pile.forEach((snow, i) => {
      if (snow <= 0) return
      // The edge also covers the step down to a lower neighbor, so it has no gaps.
      const low = Math.min(pile[i - 1] ?? 0, pile[i + 1] ?? 0)
      pen!.fillRect(start + i, line - snow, 1, Math.max(1, snow - low))
    })
    for (const grain of grains) {
      pen!.fillStyle = grain.color ?? edge
      const size = grain.color ? 2 : 1
      pen!.fillRect(Math.round(grain.x), Math.round(grain.y), size, size)
    }

    const inside = color('--ball')
    const paint = (ball: Ball) => {
      const x = Math.round(ball.x)
      const y = Math.round(ball.y)
      disc(x, y, ball.size, edge)
      disc(x, y, ball.size - 1.1, inside)
    }
    for (const base of balls) {
      if (base.under || base === held) continue
      const stack = stackOn(base)
      stack.forEach(paint)
      if (stack.length > 1) {
        dressSnowman(pen!, stack.map(({ x, y, size }) => ({ x: Math.round(x), y: Math.round(y), size: Math.round(size) })))
      }
    }
    // The line becomes a ledge, one cell thick, so the snow has something to rest on.
    pen!.fillStyle = color('--ledge')
    pen!.fillRect(start, line, pile.length, 1)
    if (held) paint(held)

    for (const { grip, x, y, size } of balls) {
      const reach = size * CELL + 5
      grip.style.width = grip.style.height = `${reach * 2}px`
      grip.style.translate = `${(x - start) * CELL - reach}px ${(y - line) * CELL - reach}px`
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

  // The pointer ------------------------------------------------------------

  const place = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    return { x: (event.clientX - box.left) / CELL, y: (event.clientY - box.top) / CELL }
  }

  function roller(at: { x: number; y: number }) {
    const grip = document.createElement('div')
    grip.className = 'absolute top-0 left-0 cursor-grab touch-none rounded-full'
    const ball: Ball = { ...at, vx: 0, vy: 0, grains: 0, size: 0, state: 'held', moving: 0, grip }
    scoop(ball, HANDFUL)
    if (!ball.grains) return
    handles.append(grip)
    balls.push(ball)
    return ball
  }

  function grab(event: PointerEvent) {
    if (held || event.button) return
    const at = place(event)
    const ball = balls.find(({ grip }) => grip === event.target) ?? roller(at)
    if (!ball) return
    free(ball)
    ball.state = 'held'
    Object.assign(ball, at)
    held = ball
    trail = [{ ...at, time: event.timeStamp }]
    handles.setPointerCapture(event.pointerId)
    handles.dataset.holding = ''
    playScoop()
  }

  function drag(event: PointerEvent) {
    if (!held) return
    const before = held.x
    Object.assign(held, place(event))
    // Rolling it through the snow makes it grow.
    rolled += Math.abs(held.x - before) * GROWTH
    const touching = held.y + held.size >= line - (depth(held.x) ?? -99)
    if (touching) scoop(held, Math.floor(rolled))
    rolled = touching ? rolled % 1 : 0
    trail.push({ x: held.x, y: held.y, time: event.timeStamp })
    trail = trail.filter(({ time }) => event.timeStamp - time < 90)
  }

  function release(event: PointerEvent) {
    if (!held) return
    const ball = held
    held = undefined
    delete handles.dataset.holding
    loosen(ball)
    ball.vx = 0
    ball.vy = 0
    // It can't start below the line.
    if (depth(ball.x) !== undefined) ball.y = Math.min(ball.y, line - ball.size)
    if (ball.grains < SMALLEST) {
      crumble(ball)
      return
    }
    // The speed over the last moment, so stopping first means putting it down.
    const recent = trail.filter(({ time }) => event.timeStamp - time < 90)
    if (recent.length > 1) {
      const [first, end] = [recent[0], recent[recent.length - 1]]
      const seconds = Math.max(0.016, (end.time - first.time) / 1000)
      ball.vx = (end.x - first.x) / seconds
      ball.vy = (end.y - first.y) / seconds
      const tooFast = Math.hypot(ball.vx, ball.vy) / (FASTEST / CELL)
      if (tooFast > 1) {
        ball.vx /= tooFast
        ball.vy /= tooFast
      }
    }
    if (balls.length > MOST) {
      const oldest = balls.find((other) => other !== ball && other.state === 'resting')
      if (oldest) crumble(oldest)
    }
  }

  // Runs only while it can be seen.
  const watcher = new IntersectionObserver(
    ([entry]) => {
      cancelAnimationFrame(frame)
      if (!entry.isIntersecting) return
      last = performance.now()
      frame = requestAnimationFrame(run)
    },
    { rootMargin: '150px 0px' },
  )
  const sizes = new ResizeObserver(fit)

  fit()
  draw()
  watcher.observe(section)
  sizes.observe(section)
  addEventListener('resize', fit)
  handles.addEventListener('pointerdown', grab)
  handles.addEventListener('pointermove', drag)
  handles.addEventListener('pointerup', release)
  handles.addEventListener('pointercancel', release)
  return () => {
    cancelAnimationFrame(frame)
    for (const { grip } of balls) grip.remove()
    watcher.disconnect()
    sizes.disconnect()
    removeEventListener('resize', fit)
    handles.removeEventListener('pointerdown', grab)
    handles.removeEventListener('pointermove', drag)
    handles.removeEventListener('pointerup', release)
    handles.removeEventListener('pointercancel', release)
  }
}
