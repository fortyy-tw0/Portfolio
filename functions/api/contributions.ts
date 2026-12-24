// Runs on Cloudflare at /api/contributions.
// Reads the public contribution calendar from GitHub and returns it as JSON,
// so the site needs no GitHub token. Answers are kept for five minutes.
const USER = 'fortyy-tw0'
const KEEP = 300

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
  days.sort(([a], [b]) => a.localeCompare(b))
  return { user: USER, total: days.reduce((sum, day) => sum + day[2], 0), days }
}

export async function onRequestGet() {
  try {
    const page = await fetch(`https://github.com/users/${USER}/contributions`, {
      headers: { 'User-Agent': 'agathaatienza.com', 'Accept-Language': 'en' },
      cf: { cacheTtl: KEEP, cacheEverything: true },
    } as RequestInit)
    const calendar = page.ok ? readCalendar(await page.text()) : undefined
    if (!calendar?.days.length) throw new Error('No calendar')
    return Response.json(calendar, { headers: { 'Cache-Control': `public, max-age=${KEEP}` } })
  } catch {
    return Response.json(
      { error: 'GitHub is not available' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
