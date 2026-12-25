// True from the first to the last day of a season, by the visitor's own calendar.
export function isSeason({ from, until }: { from: number[]; until: number[] }, date = new Date()) {
  const day = (date.getMonth() + 1) * 100 + date.getDate()
  return day >= from[0] * 100 + from[1] && day <= until[0] * 100 + until[1]
}
