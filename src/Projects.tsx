import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, TouchEvent } from 'react'
import { projects } from './content'
import type { Project } from './content'
import Bend from './Bend'
import { canBend } from './glass'
import { languageIcons } from './languages'
import { Heading } from './lists'
import { initial, title } from './looks'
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

const circle =
  'enter relative z-4 grid size-12 flex-none cursor-pointer place-items-center rounded-full border border-line bg-page hover:bg-ink hover:text-page active:scale-92 motion-reduce:transition-none max-sm:size-11 unseen:opacity-0'

const card =
  'relative isolate col-start-1 row-start-1 flex flex-col gap-5 glass-rim rounded-[20px] p-6.5 shadow-(--glass-shadow) [transition:transform_0.6s_cubic-bezier(0.3,1.25,0.5,1),opacity_0.4s] *:transition-opacity *:duration-400 motion-reduce:transition-none motion-reduce:*:transition-none max-sm:gap-4 max-sm:p-5 solid:bg-page solid:bg-none solid:[backdrop-filter:none] unseen:transform-[translateY(60px)_scale(0.9)] unseen:opacity-0'

const aside = 'cursor-pointer bg-glass-side *:pointer-events-none *:opacity-50'

// The cards start as one pile and fan open. The light on the front one follows the cursor.
const places = {
  front:
    'z-3 bg-glass bg-[radial-gradient(260px_circle_at_var(--light-x,18%)_var(--light-y,0%),rgb(255_255_255/var(--shine)),transparent)]',
  left: `z-2 transform-[translate(-46%,14px)_rotate(-14deg)_scale(0.92)] ${aside}`,
  right: `z-2 transform-[translate(46%,14px)_rotate(14deg)_scale(0.92)] ${aside}`,
  behind: `z-1 transform-[scale(0.8)] opacity-0 ${aside}`,
}

const logo = 'size-15 rounded-[14px] max-sm:size-12 max-sm:rounded-[11px]'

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
      <Heading>Projects</Heading>
      <div
        // The part before it is a soft light behind the cards, so the glass has something to show.
        className="relative left-1/2 flex w-[min(1000px,100vw-48px)] -translate-x-1/2 touch-pan-y items-center justify-between pt-9 pb-11 before:pointer-events-none before:absolute before:inset-x-0 before:-inset-y-7.5 before:-z-1 before:[background:radial-gradient(closest-side,var(--color-glow),transparent)_14%_20%/46%_80%_no-repeat,radial-gradient(closest-side,var(--color-glow),transparent)_88%_90%/48%_84%_no-repeat] max-sm:w-[calc(100vw-24px)] max-sm:pt-6 max-sm:pb-8"
        role="group"
        aria-label="Project cards"
        onKeyDown={onKeyDown}
        onPointerMove={shine}
        onTouchStart={(event) => (touchX.current = event.touches[0].clientX)}
        onTouchEnd={onTouchEnd}
      >
        <button type="button" className={circle} aria-label="Back" onClick={() => move(-1)}>
          <Chevron d="m14.5 6-6 6 6 6" />
        </button>

        {size && <Bend id="bend" size={size} />}
        <ul className="grid w-100 flex-none max-sm:w-[calc(100%-104px)]" ref={list}>
          {projects.map((project, index) => {
            const place = placeOf(index, current)
            const front = place === 'front'
            return (
              <li
                key={project.name}
                className={`${card} ${places[place]} ${front ? (size ? '[backdrop-filter:blur(5px)_url(#bend)]' : 'backdrop-blur-[7px]') : ''}`}
                data-press-sound={front ? undefined : ''}
                aria-hidden={!front}
                onClick={front ? undefined : () => setCurrent(index)}
              >
                <p className="self-start rounded-full bg-ink px-3 py-0.75 text-small text-page">{project.tag}</p>
                <div className="flex items-center gap-4">
                  {project.logo ? (
                    <img className={`flex-none ${logo}`} src={project.logo} alt="" width="60" height="60" />
                  ) : (
                    <span className={`${initial} ${logo}`} aria-hidden="true">
                      {project.name[0]}
                    </span>
                  )}
                  <h3 className={title}>{project.name}</h3>
                </div>
                <p className="max-w-[19em] text-balance text-soft">{project.summary}</p>
                <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Tech stack">
                  {project.languages.map((language) => (
                    <li key={language} className="flex items-center gap-1.75 text-small">
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path d={languageIcons[language]} fill="currentColor" />
                      </svg>
                      {language}
                    </li>
                  ))}
                </ul>
                <a
                  className="mt-auto grid min-h-12 place-items-center rounded-[10px] border border-glass-line bg-glass-button hover:border-ink"
                  data-press-sound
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

        <button type="button" className={circle} aria-label="Next" onClick={() => move(1)}>
          <Chevron d="m9.5 6 6 6-6 6" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {projects[current].name}, {current + 1} of {count}
      </p>
    </section>
  )
}
