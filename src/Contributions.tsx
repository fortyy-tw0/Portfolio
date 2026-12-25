import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent } from 'react'

type Day = [date: string, level: number, count: number]
type Year = { year: number; total: number; days: Day[] }

const REFRESH = 2 * 60 * 1000
// The same sizes as on GitHub.
const TILE = 10
const STEP = TILE + 3

const label = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { timeZone: 'UTC', ...options })

const plural = (count: number) => `${count || 'No'} contribution${count === 1 ? '' : 's'}`

const long = (date: string) => label(date, { month: 'long', day: 'numeric' })

// A column is one week that starts on a Sunday. The place of a day counts from
// the Sunday on or before January 1.
const spot = (place: number) => ({ x: Math.floor(place / 7) * STEP, y: (place % 7) * STEP })

const DAY = 24 * 60 * 60 * 1000

// Every day of a year, and how many days of its first week belong to the year before.
function layOut(year: number) {
  const start = Date.UTC(year, 0, 1)
  const length = (Date.UTC(year + 1, 0, 1) - start) / DAY
  const dates = Array.from({ length }, (_, i) => new Date(start + i * DAY).toISOString().slice(0, 10))
  const before = new Date(start).getUTCDay()
  return { dates, before, columns: Math.ceil((before + length) / 7) }
}

// One year on GitHub, one square per day, with a button for each active year.
// It updates itself while the page is open, and stays hidden if GitHub can't
// be reached.
export default function Contributions() {
  const [years, setYears] = useState<Year[]>()
  const [chosen, setChosen] = useState<number>()
  const [picked, setPicked] = useState<string>()
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function load() {
      if (document.hidden) return
      try {
        const answer = await fetch('/api/activity')
        if (answer.ok) setYears((await answer.json()).years)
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

  const calendar = years?.find(({ year }) => year === chosen) ?? years?.[0]
  const year = calendar?.year
  const days = calendar?.days ?? []
  const { dates, before, columns } = useMemo(() => layOut(year ?? 2026), [year])
  const width = columns * STEP - 3
  const height = 7 * STEP - 3

  const tiles = useMemo(() => {
    const levels = new Map(calendar?.days.map(([date, level]) => [date, level]))
    return dates.map((date, i) => (
      <rect key={date} {...spot(before + i)} width={TILE} height={TILE} rx="2" data-level={levels.get(date) ?? 0} />
    ))
  }, [calendar, dates, before])

  // The names of the months are as far apart as the months are long.
  const months = dates.flatMap((date, i) =>
    date.endsWith('-01') ? { name: label(date, { month: 'short' }), left: (i / 7) * STEP } : [],
  )
  const day = days.find(([date]) => date === picked)
  const busiest = days.reduce<Day | undefined>((top, day) => (top && top[2] >= day[2] ? top : day), undefined)
  const latest = days.findLast((day) => day[2] > 0)

  // Small screens start at the latest activity.
  const latestColumn = latest && Math.floor((before + dates.indexOf(latest[0])) / 7)
  useEffect(() => {
    if (latestColumn === undefined) return
    const box = scroller.current!
    const end = box.scrollWidth - ((columns - 1 - latestColumn) / columns) * box.scrollWidth
    box.scrollLeft = end - box.clientWidth
  }, [year, latestColumn, columns])

  function pick(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const column = Math.floor(((event.clientX - box.left) / box.width) * columns)
    const row = Math.floor(((event.clientY - box.top) / box.height) * 7)
    setPicked(row >= 0 && row < 7 ? dates[column * 7 + row - before] : undefined)
  }

  return (
    <section id="contributions" hidden={!calendar}>
      <div className="calendar-head">
        <h2>GitHub Contributions</h2>
        <div className="years" role="group" aria-label="Year">
          {years?.map((option) => (
            <button
              key={option.year}
              type="button"
              aria-pressed={option.year === year}
              onClick={() => {
                setChosen(option.year)
                setPicked(undefined)
              }}
            >
              {option.year}
            </button>
          ))}
        </div>
      </div>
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
                  {months.map(({ name, left }) => (
                    <span key={name} style={{ left: `${(left / width) * 100}%` }}>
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
                  aria-label={`${plural(calendar.total)} on GitHub in ${year}`}
                  onPointerMove={pick}
                  onPointerDown={pick}
                  // Lifting a finger also counts as leaving, so a tapped day stays picked.
                  onPointerLeave={(event) => event.pointerType === 'mouse' && setPicked(undefined)}
                >
                  {tiles}
                  {day && (
                    <rect className="ring" {...spot(before + dates.indexOf(day[0]))} width={TILE} height={TILE} rx="2" />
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
              <span className="soft">In {year}</span>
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
