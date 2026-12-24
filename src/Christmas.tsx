import { useEffect, useRef } from 'react'
import { parol } from './parol'

const BULBS = ['red', 'green', 'gold'] as const

// One stretch of wire with three bulbs, repeated across the top of the page.
export function Lights() {
  return (
    <svg className="lights" height="30" aria-hidden="true" shapeRendering="crispEdges">
      <defs>
        <pattern id="wire" width="144" height="30" patternUnits="userSpaceOnUse">
          <path
            d="M0 0h9v3h-9zM9 3h12v3h-12zM21 6h18v3h-18zM39 9h66v3h-66zM105 6h18v3h-18zM123 3h12v3h-12zM135 0h9v3h-9z"
            className="wire"
          />
        </pattern>
        {BULBS.map((color, i) => (
          <pattern key={color} id={color} width="144" height="30" patternUnits="userSpaceOnUse">
            <path className="wire" d={['M27 9h6v3h-6z', 'M69 12h6v3h-6z', 'M111 9h6v3h-6z'][i]} />
            <path
              className={color}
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
          className="blink"
          style={{ animationDelay: `${i * -0.7}s` }}
          width="100%"
          height="30"
          fill={`url(#${color})`}
        />
      ))}
    </svg>
  )
}

export function Parol() {
  return (
    <svg
      className="parol"
      viewBox="0 0 33 46"
      role="img"
      aria-label="Christmas parol"
      shapeRendering="crispEdges"
    >
      {Object.entries(parol).map(([color, d]) => (
        <path key={color} className={color} d={d} />
      ))}
    </svg>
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

  return <canvas className="snow" ref={ref} aria-hidden="true" />
}
