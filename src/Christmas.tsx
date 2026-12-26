import { useEffect, useRef } from 'react'
import type { MouseEvent } from 'react'
import { parol } from './parol'
import { startSnowPile } from './snowPile'
import { playJingle } from './sound'

const BULBS = ['red', 'green', 'gold'] as const
const PAINT = {
  red: 'fill-red',
  green: 'fill-green',
  gold: 'fill-gold',
  white: 'fill-white',
  wire: 'fill-wire',
}

// One stretch of wire with three bulbs, repeated across the top of the page.
export function Lights() {
  return (
    <svg
      className="pointer-events-none absolute top-full left-1/2 w-screen -translate-x-1/2"
      height="30"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <defs>
        <pattern id="wire" width="144" height="30" patternUnits="userSpaceOnUse">
          <path
            d="M0 0h9v3h-9zM9 3h12v3h-12zM21 6h18v3h-18zM39 9h66v3h-66zM105 6h18v3h-18zM123 3h12v3h-12zM135 0h9v3h-9z"
            className={PAINT.wire}
          />
        </pattern>
        {BULBS.map((color, i) => (
          <pattern key={color} id={color} width="144" height="30" patternUnits="userSpaceOnUse">
            <path className={PAINT.wire} d={['M27 9h6v3h-6z', 'M69 12h6v3h-6z', 'M111 9h6v3h-6z'][i]} />
            <path
              className={PAINT[color]}
              d={
                [
                  'M27 12h6v3h3v6h-3v3h-6v-3h-3v-6h3z',
                  'M69 15h6v3h3v6h-3v3h-6v-3h-3v-6h3z',
                  'M111 12h6v3h3v6h-3v3h-6v-3h-3v-6h3z',
                ][i]
              }
            />
          </pattern>
        ))}
      </defs>
      <rect width="100%" height="30" fill="url(#wire)" />
      {BULBS.map((color, i) => (
        <rect
          key={color}
          className="animate-blink motion-reduce:animate-none"
          style={{ animationDelay: `${i * -0.7}s` }}
          width="100%"
          height="30"
          fill={`url(#${color})`}
        />
      ))}
    </svg>
  )
}

// Swings by itself. A press gives it a push and plays a jingle.
export function Parol() {
  const star = useRef<SVGSVGElement>(null)

  function push(event: MouseEvent<HTMLButtonElement>) {
    playJingle()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // It swings away from the side that was pressed.
    const box = event.currentTarget.getBoundingClientRect()
    const side = event.clientX && event.clientX < box.left + box.width / 2 ? -1 : 1
    star.current!.animate(
      [0, 34, -28, 22, -16, 11, -7, 3, 0].map((angle) => ({
        transform: `rotate(${angle * side}deg)`,
        easing: 'ease-in-out',
      })),
      2600,
    )
  }

  return (
    <button
      type="button"
      className="absolute top-[calc(100%+10px)] -right-2 w-20.5 cursor-pointer max-md:right-1 max-md:w-13.5"
      aria-label="Swing the parol"
      data-own-sound
      onClick={push}
    >
      <svg
        className="w-full origin-top animate-swing overflow-visible motion-reduce:animate-none"
        ref={star}
        viewBox="0 0 33 46"
        aria-hidden="true"
        shapeRendering="crispEdges"
      >
        {Object.entries(parol).map(([color, d]) => (
          <path key={color} className={PAINT[color as keyof typeof PAINT]} d={d} />
        ))}
      </svg>
    </button>
  )
}

// Square snowflakes that fall behind the page.
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current!
    const pen = canvas.getContext('2d')!
    const flakes = Array.from({ length: innerWidth < 600 ? 36 : 80 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 3 + Math.floor(Math.random() * 3),
      speed: 18 + Math.random() * 30,
      sway: Math.random() * 6.3,
    }))
    let frame = 0
    let last = performance.now()

    function fit() {
      canvas.width = innerWidth
      canvas.height = innerHeight
    }

    function draw(now: number) {
      const passed = Math.min(now - last, 50) / 1000
      last = now
      pen.clearRect(0, 0, canvas.width, canvas.height)
      pen.fillStyle = getComputedStyle(canvas).color
      for (const flake of flakes) {
        flake.y += (flake.speed * passed) / canvas.height
        if (flake.y > 1.02) {
          flake.y = -0.02
          flake.x = Math.random()
        }
        const x = flake.x * canvas.width + Math.sin(now / 1800 + flake.sway) * 14
        pen.fillRect(
          Math.round(x / 3) * 3,
          Math.round((flake.y * canvas.height) / 3) * 3,
          flake.size,
          flake.size,
        )
      }
      frame = requestAnimationFrame(draw)
    }

    fit()
    addEventListener('resize', fit)
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('resize', fit)
    }
  }, [])

  return (
    <canvas
      className="pointer-events-none fixed inset-0 -z-1 size-full text-[#5a5d63] light:text-[#ccd6de]"
      ref={ref}
      aria-hidden="true"
    />
  )
}

// Snow on the line above the contact section, to roll into balls, throw and stack into a snowman.
export function SnowPile() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const handles = useRef<HTMLDivElement>(null)

  useEffect(() => startSnowPile(canvas.current!, handles.current!), [])

  return (
    <>
      {/* The canvas reaches past the section, so thrown snow can fly. snowPile.ts sets its size and reads its colors. */}
      <canvas
        className="pointer-events-none absolute text-[#5a5d63] [image-rendering:pixelated] [--ball:#c3c6cb] [--ledge:#5c5c5a] [--pile-edge:#e9eaec] [--pile:#9a9da3] light:text-[#ccd6de] light:[--ball:#e9eff3] light:[--ledge:#6f6f6d] light:[--pile-edge:#a9b6c1] light:[--pile:#dbe3e9]"
        ref={canvas}
        aria-hidden="true"
      />
      {/* Where the snow and the snowballs can be picked up. */}
      <div
        className="absolute top-0 left-0 w-full select-none [-webkit-touch-callout:none] data-holding:cursor-grabbing data-holding:*:cursor-grabbing"
        ref={handles}
        aria-hidden="true"
      >
        <div className="absolute -top-10.5 left-0 h-12 w-full cursor-grab touch-none" />
      </div>
    </>
  )
}
