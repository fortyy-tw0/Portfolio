import { christmas } from './content'

// True from the first to the last day of the theme, by the visitor's own calendar.
export function isChristmas(date = new Date()) {
  const day = (date.getMonth() + 1) * 100 + date.getDate()
  return (
    day >= christmas.from[0] * 100 + christmas.from[1] && day <= christmas.until[0] * 100 + christmas.until[1]
  )
}
