import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { dissolve, DISSOLVE_TIME } from './dissolve'
import { playDefeat, playHurt, playRespawn } from './sound'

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

// Each click takes one block of health. With none left, the portrait dissolves and respawns.
const FULL_HEALTH = 5
const REST_TIME = 4000 // Left alone this long, the health comes back and the bar hides.
const FALL_TIME = 550 // The last hit plays before the portrait falls apart.
const EMPTY_TIME = 700

// alive -> falling (the last hit) -> away (dissolving, then empty) -> back (respawning) -> alive
type Life = 'alive' | 'falling' | 'away' | 'back'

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
  const [health, setHealth] = useState(FULL_HEALTH)
  const [barShown, setBarShown] = useState(false)
  const [life, setLife] = useState<Life>('alive')
  const healing = useRef(0)
  const resting = useRef(0)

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

  useEffect(
    () => () => {
      clearTimeout(healing.current)
      clearTimeout(resting.current)
    },
    [],
  )

  // Runs before the paint, so the portrait never blinks between the picture and its pixels.
  useLayoutEffect(() => {
    if (life === 'alive') return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const timers: number[] = []
    const after = (time: number, next: () => void) => timers.push(window.setTimeout(next, time))
    let stop = () => {}

    if (life === 'falling') after(FALL_TIME, () => setLife('away'))

    if (life === 'away') {
      playDefeat()
      const comeBack = () =>
        after(EMPTY_TIME, () => {
          setHurt(false)
          setDirection('center')
          setLife('back')
        })
      if (still) comeBack()
      else stop = dissolve(boxRef.current!, 'away', comeBack)
    }

    if (life === 'back') {
      playRespawn()
      const recover = () => {
        setHealth(FULL_HEALTH)
        setLife('alive')
        resting.current = window.setTimeout(() => setBarShown(false), 900)
      }
      if (still) recover()
      else {
        for (let block = 1; block < FULL_HEALTH; block++) {
          after((block * DISSOLVE_TIME) / FULL_HEALTH, () => setHealth(block))
        }
        stop = dissolve(boxRef.current!, 'back', recover)
      }
    }

    return () => {
      timers.forEach(clearTimeout)
      stop()
    }
  }, [life])

  function startle() {
    if (life !== 'alive') return
    const left = health - 1
    playHurt()
    setHurt(true)
    setHealth(left)
    setBarShown(true)
    clearTimeout(healing.current)
    clearTimeout(resting.current)
    if (left > 0) {
      healing.current = window.setTimeout(() => setHurt(false), HURT_TIME)
      resting.current = window.setTimeout(() => {
        setBarShown(false)
        setHealth(FULL_HEALTH)
      }, REST_TIME)
    } else setLife('falling')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Holding each frame gives the choppy look of an old game.
    boxRef.current!.animate(
      hit.map((frame) => ({ ...frame, easing: 'steps(1, end)' })),
      { duration: 480 },
    )
  }

  return (
    <div className="portrait" ref={boxRef} data-life={life}>
      <img
        src={photo(hurt ? 'sad' : direction, theme)}
        width="832"
        height="816"
        alt="Pixel art portrait of Agatha in round glasses, a collared shirt and tie, and an academic gown"
      />
      {festive && (
        <img className="hat" src={hats[`./assets/hats/${hurt ? 'center' : direction}.webp`]} width="832" height="1024" alt="" />
      )}
      <canvas className="pixels" aria-hidden="true" />
      <div
        className="health"
        data-shown={barShown || undefined}
        role="meter"
        aria-label="Health"
        aria-valuemin={0}
        aria-valuemax={FULL_HEALTH}
        aria-valuenow={health}
        aria-hidden={!barShown}
      >
        <svg viewBox="0 0 9 8" shapeRendering="crispEdges" aria-hidden="true">
          <path d="M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z" fill="currentColor" />
        </svg>
        <div className="blocks">
          {Array.from({ length: FULL_HEALTH }, (_, block) => (
            <span key={block} data-full={block < health || undefined} />
          ))}
        </div>
      </div>
      {/* A press doesn't take the focus, so no focus ring can appear on the picture later. */}
      <button
        type="button"
        className="face"
        aria-label="Poke the portrait"
        onMouseDown={(event) => event.preventDefault()}
        onClick={startle}
      />
    </div>
  )
}
