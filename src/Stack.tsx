import { useState } from 'react'
import { stack } from './content'

const half = Math.ceil(stack.length / 2)
const rows = [stack.slice(0, half), stack.slice(half)]

// Two rows that glide past in opposite directions. Each list is there twice, so
// the second copy follows the first with no gap. A click or a tap stops them.
export function Stack() {
  const [paused, setPaused] = useState(false)

  return (
    <div className="stack" data-paused={paused || undefined} onClick={() => setPaused(!paused)}>
      {rows.map((tools) => (
        <div className="track" key={tools[0]}>
          {[false, true].map((copy) => (
            <ul key={String(copy)} aria-hidden={copy}>
              {tools.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
          ))}
        </div>
      ))}
    </div>
  )
}
