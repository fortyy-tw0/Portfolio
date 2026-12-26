// The rules for a name on the leaderboard. The site and the server both use them.
export const LONGEST_NAME = 12

// Not for a page that everyone can see. Look-alike digits are read as letters. The first
// list is refused anywhere in a name. The second is part of real names, so only whole words count.
const RUDE = /fuck|bitch|cunt|nigg|fagg|hitler|vagina|pussy|porn|whore|putang|tangina|kantot|jakol|pekpek|pokpok|tarantado|kupal/
const RUDE_WORDS = /^(shit|nazi|rape|rapist|penis|dick|slut|puta|gago|gaga|bobo|tanga|ulol|titi|leche)$/

const LOOK_ALIKE: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' }

// Letters, digits, spaces and a few marks, with the extra spaces taken out.
export const tidyName = (name: string) =>
  name
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N} _.-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LONGEST_NAME)
    .trim()

// Two names with the same key count as the same name: "Agatha", "agatha" and "A. Gatha".
export const nameKey = (name: string) =>
  name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]/gu, '')

export function isGoodName(name: string) {
  if (!/[\p{L}\p{N}]/u.test(name)) return false
  const plain = name
    .normalize('NFD')
    .toLowerCase()
    .replace(/[013457]/g, (digit) => LOOK_ALIKE[digit])
    .replace(/[^a-z ]/g, '')
  const joined = plain.replaceAll(' ', '')
  return !RUDE.test(joined) && ![joined, ...plain.split(' ')].some((word) => RUDE_WORDS.test(word))
}
