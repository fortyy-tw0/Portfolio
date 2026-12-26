// Everything on the site comes from this file.

import kahangkitaLogo from './assets/projects/kahangkita-logo.webp'
import metromayaLogo from './assets/projects/metromaya-logo.webp'
import lastShiftLogo from './assets/projects/last-shift-logo.webp'
import sikloLogo from './assets/projects/siklo-logo.svg'

import type { Language } from './languages'

// The Christmas theme shows on these days, both included, every year (month, day).
export const christmas = { from: [12, 1], until: [12, 30] }

// The snow to play with, on the line above the contact section.
export const snowPile = { from: [12, 1], until: [12, 31] }

export type Item = { title: string; note: string; team?: string }

export type Project = {
  name: string
  slug: string // The end of its page's address: /projects/slug.
  summary: string
  logo?: string
  tag: string
  languages: Language[]
  site?: string
  // The rest is for its page.
  madeBy?: string // Shown beside the tag.
  siteNote?: string // Shown under the button to the site.
  about: string[]
  features?: Item[]
  builtWith: Item[]
}

export const profile = {
  name: 'Sofia Agatha Atienza',
  bio: 'i build web apps and games for fun.',
  email: 'atienzasofiaagatha@gmail.com',
  about: [
    'hi! 👋 i’m sofia agatha atienza, a full-stack developer based in Manila. i build websites and games, and i’m aiming to explore machine learning down the line.',
    'driven by a love for art and music, i enjoy turning whimsical ideas into code.',
  ],
  contact: 'have an idea? let’s make it happen.',
  facebook: 'https://www.facebook.com/fortytw0',
}

export const socials = [
  { label: 'GitHub', url: 'https://github.com/fortyy-tw0' },
  { label: 'LinkedIn', url: 'https://www.linkedin.com/in/sofia-agatha-atienza-a4a1003a3/' },
  { label: 'Instagram', url: 'https://www.instagram.com/_fortytw0/' },
]

export const facts: Item[] = [
  { title: 'PLM', note: 'BSCS, since 2025' },
  { title: 'Opulence', note: 'Part-time trader' },
  { title: 'GDG on Campus', note: 'Member, PLM' },
]

export const projects: Project[] = [
  {
    name: 'MetroMaya',
    slug: 'metromaya',
    summary: 'Business permit appointments for Metro Manila.',
    logo: metromayaLogo,
    tag: 'Course project',
    languages: ['Astro', 'TypeScript', 'PostgreSQL'],
    site: 'https://metro-maya.vercel.app',
    about: [
      'Most people find out what a business permit costs, and which documents to bring, only when they reach the counter. That often means more than one trip to city hall.',
      'MetroMaya puts the fees, inspections and requirements up front, then books a time slot at the right office, so one prepared visit is enough. Maya, a tree sparrow dressed as a mail carrier, guides you along the way.',
      'It was made for an Object-Oriented Programming course. It is not an official government site, and the fees are sample rates.',
    ],
    features: [
      { title: 'Fee estimator', note: 'Shows the estimated cost, the inspections and the documents to bring for each type of business.' },
      { title: 'Booking', note: 'Reserves an hourly slot on a weekday, up to three months ahead, with no account needed.' },
      { title: 'Tracking', note: 'Moves or cancels a booking with its reference number and a private access code.' },
      { title: 'All of Metro Manila', note: 'Covers 16 cities and the municipality of Pateros, with their real city hall addresses.' },
    ],
    builtWith: [
      { title: 'Framework', note: 'Astro, with TypeScript' },
      { title: 'Styling', note: 'CSS' },
      { title: 'Database', note: 'PostgreSQL on Supabase' },
      { title: 'Hosting', note: 'Vercel, as a web app that can be installed on a phone' },
    ],
  },
  {
    name: 'KahangKita',
    slug: 'kahangkita',
    summary: 'One stock count, synced to Shopee and TikTok Shop.',
    logo: kahangkitaLogo,
    tag: 'Course project',
    languages: ['Next.js', 'TypeScript', 'PostgreSQL'],
    site: 'https://kahangkita.vercel.app',
    about: [
      'A shop that sells the same items on Shopee and TikTok Shop has one shelf but two stock counts, and neither platform knows what the other has sold. Items run out unnoticed, and orders get cancelled.',
      'KahangKita keeps one count for every product and sends it to both shops. When an order, a delivery or a recount changes the stock, the new number goes out on its own.',
    ],
    features: [
      { title: 'One stock count', note: 'Each product has a single balance that can never go below zero.' },
      { title: 'Automatic sync', note: 'Sends every change to both shops, and tries again if a shop does not answer.' },
      { title: 'Stock history', note: 'Records who changed what, and when.' },
      { title: 'Roles', note: 'Owners, admins and staff each see and do only what their role allows.' },
      { title: 'Alerts', note: 'Warns the team on their phones when an item is low, sold out or oversold.' },
    ],
    builtWith: [
      { title: 'Framework', note: 'Next.js, with React and TypeScript' },
      { title: 'Styling', note: 'Tailwind CSS' },
      { title: 'Database', note: 'PostgreSQL on Supabase' },
      { title: 'Hosting', note: 'Vercel, as a web app that can be installed on a phone' },
    ],
  },
  {
    name: 'SikLo',
    slug: 'siklo',
    summary: 'A private menstrual cycle tracker that works offline.',
    logo: sikloLogo,
    tag: 'AppBuildersPH 2026',
    languages: ['React Native', 'TypeScript', 'SQLite'],
    site: 'https://siklo-ph.vercel.app',
    madeBy: 'Panyings and Girlies',
    siteNote: 'This is the web app version. The full app is coming soon.',
    about: [
      'Most cycle apps ask for an account, then keep your dates and symptoms on their servers. SikLo has no sign-up and no server holding your records. Everything you log stays on your own device.',
      'It is also honest about what it knows. It shows a range instead of one confident date, and it makes no estimate until it has three complete cycles to work from.',
      'The full app also has a local AI that answers questions about periods and reproductive health. It runs on the phone itself, so questions stay as private as the rest of the log.',
      'My team, Panyings and Girlies, made SikLo together and competed with it at the AppBuildersPH 2026 hackathon.',
      'SikLo is not a healthcare professional and does not diagnose anything.',
    ],
    features: [
      { title: 'Private by design', note: 'No account, no email and no password. One button deletes everything.' },
      { title: 'Daily log', note: 'Keeps periods, flow, mood, symptoms and temperature. Everything is optional.' },
      { title: 'Honest estimates', note: 'Gives a range for the next period, and says how sure it is and why.' },
      { title: 'Insights', note: 'Points out patterns worth bringing up at a check-up.' },
      { title: 'Works offline', note: 'Keeps working without a signal once it has loaded.' },
    ],
    builtWith: [
      { title: 'Framework', note: 'React Native and Expo with TypeScript, for iPhone and Android' },
      { title: 'Styling', note: 'CSS' },
      { title: 'Database', note: 'SQLite, on the phone itself' },
      { title: 'Local AI', note: 'Qwen3.5 with llama.rn, in the full app' },
      { title: 'Hosting', note: 'Vercel, as a web app that can be installed on a phone' },
      { title: 'Team', note: 'Panyings and Girlies' },
    ],
  },
  {
    name: 'The Last Shift',
    slug: 'the-last-shift',
    summary: 'A solo Roblox horror game about the Manila Film Center.',
    logo: lastShiftLogo,
    tag: 'In development',
    languages: ['Luau'],
    about: [
      'Based on a real accident, The Last Shift looks back to November 17, 1981, when scaffolding collapsed at the Manila Film Center while construction was being rushed for a film festival, and workers were killed. How many died is still disputed.',
      'In this solo horror game, you begin as a construction worker racing to finish the building on time. You then come to the present day as a paranormal investigator, looking into the rumors that have followed it ever since.',
      'My team, Panyings and Girlies, is making the game to showcase famous Filipino horror stories. It is still in development.',
    ],
    features: [
      { title: 'Two playable roles', note: 'Starts with a construction worker, then moves to a paranormal investigator.' },
      { title: 'Two time periods', note: 'Shows the Manila Film Center during its construction and in the present day.' },
      { title: 'Filipino horror', note: 'Draws on the well-known rumors about a real place in Manila.' },
      { title: 'Solo play', note: 'Made to be played alone.' },
    ],
    builtWith: [
      { title: 'Platform', note: 'Roblox' },
      { title: 'Language', note: 'Luau' },
      { title: 'Team', note: 'Panyings and Girlies' },
    ],
  },
]

export const hackathons: Item[] = [{ title: 'AppBuildersPH 2026', note: 'SikLo', team: 'Panyings and Girlies' }]

export const experience = [
  { year: '2025', role: 'Lead Software Developer', place: 'Panyings and Girlies' },
]

export const stack = [
  'HTML',
  'CSS',
  'JavaScript',
  'React',
  'React Native',
  'Expo',
  'Next.js',
  'Astro',
  'Tailwind CSS',
  'TypeScript',
  'Python',
  'Java',
  'C',
  'C#',
  'Luau',
  'MySQL',
  'PostgreSQL',
  'SQLite',
  'Supabase',
  'Vercel',
  'Claude Code',
]
