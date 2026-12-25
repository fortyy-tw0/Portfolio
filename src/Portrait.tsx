import { useEffect, useRef, useState } from 'react'
import { playHurt } from './sound'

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

// A click on the face plays a hit: a jump, a shake and a moment of looking sad.
// The sad photo has the same pose as the center one, so it shares that hat.
const HURT_TIME = 1600

const hit: Keyframe[] = [
  { transform: 'none', opacity: 1 },
  { transform: 'translate(0, -4%)', opacity: 0.25 },
  { transform: 'translate(-3%, 0)', opacity: 1 },
  { transform: 'translate(3%, 0)', opacity: 0.25 },
  { transform: 'translate(-2%, 0)', opacity: 1 },
  { transform: 'translate(2%, 0)', opacity: 0.25 },
  { transform: 'translate(-1%, 0)', opacity: 1 },
  { transform: 'none', opacity: 1 },
]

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
  const [hurt, setHurt] = useState(false)
  const healing = useRef(0)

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
    // Lifting a finger also counts as leaving, so only a mouse sends the look back to the center.
    const rest = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') setDirection('center')
    }

    window.addEventListener('pointermove', follow)
    window.addEventListener('pointerdown', follow)
    document.documentElement.addEventListener('pointerleave', rest)
    return () => {
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('pointerdown', follow)
      document.documentElement.removeEventListener('pointerleave', rest)
    }
  }, [theme, festive])

  useEffect(() => () => clearTimeout(healing.current), [])

  function startle() {
    playHurt()
    setHurt(true)
    clearTimeout(healing.current)
    healing.current = window.setTimeout(() => setHurt(false), HURT_TIME)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Holding each frame gives the choppy look of an old game.
    boxRef.current!.animate(
      hit.map((frame) => ({ ...frame, easing: 'steps(1, end)' })),
      { duration: 480 },
    )
  }

  return (
    <div className="portrait" ref={boxRef}>
      <img
        src={photo(hurt ? 'sad' : direction, theme)}
        width="832"
        height="816"
        alt="Pixel art portrait of Agatha in round glasses, a collared shirt and tie, and an academic gown"
      />
      {festive && (
        <img className="hat" src={hats[`./assets/hats/${hurt ? 'center' : direction}.webp`]} width="832" height="1024" alt="" />
      )}
      <button type="button" className="face" aria-label="Poke the portrait" onClick={startle} />
    </div>
  )
}
