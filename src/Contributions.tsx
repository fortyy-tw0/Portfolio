import { useEffect, useState } from 'react'
import type { PointerEvent } from 'react'

type Day = [date: string, level: number, count: number]
type Calendar = { user: string; total: number; days: Day[] }

const REFRESH = 2 * 60 * 1000
const TALLEST = 8 // Squares in the highest column.
const UNITS = [1, 2, 3, 5, 10, 15, 20, 25, 50, 100]

const label = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { timeZone: 'UTC', ...options })

const plural = (count: number) => `${count || 'No'} contribution${count === 1 ? '' : 's'}`

const short = (date: string) => label(date, { month: 'short', day: 'numeric' })
const long = (date: string) => label(date, { month: 'long', day: 'numeric' })

// GitHub starts its calendar on a Sunday, so every seven days are one week.
function toWeeks(days: Day[]) {
  const weeks = []
  for (let i = 0; i < days.length; i += 7) {
    const week = days.slice(i, i + 7)
    const month = label(week[0][0], { month: 'short' })
    weeks.push({
      from: week[0][0],
      until: week[week.length - 1][0],
      count: week.reduce((sum, day) => sum + day[2], 0),
      month: i > 0 && month !== label(days[i - 7][0], { month: 'short' }) ? month : '',
    })
  }
  return weeks
}

// The last year on GitHub as a pixel skyline, one column per week. It updates itself
// while the page is open, and stays hidden if GitHub can't be reached.
export default function Contributions() {
  const [calendar, setCalendar] = useState<Calendar>()
  const [picked, setPicked] = useState<number>()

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

  const days = calendar?.days ?? []
  const weeks = toWeeks(days)
  const most = Math.max(...weeks.map((week) => week.count))
  const unit = UNITS.find((size) => most / size <= TALLEST) ?? Math.ceil(most / TALLEST)
  const busiest = days.reduce<Day | undefined>((top, day) => (top && top[2] >= day[2] ? top : day), undefined)
  const latest = days.findLast((day) => day[2] > 0)
  const week = picked === undefined ? undefined : weeks[picked]

  function pick(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const index = Math.floor(((event.clientX - box.left) / box.width) * weeks.length)
    setPicked(Math.min(Math.max(index, 0), weeks.length - 1))
  }

  return (
    <section id="contributions" hidden={!calendar}>
      <h2>GitHub Contributions</h2>
      {calendar && (
        <>
          <div className="skyline-box">
            <p className="skyline-note">
              {week
                ? `${plural(week.count)}, ${short(week.from)} to ${short(week.until)}`
                : `Each square is ${unit > 1 ? 'up to ' : ''}${plural(unit)}.`}
            </p>
            <div
              className="skyline"
              role="img"
              aria-label={`${plural(calendar.total)} on GitHub in the last year`}
              onPointerMove={pick}
              onPointerDown={pick}
              onPointerLeave={() => setPicked(undefined)}
            >
              {weeks.map((each, index) => (
                <div key={each.from} className="week" data-picked={index === picked || undefined}>
                  {Array.from({ length: Math.ceil(each.count / unit) || 1 }, (_, i) => (
                    <i key={i} data-empty={each.count === 0 || undefined} />
                  ))}
                  {each.month && <span>{each.month}</span>}
                </div>
              ))}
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
