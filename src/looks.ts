// Tailwind classes that more than one component uses.
export const title = 'text-body leading-[1.35] font-medium'

// The first screen of a page. Its parts enter one after another.
export const intro =
  '*:enter-up *:nth-2:[--step:1] *:nth-3:[--step:2] *:nth-4:[--step:3] *:nth-[n+5]:[--step:4]'

export const name =
  'text-display leading-[0.98] font-semibold tracking-[-0.04em] max-sm:text-[length:min(var(--text-display),calc((100vw-48px)/9.05))]'

// Text beside a round icon.
export const more = 'group flex w-fit cursor-pointer items-center gap-3.5 font-medium'

export const underlined = 'underline underline-offset-4'

// The first letter of a project without a logo.
export const initial = 'grid flex-none place-items-center bg-[#3f3f3f] text-heading font-medium text-white'
