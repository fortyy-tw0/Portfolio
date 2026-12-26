import { useEffect, useRef } from 'react'
import { stack } from './content'

const CRUISE = 32 // How fast the row glides on its own, in pixels a second.
const PUSH = 700 // How hard an arrow key pushes it.
const COPIES = [0, 1, 2] // Enough copies of the list to fill a very wide screen.

// Lets the visitor drag, swipe, scroll or key the row along. It keeps the speed
// it was let go with, then settles back to a slow glide the same way. With
// reduced motion it only moves when the visitor moves it.
function glide(bar: HTMLElement) {
  const track = bar.firstElementChild as HTMLElement
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const signals = new AbortController()
  const on = { signal: signals.signal }
  let x = 0
  let speed = still ? 0 : -CRUISE
  let way = -1
  let held = false
  let over = false
  let stopped = false
  let grabbedAt = 0
  let lastX = 0
  let lastMove = 0
  let lastFrame = performance.now()

  function draw(now: number) {
    const time = Math.min(0.05, (now - lastFrame) / 1000)
    lastFrame = now
    if (!held) {
      const resting = still || over || stopped || bar.matches(':focus-visible')
      speed += ((resting ? 0 : way * CRUISE) - speed) * (1 - Math.exp(-time * 3))
      x += speed * time
    }
    // Every copy of the list looks the same, so jumping by one does not show.
    const copy = track.offsetWidth / COPIES.length
    x = (((x % copy) + copy) % copy) - copy
    track.style.transform = `translateX(${x}px)`
    frame = requestAnimationFrame(draw)
  }
  let frame = requestAnimationFrame(draw)

  function push(newSpeed: number) {
    speed = newSpeed
    way = Math.sign(newSpeed) || way
  }

  bar.addEventListener('pointerenter', (event) => (over = event.pointerType === 'mouse'), on)
  bar.addEventListener('pointerleave', () => (over = false), on)

  bar.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return
      bar.setPointerCapture(event.pointerId)
      held = true
      speed = 0
      grabbedAt = lastX = event.clientX
      lastMove = event.timeStamp
    },
    on,
  )

  bar.addEventListener(
    'pointermove',
    (event) => {
      if (!held) return
      const step = event.clientX - lastX
      const time = Math.max(1, event.timeStamp - lastMove) / 1000
      x += step
      speed = speed * 0.6 + (step / time) * 0.4
      lastX = event.clientX
      lastMove = event.timeStamp
    },
    on,
  )

  bar.addEventListener(
    'pointerup',
    (event) => {
      if (!held) return
      held = false
      const tapped = Math.abs(event.clientX - grabbedAt) < 5
      // A tap on a touch screen stops the row, and another one starts it again.
      if (event.pointerType !== 'mouse') stopped = tapped && !stopped
      push(tapped || event.timeStamp - lastMove > 90 ? 0 : Math.max(-2400, Math.min(2400, speed)))
    },
    on,
  )
  bar.addEventListener('pointercancel', () => (held = false), on)

  bar.addEventListener(
    'wheel',
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      x -= event.deltaX
      way = -Math.sign(event.deltaX)
    },
    { ...on, passive: false },
  )

  bar.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'ArrowRight') push(-PUSH)
      if (event.key === 'ArrowLeft') push(PUSH)
    },
    on,
  )

  return () => {
    signals.abort()
    cancelAnimationFrame(frame)
  }
}

export function Stack() {
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => glide(bar.current!), [])

  return (
    <div
      className="enter-up -my-3 cursor-grab touch-pan-y overflow-hidden pt-3 pb-6 select-none [background:radial-gradient(closest-side,var(--color-glow),transparent)_20%_0/44%_100%_no-repeat,radial-gradient(closest-side,var(--color-glow),transparent)_84%_0/44%_100%_no-repeat] focus-visible:-outline-offset-2 active:cursor-grabbing"
      ref={bar}
      role="group"
      aria-label="Tools, move with the arrow keys"
      tabIndex={0}
    >
      <div className="flex w-max will-change-transform">
        {COPIES.map((copy) => (
          <ul key={copy} className="flex" aria-hidden={copy > 0}>
            {stack.map((tool) => (
              <li
                key={tool}
                className="relative mr-2.5 glass-rim rounded-full bg-glass-side bg-[radial-gradient(90px_circle_at_18%_0%,rgb(255_255_255/var(--shine)),transparent)] px-4.5 py-2.25 whitespace-nowrap shadow-[inset_1px_1px_10px_rgb(255_255_255/0.1),0_6px_14px_rgb(0_0_0/0.1)] solid:bg-page solid:bg-none"
              >
                {tool}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}
