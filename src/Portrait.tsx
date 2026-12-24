import { useEffect, useRef, useState } from 'react'

// Shows the photo that looks toward the cursor.
//
// The set was made with Gemini from one graduation photo.
// Photos live in assets/portrait and are named by direction and theme:
//   center-dark.webp, center-light.webp, left-dark.webp, up-left-light.webp ...
// Directions: center, left, right, up, down, up-left, up-right, down-left, down-right.
// A direction without a photo uses the closest one that exists.
const files = import.meta.glob<string>('./assets/portrait/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
})

const hats = import.meta.glob<string>('./assets/hats/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
})

type Theme = 'light' | 'dark'

const photo = (direction: string, theme: Theme) => files[`./assets/portrait/${direction}-${theme}.webp`]

const has = (direction: string) => Boolean(photo(direction, 'dark') && photo(direction, 'light'))

const canFollow = Object.keys(files).length > 2

function directionTo(dx: number, dy: number, width: number) {
  const near = width * 0.22
  const across = dx < -near ? 'left' : dx > near ? 'right' : ''
  const along = dy < -near ? 'up' : dy > near ? 'down' : ''
  const [first, second] = Math.abs(dx) > Math.abs(dy) ? [across, along] : [along, across]
  const both = across && along ? `${along}-${across}` : ''
  return [both, first, second].find((direction) => direction && has(direction)) ?? 'center'
}

export default function Portrait({ theme, festive }: { theme: Theme; festive: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [direction, setDirection] = useState('center')

  useEffect(() => {
    if (!canFollow || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Load this theme's photos early so the first swap doesn't blink.
    for (const [path, url] of Object.entries(files)) {
      if (path.includes(`-${theme}.`)) new Image().src = url
    }
    if (festive) for (const url of Object.values(hats)) new Image().src = url

    function follow(event: PointerEvent) {
      const box = boxRef.current!.getBoundingClientRect()
      const dx = event.clientX - (box.left + box.width * 0.5)
      const dy = event.clientY - (box.top + box.height * 0.36)
      setDirection(directionTo(dx, dy, box.width))
    }
    const rest = () => setDirection('center')

    window.addEventListener('pointermove', follow)
    window.addEventListener('pointerdown', follow)
    document.documentElement.addEventListener('pointerleave', rest)
    return () => {
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('pointerdown', follow)
      document.documentElement.removeEventListener('pointerleave', rest)
    }
  }, [theme, festive])

  return (
    <div className="portrait" ref={boxRef}>
      <img
        src={photo(direction, theme)}
        width="832"
        height="816"
        alt="Pixel art portrait of Agatha in round glasses, a collared shirt and tie, and an academic gown"
      />
      {festive && (
        <img className="hat" src={hats[`./assets/hats/${direction}.webp`]} width="832" height="1024" alt="" />
      )}
    </div>
  )
}
