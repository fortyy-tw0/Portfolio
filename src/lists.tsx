import type { ReactNode } from 'react'
import type { Item } from './content'
import { title } from './looks'

export function Heading({ children }: { children: ReactNode }) {
  return <h2 className="enter-up mb-3.5 text-heading leading-[1.2] font-medium tracking-[-0.02em]">{children}</h2>
}

const steps = 'nth-1:[--step:1] nth-2:[--step:2] nth-3:[--step:3]'

// Three short facts beside each other, or below each other on a phone. An open list has no last line.
export function Facts({ items, open }: { items: Item[]; open?: boolean }) {
  return (
    <ul className={`grid grid-cols-3 border-t border-line max-sm:grid-cols-1 ${open ? 'mt-6' : ''}`}>
      {items.map((item) => (
        <li
          key={item.title}
          className={`enter-up flex border-b border-line max-sm:items-baseline max-sm:justify-between max-sm:gap-4 max-sm:py-3.5 sm:flex-col sm:py-4.5 sm:pr-5 sm:not-first:border-l sm:not-first:pl-6 ${steps} ${open ? 'last:border-b-0 sm:border-b-0' : ''}`}
        >
          <span className={title}>{item.title}</span>
          <span className="text-soft">{item.note}</span>
        </li>
      ))}
    </ul>
  )
}

const row = `enter-up grid min-h-16.5 content-center items-baseline gap-x-6 border-t border-line py-2.75 ${steps}`

// A table with a line between its rows. An open one has no last line.
export function Rows({ items, open }: { items: Item[]; open?: boolean }) {
  return (
    <ul className={open ? undefined : 'border-b border-line'}>
      {items.map((item) => (
        <li key={item.title} className={`${row} grid-cols-[236px_minmax(0,1fr)_auto] max-sm:grid-cols-[minmax(0,1fr)_auto]`}>
          <h3 className={title}>{item.title}</h3>
          <p className="text-soft max-sm:col-span-2 max-sm:row-start-2">{item.note}</p>
          {item.team && <p className="text-soft max-sm:col-span-2 max-sm:row-start-3">{item.team}</p>}
        </li>
      ))}
    </ul>
  )
}

type Job = { year: string; role: string; place: string }

export function Jobs({ items }: { items: Job[] }) {
  return (
    <ul className="border-b border-line">
      {items.map((job) => (
        <li
          key={job.role + job.place}
          className={`${row} grid-cols-[72px_minmax(0,1fr)_auto] max-sm:grid-cols-[56px_minmax(0,1fr)]`}
        >
          <span className="text-soft">{job.year}</span>
          <h3 className={title}>{job.role}</h3>
          <p className="text-soft max-sm:col-start-2 max-sm:row-start-2">{job.place}</p>
        </li>
      ))}
    </ul>
  )
}
