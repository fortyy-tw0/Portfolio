import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, TouchEvent } from 'react'
import { projects } from './content'
import type { Project } from './content'
import { bendMap, canBend } from './glass'
import { languageIcons } from './languages'
import { addressOf, follow } from './pages'

const count = projects.length

// Where a card sits: 0 is the front, -1 the left, 1 the right. The rest wait behind.
function placeOf(index: number, current: number) {
  const steps = (index - current + count) % count
  if (steps === 0) return 'front'
  if (steps === 1) return 'right'
  if (steps === count - 1) return 'left'
  return 'behind'
}

function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// The filter that bends what is behind the front card. All cards share one size.
function Bend({ size: [width, height] }: { size: [number, number] }) {
  const map = useMemo(() => bendMap(width, height), [width, height])
  return (
    <svg className="hidden" aria-hidden="true">
      <filter
        id="bend"
        x="0"
        y="0"
        width={width}
        height={height}
        filterUnits="userSpaceOnUse"
        colorInterpolationFilters="sRGB"
      >
        <feImage href={map} x="0" y="0" width={width} height={height} result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="130" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}

// Coming back from a project's page, its card is in front again.
let last = 0

export default function Projects({ onOpen }: { onOpen: (project: Project) => void }) {
  const [current, setCurrent] = useState(last)
  const touchX = useRef<number | null>(null)
  const list = useRef<HTMLUListElement>(null)
  const [size, setSize] = useState<[number, number]>()

  useEffect(() => {
    if (!canBend) return
    const card = list.current!.firstElementChild as HTMLElement
    const sizes = new ResizeObserver(() => setSize([card.offsetWidth, card.offsetHeight]))
    sizes.observe(card)
    return () => sizes.disconnect()
  }, [])

  // The highlight on the glass follows the cursor.
  function shine(event: PointerEvent) {
    const box = list.current!.getBoundingClientRect()
    list.current!.style.setProperty('--light-x', `${event.clientX - box.left}px`)
    list.current!.style.setProperty('--light-y', `${event.clientY - box.top}px`)
  }

  const move = (step: number) => setCurrent((now) => (now + step + count) % count)

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowRight') move(1)
    if (event.key === 'ArrowLeft') move(-1)
  }

  function onTouchEnd(event: TouchEvent) {
    if (touchX.current === null) return
    const distance = event.changedTouches[0].clientX - touchX.current
    touchX.current = null
    if (Math.abs(distance) > 40) move(distance < 0 ? 1 : -1)
  }

  return (
    <section id="projects">
      <h2>Projects</h2>
      <div
        className="fan"
        role="group"
        aria-label="Project cards"
        onKeyDown={onKeyDown}
        onPointerMove={shine}
        onTouchStart={(event) => (touchX.current = event.touches[0].clientX)}
        onTouchEnd={onTouchEnd}
      >
        <button type="button" className="circle" aria-label="Back" onClick={() => move(-1)}>
          <Chevron d="m14.5 6-6 6 6 6" />
        </button>

        {size && <Bend size={size} />}
        <ul ref={list} data-bends={size ? '' : undefined}>
          {projects.map((project, index) => {
            const place = placeOf(index, current)
            const front = place === 'front'
            return (
              <li
                key={project.name}
                className="card"
                data-place={place}
                aria-hidden={!front}
                onClick={front ? undefined : () => setCurrent(index)}
              >
                <p className="tag">{project.tag}</p>
                <div className="heading">
                  {project.logo ? (
                    <img src={project.logo} alt="" width="60" height="60" />
                  ) : (
                    <span className="initial" aria-hidden="true">
                      {project.name[0]}
                    </span>
                  )}
                  <h3 className="title">{project.name}</h3>
                </div>
                <p className="summary">{project.summary}</p>
                <ul className="languages" aria-label="Tech stack">
                  {project.languages.map((language) => (
                    <li key={language}>
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path d={languageIcons[language]} fill="currentColor" />
                      </svg>
                      {language}
                    </li>
                  ))}
                </ul>
                <a
                  className="action"
                  href={addressOf(project)}
                  aria-label={`See more about ${project.name}`}
                  tabIndex={front ? undefined : -1}
                  onClick={follow(() => {
                    last = index
                    onOpen(project)
                  })}
                >
                  See more
                </a>
              </li>
            )
          })}
        </ul>

        <button type="button" className="circle" aria-label="Next" onClick={() => move(1)}>
          <Chevron d="m9.5 6 6 6-6 6" />
        </button>
      </div>
      <p className="hidden" aria-live="polite">
        {projects[current].name}, {current + 1} of {count}
      </p>
    </section>
  )
}
