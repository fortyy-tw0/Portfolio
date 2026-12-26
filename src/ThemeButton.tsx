import type { MouseEvent } from 'react'
import { sky } from './sky'

type Props = {
  theme: 'light' | 'dark'
  onToggle: (event: MouseEvent<HTMLButtonElement>) => void
}

const icon = 'animate-rise fill-current motion-reduce:animate-none'
const twinkle = 'animate-twinkle motion-reduce:animate-none'

// Shows the moon in dark mode and the sun in light mode.
export default function ThemeButton({ theme, onToggle }: Props) {
  return (
    <button
      type="button"
      // The area before it makes the small button easier to tap.
      className="group fixed right-4 bottom-4 z-5 grid size-8 cursor-pointer place-items-center text-soft before:absolute before:-inset-1.5 hover:text-ink"
      data-own-sound
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={onToggle}
    >
      <svg
        className="overflow-hidden group-active:translate-y-0.5"
        viewBox="0 0 10 10"
        width="20"
        height="20"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {theme === 'dark' ? (
          <g key="moon" className={icon}>
            <path d={sky.moon} />
            <path className={twinkle} d={sky.stars} />
          </g>
        ) : (
          <g key="sun" className={icon}>
            <path d={sky.sun} />
            <path className={twinkle} d={sky.rays} />
          </g>
        )}
      </svg>
    </button>
  )
}
