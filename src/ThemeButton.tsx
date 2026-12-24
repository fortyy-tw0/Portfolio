import type { MouseEvent } from 'react'
import { sky } from './sky'

type Props = {
  theme: 'light' | 'dark'
  onToggle: (event: MouseEvent<HTMLButtonElement>) => void
}

// Shows the moon in dark mode and the sun in light mode.
export default function ThemeButton({ theme, onToggle }: Props) {
  return (
    <button
      type="button"
      className="theme"
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={onToggle}
    >
      <svg viewBox="0 0 22 22" shapeRendering="crispEdges" aria-hidden="true">
        <path className="theme-edge" d={sky.edge} />
        <path className="theme-fill" d={sky.fill} />
        {theme === 'dark' ? (
          <g key="moon" className="theme-icon">
            <path d={sky.moon} />
            <path className="theme-dim" d={sky.shade} />
            <path className="theme-stars" d={sky.stars} />
          </g>
        ) : (
          <g key="sun" className="theme-icon">
            <path d={sky.sun} />
            <path className="theme-rays" d={sky.rays} />
          </g>
        )}
      </svg>
    </button>
  )
}
