import { useEffect, useRef, useState } from 'react'

type Day = [date: string, level: number, count: number]
type Calendar = { user: string; total: number; days: Day[] }

const REFRESH = 2 * 60 * 1000

const label = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { timeZone: 'UTC', ...options })

const plural = (count: number) => `${count || 'No'} contribution${count === 1 ? '' : 's'}`

// The GitHub calendar for the last year. It updates itself while the page is open,
// and stays hidden if GitHub can't be reached.
export default function Contributions() {
  const [calendar, setCalendar] = useState<Calendar>()
  const [picked, setPicked] = useState<Day>()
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
  const offset = days.length ? new Date(`${days[0][0]}T00:00:00Z`).getUTCDay() : 0
  const column = (index: number) => Math.floor((index + offset) / 7) + 2

  // Like on GitHub, a month is named above the first week that starts in it.
  const months = days
    .map(([date], index) => ({ date, index }))
    .filter(({ index }) => index === 0 || (index + offset) % 7 === 0)
    .filter(({ date }, i, weeks) => date.slice(0, 7) !== weeks[i - 1]?.date.slice(0, 7))
    .map(({ date, index }) => ({ name: label(date, { month: 'short' }), column: column(index) }))
    .filter((month, i, all) => !all[i + 1] || all[i + 1].column - month.column > 1)

  return (
    <section id="contributions" hidden={!loaded}>
      <h2>GitHub Contributions</h2>
      <div className="calendar-box" ref={scroller} tabIndex={0} aria-label="Contribution calendar">
        <div
          className="calendar"
          role="img"
          aria-label={calendar && `${plural(calendar.total)} on GitHub in the last year`}
          onPointerLeave={() => setPicked(undefined)}
        >
          {months.map((month) => (
            <span key={month.column} className="month" style={{ gridColumn: month.column }}>
              {month.name}
            </span>
          ))}
          {['Mon', 'Wed', 'Fri'].map((name, i) => (
            <span key={name} className="weekday" style={{ gridRow: i * 2 + 3 }}>
              {name}
            </span>
          ))}
          {days.map((day, index) => (
            <i
              key={day[0]}
              data-level={day[1]}
              style={{ gridColumn: column(index), gridRow: ((index + offset) % 7) + 2 }}
              onPointerEnter={() => setPicked(day)}
            />
          ))}
        </div>
      </div>
      {calendar && (
        <p className="calendar-note">
          <span>
            {picked
              ? `${plural(picked[2])} on ${label(picked[0], { month: 'long', day: 'numeric', year: 'numeric' })}`
              : `${plural(calendar.total)} in the last year`}
          </span>
          <a href={`https://github.com/${calendar.user}`}>@{calendar.user}</a>
        </p>
      )}
    </section>
  )
}
