import type { ReactNode } from 'react'

// Points down.
export function Arrow({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 5v14m-6-6 6 6 6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// Points up and to the right, for links that leave the site.
export function OutArrow({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        d="M7 17 17 7M8 7h9v9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// The arrow after the text of a link. It moves when the link, a "group", is hovered.
export function LinkArrow() {
  return (
    <OutArrow className="ml-0.75 inline size-[1em] align-[-2px] transition-[translate] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
  )
}

// The circle around the icon of a "more" button. The class says where it moves on hover.
export function Round({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`grid size-12 place-items-center rounded-full bg-ink text-page transition-[translate] ${className}`}>
      {children}
    </span>
  )
}
