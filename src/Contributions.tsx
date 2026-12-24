import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'

type Day = [date: string, level: number, count: number]
type Calendar = { user: string; total: number; days: Day[] }

const REFRESH = 2 * 60 * 1000
const TILE = 4 // Pixels along one side of a day.
const STEP = TILE + 1 // One more for the gap.

// How strong the pixels of a day are, in percent, for GitHub's levels 0 to 4.
// Each pixel gets one of the three, which gives the tiles their texture.
const TONES = [
  [7, 11, 15],
  [27, 35, 44],
  [46, 56, 67],
  [68, 79, 90],
  [88, 96, 100],
]

const label = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { timeZone: 'UTC', ...options })

const plural = (count: number) => `${count || 'No'} contribution${count === 1 ? '' : 's'}`

const long = (date: string) => label(date, { month: 'long', day: 'numeric' })

const square = (x: number, y: number, size: number) => `M${x} ${y}h${size}v${size}h-${size}z`

// GitHub starts its calendar on a Sunday, so every seven days are one column.
const spot = (index: number) => ({ x: Math.floor(index / 7) * STEP, y: (index % 7) * STEP })

// One path per tone. The texture is mixed from the position, so it never changes.
function draw(days: Day[]) {
  const paths = new Map<number, string>()
  days.forEach(([, level], index) => {
    const { x, y } = spot(index)
    for (let at = 0; at < TILE * TILE; at++) {
      const mix = Math.abs(Math.sin((index * 16 + at + 1) * 12.9898) * 43758.5453) % 1
      const tone = TONES[level][Math.floor(mix * 3)]
      const pixel = square(x + (at % TILE), y + Math.floor(at / TILE), 1)
      paths.set(tone, (paths.get(tone) ?? '') + pixel)
    }
  })
  return [...paths]
}

// The last year on GitHub in pixels, one tile per day. It updates itself while the
// page is open, and stays hidden if GitHub can't be reached.
export default function Contributions() {
  const [calendar, setCalendar] = useState<Calendar>()
  const [picked, setPicked] = useState<number>()
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function load() {
      if (document.hidden) return
      try {
        const answer = await fetch('/api/contributions')
        if (answer.ok) setCalendar(await answer.json())
      } catch {
        // Keep what is already shown.
      }
    }
    void load()
    const timer = setInterval(load, REFRESH)
    document.addEventListener('visibilitychange', load)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [])

  // Small screens start at the newest weeks.
  const loaded = Boolean(calendar)
  useEffect(() => {
    if (loaded) scroller.current!.scrollLeft = scroller.current!.scrollWidth
  }, [loaded])

  const days = calendar?.days ?? []
  const paths = useMemo(() => draw(calendar?.days ?? []), [calendar])
  const columns = Math.ceil(days.length / 7)
  const width = columns * STEP - 1
  const height = 7 * STEP - 1
  const day = picked === undefined ? undefined : days[picked]
  const mark = picked === undefined ? undefined : spot(picked)

  // Like on GitHub, a month is named above the first week that starts in it.
  const sundays = days.filter((_, index) => index % 7 === 0).map(([date]) => date)
  const months = sundays
    .map((date, column) => ({ name: label(date, { month: 'short' }), column }))
    .filter(({ name, column }) => column === 0 || name !== label(sundays[column - 1], { month: 'short' }))
    .filter(({ column }, i, all) => !all[i + 1] || all[i + 1].column - column > 1)
  const busiest = days.reduce<Day | undefined>((top, day) => (top && top[2] >= day[2] ? top : day), undefined)
  const latest = days.findLast((day) => day[2] > 0)

  function pick(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const column = Math.floor(((event.clientX - box.left) / box.width) * columns)
    const row = Math.floor(((event.clientY - box.top) / box.height) * 7)
    const index = column * 7 + row
    setPicked(index >= 0 && row < 7 && index < days.length ? index : undefined)
  }

  return (
    <section id="contributions" hidden={!calendar}>
      <h2>GitHub Contributions</h2>
      {calendar && (
        <>
          <div className="calendar">
            <p className="calendar-note">
              {day
                ? `${plural(day[2])} on ${label(day[0], { month: 'long', day: 'numeric', year: 'numeric' })}`
                : 'Each tile is one day.'}
            </p>
            <div className="calendar-scroll" ref={scroller}>
              <div className="calendar-grid">
                <div className="months" aria-hidden="true">
                  {months.map(({ name, column }) => (
                    <span key={column} style={{ left: `${((column * STEP) / width) * 100}%` }}>
                      {name}
                    </span>
                  ))}
                </div>
                <div className="weekdays" aria-hidden="true">
                  {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((name, i) => (
                    <span key={i}>{name}</span>
                  ))}
                </div>
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  shapeRendering="crispEdges"
                  role="img"
                  aria-label={`${plural(calendar.total)} on GitHub in the last year`}
                  onPointerMove={pick}
                  onPointerDown={pick}
                  onPointerLeave={() => setPicked(undefined)}
                >
                  {mark && <path d={square(mark.x - 1, mark.y - 1, TILE + 2)} />}
                  {paths.map(([tone, d]) => (
                    <path key={tone} d={d} style={{ '--tone': `${tone}%` } as CSSProperties} />
                  ))}
                </svg>
              </div>
            </div>
          </div>
          <ul className="facts">
            <li>
              <span className="title">{plural(calendar.total)}</span>
              <span className="soft">In the last year</span>
            </li>
            {busiest && latest && (
              <>
                <li>
                  <span className="title">{long(busiest[0])}</span>
                  <span className="soft">Busiest day, {busiest[2]}</span>
                </li>
                <li>
                  <span className="title">{long(latest[0])}</span>
                  <span className="soft">Latest activity</span>
                </li>
              </>
            )}
          </ul>
        </>
      )}
    </section>
  )
}
