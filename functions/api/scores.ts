// Runs on Cloudflare at /api/scores and keeps the leaderboard of the minigame.
//   GET   starts a round and answers with its number.
//   POST  ends a round: saves the score and answers with the leaderboard.
// Each player has one row, with their latest name and their best score.
import { isGoodName, tidyName } from '../../src/playerName'

const SHOWN = 5
const DAY = 24 * 60 * 60 * 1000

// The part of Cloudflare's database that this file uses.
type Statement = {
  bind(...values: (string | number)[]): Statement
  first<Row>(): Promise<Row | null>
  all<Row>(): Promise<{ results: Row[] }>
  run(): Promise<unknown>
}
type Context = { request: Request; env: { DB: { prepare(sql: string): Statement } } }
type Row = { player: string; name: string; score: number }

const ID = /^[0-9a-f-]{36}$/
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

// The most points the game can give in this many seconds, with a little to spare.
const mostPoints = (seconds: number) => 8 + seconds * 6

export async function onRequestGet({ env }: Context) {
  try {
    const now = Date.now()
    const round = crypto.randomUUID()
    await env.DB.prepare('DELETE FROM rounds WHERE at < ?').bind(now - DAY).run()
    await env.DB.prepare('INSERT INTO rounds (id, at) VALUES (?, ?)').bind(round, now).run()
    return answer({ round })
  } catch {
    return answer({ error: 'The leaderboard is not available' }, 503)
  }
}

export async function onRequestPost({ request, env }: Context) {
  const sent = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const player = String(sent?.player ?? '')
  const round = String(sent?.round ?? '')
  const name = tidyName(String(sent?.name ?? ''))
  const score = Number(sent?.score)
  if (!ID.test(player) || !isGoodName(name) || !Number.isInteger(score) || score < 0) {
    return answer({ error: 'That is not a score' }, 400)
  }

  try {
    const now = Date.now()
    // A round counts once, and only with as many points as its time allows.
    const started = ID.test(round)
      ? await env.DB.prepare('DELETE FROM rounds WHERE id = ? RETURNING at').bind(round).first<{ at: number }>()
      : null
    if (started && score > 0 && score <= mostPoints((now - started.at) / 1000)) {
      await env.DB.prepare(
        `INSERT INTO scores (player, name, score, at) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT (player) DO UPDATE SET
           name = excluded.name,
           at = CASE WHEN excluded.score > score THEN excluded.at ELSE at END,
           score = MAX(score, excluded.score)`,
      )
        .bind(player, name, score, now)
        .run()
    }

    const { results } = await env.DB.prepare('SELECT player, name, score FROM scores ORDER BY score DESC, at LIMIT ?')
      .bind(SHOWN)
      .all<Row>()
    const board = results.map((row, i) => ({ place: i + 1, name: row.name, score: row.score, you: row.player === player }))
    // Below the ones shown, the player still sees their own place.
    if (!board.some((row) => row.you)) {
      const own = await env.DB.prepare(
        `SELECT name, score, (SELECT COUNT(*) FROM scores b WHERE b.score > a.score OR (b.score = a.score AND b.at < a.at)) + 1 AS place
         FROM scores a WHERE player = ?`,
      )
        .bind(player)
        .first<{ name: string; score: number; place: number }>()
      if (own) board.push({ ...own, you: true })
    }
    return answer({ board })
  } catch {
    return answer({ error: 'The leaderboard is not available' }, 503)
  }
}
