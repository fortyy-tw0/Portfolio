import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent } from 'react'

type Day = [date: string, level: number, count: number]
type Calendar = { user: string; total: number; days: Day[] }

const REFRESH = 2 * 60 * 1000
// The same sizes as on GitHub.
const TILE = 10
const STEP = TILE + 3

const label = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { timeZone: 'UTC', ...options })

const plural = (count: number) => `${count || 'No'} contribution${count === 1 ? '' : 's'}`

const long = (date: string) => label(date, { month: 'long', day: 'numeric' })

// GitHub starts its calendar on a Sunday, so every seven days are one column.
const spot = (index: number) => ({ x: Math.floor(index / 7) * STEP, y: (index % 7) * STEP })

// The last year on GitHub, one square per day. It updates itself while the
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
  const tiles = useMemo(
    () =>
      calendar?.days.map(([date, level], index) => (
        <rect key={date} {...spot(index)} width={TILE} height={TILE} rx="2" data-level={level} />
      )),
    [calendar],
  )
  const columns = Math.ceil(days.length / 7)
  const width = columns * STEP - 3
  const height = 7 * STEP - 3
  const day = picked === undefined ? undefined : days[picked]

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
                : 'Each square is one day.'}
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
                  role="img"
                  aria-label={`${plural(calendar.total)} on GitHub in the last year`}
                  onPointerMove={pick}
                  onPointerDown={pick}
                  onPointerLeave={() => setPicked(undefined)}
                >
                  {tiles}
                  {picked !== undefined && (
                    <rect className="ring" {...spot(picked)} width={TILE} height={TILE} rx="2" />
                  )}
                </svg>
              </div>
            </div>
            <div className="legend" aria-hidden="true">
              Less
              <svg viewBox={`0 0 ${5 * STEP - 3} ${TILE}`}>
                {[0, 1, 2, 3, 4].map((level) => (
                  <rect key={level} x={level * STEP} width={TILE} height={TILE} rx="2" data-level={level} />
                ))}
              </svg>
              More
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
