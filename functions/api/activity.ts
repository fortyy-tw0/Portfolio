// Runs on Cloudflare at /api/activity.
// Reads the public contribution calendars from GitHub, one for each active year,
// and returns them as JSON, so the site needs no GitHub token. Answers are kept
// for one minute.
const USER = 'fortyy-tw0'
const FIRST_YEAR = 2026
const KEEP = 60

type Day = [date: string, level: number, count: number]

const attribute = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

export function readCalendar(html: string) {
  const counts = new Map<string, number>()
  for (const [, tag, text] of html.matchAll(/<tool-tip([^>]*)>([^<]*)/g)) {
    const id = attribute(tag, 'for')
    if (id) counts.set(id, parseInt(text.trim().replace(/,/g, ''), 10) || 0)
  }
  const days: Day[] = []
  for (const [tag] of html.matchAll(/<td[^>]*\sdata-date="[^>]*>/g)) {
    const date = attribute(tag, 'data-date')!
    const level = Number(attribute(tag, 'data-level') ?? 0)
    days.push([date, level, counts.get(attribute(tag, 'id') ?? '') ?? 0])
  }
  return days.sort(([a], [b]) => a.localeCompare(b))
}

async function readYear(year: number, current: boolean) {
  // Without dates GitHub answers with the last 12 months, which hold all of this year so far.
  const dates = current ? '' : `?tab=overview&from=${year}-12-01&to=${year}-12-31`
  const page = await fetch(`https://github.com/users/${USER}/contributions${dates}`, {
    headers: { 'User-Agent': 'agathaatienza.com', 'Accept-Language': 'en' },
    cf: { cacheTtl: KEEP, cacheEverything: true },
  } as RequestInit)
  if (!page.ok) throw new Error('No calendar')
  const days = readCalendar(await page.text()).filter(([date]) => date.startsWith(`${year}-`))
  return { year, total: days.reduce((sum, day) => sum + day[2], 0), days }
}

export async function onRequestGet() {
  try {
    const now = new Date().getUTCFullYear()
    const years = Array.from({ length: now - FIRST_YEAR + 1 }, (_, i) => now - i)
    const calendars = await Promise.all(years.map((year) => readYear(year, year === now)))
    const active = calendars.filter(({ total }) => total > 0)
    if (!active.length) throw new Error('No calendar')
    return Response.json({ years: active }, { headers: { 'Cache-Control': `public, max-age=${KEEP}` } })
  } catch {
    return Response.json(
      { error: 'GitHub is not available' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
