// The player's name and scores. The name stays on the device, and the
// server in functions/api/scores.ts keeps the leaderboard.
import { isGoodName, tidyName } from './playerName'

export type Place = { place: number; name: string; score: number; you: boolean }

// Storage can be blocked. Things are then remembered until the page closes.
const memory = new Map<string, string>()

export function read(key: string) {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? ''
  } catch {
    return memory.get(key) ?? ''
  }
}

export function keep(key: string, value: string) {
  memory.set(key, value)
  try {
    localStorage.setItem(key, value)
  } catch {
    // Kept in memory above.
  }
}

export function readName() {
  const name = tidyName(read('player-name'))
  return isGoodName(name) ? name : ''
}

// A random number for this browser, so a player keeps one place on the board.
function playerId() {
  const id = read('player') || crypto.randomUUID()
  keep('player', id)
  return id
}

// Another player already has the name.
export class NameTaken extends Error {}

async function ask<Answer>(method = 'GET', body?: object, patience = 8000): Promise<Answer> {
  const response = await fetch('/api/scores', {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(patience),
  })
  if (response.status === 409) throw new NameTaken()
  if (!response.ok) throw new Error('No leaderboard')
  return response.json()
}

// Reserves a name. If the leaderboard can't be reached the game goes on, and the
// name is checked again with the score.
export const isFree = (name: string) =>
  ask('PUT', { player: playerId(), name }, 4000).then(
    () => true,
    (error) => !(error instanceof NameTaken),
  )

// Called when a round starts. The game never waits for it.
export const startRound = () =>
  ask<{ round: string }>().then(
    ({ round }) => round,
    () => '',
  )

// Called when a round ends. Saves the score and brings back the leaderboard.
export async function endRound(started: Promise<string>, name: string, score: number) {
  const { board } = await ask<{ board: Place[] }>('POST', { round: await started, player: playerId(), name, score })
  return board
}
