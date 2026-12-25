// Runs on Cloudflare at /api/activity.
// Reads the public contribution calendar from GitHub and returns this year of it as
// JSON, so the site needs no GitHub token. Answers are kept for one minute.
const USER = 'fortyy-tw0'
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

export async function onRequestGet() {
  try {
    const page = await fetch(`https://github.com/users/${USER}/contributions`, {
      headers: { 'User-Agent': 'agathaatienza.com', 'Accept-Language': 'en' },
      cf: { cacheTtl: KEEP, cacheEverything: true },
    } as RequestInit)
    const lastYear = page.ok ? readCalendar(await page.text()) : []
    // GitHub answers with the last 12 months. Keep the year of the latest activity.
    const latest = lastYear.findLast((day) => day[2] > 0)
    if (!latest) throw new Error('No calendar')
    const year = Number(latest[0].slice(0, 4))
    const days = lastYear.filter(([date]) => date.startsWith(`${year}-`))
    const total = days.reduce((sum, day) => sum + day[2], 0)
    return Response.json({ year, total, days }, { headers: { 'Cache-Control': `public, max-age=${KEEP}` } })
  } catch {
    return Response.json(
      { error: 'GitHub is not available' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
