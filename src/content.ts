// Everything on the site comes from this file.

import kahangkitaLogo from './assets/projects/kahangkita-logo.webp'
import metromayaLogo from './assets/projects/metromaya-logo.webp'
import lastShiftLogo from './assets/projects/last-shift-logo.svg'
import sikloLogo from './assets/projects/siklo-logo.svg'

import type { Language } from './languages'

// The Christmas theme shows on these days, both included, every year (month, day).
export const christmas = { from: [12, 1], until: [12, 30] }

// The snow to play with, on the line above the contact section.
export const snowPile = { from: [12, 1], until: [12, 31] }

export type Item = { title: string; note: string }

export type Project = {
  name: string
  summary: string
  logo?: string
  tag: string
  languages: Language[]
  site?: string
}

export const profile = {
  name: 'Sofia Agatha Atienza',
  bio: 'i build web apps and games for fun.',
  email: 'atienzasofiaagatha@gmail.com',
  about: [
    'hi! 👋 i’m sofia agatha atienza, a full-stack developer based in Manila. i build websites and games, and i’m aiming to explore machine learning down the line.',
    'driven by a love for art and music, i enjoy turning whimsical ideas into code.',
  ],
  contact: 'want to work with me? send me a message.',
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
    summary: 'Business permit appointments for Metro Manila.',
    logo: metromayaLogo,
    tag: 'Course project',
    languages: ['Java', 'JavaScript', 'PostgreSQL'],
    site: 'https://metro-maya.vercel.app',
  },
  {
    name: 'KahangKita',
    summary: 'One stock count, synced to Shopee and TikTok Shop.',
    logo: kahangkitaLogo,
    tag: 'Course project',
    languages: ['TypeScript', 'React', 'PostgreSQL'],
    site: 'https://kahangkita.vercel.app',
  },
  {
    name: 'SikLo',
    summary: 'A private menstrual cycle tracker that works offline.',
    logo: sikloLogo,
    tag: 'AppBuildersPH 2026',
    languages: ['TypeScript', 'Python', 'SQLite'],
  },
  {
    name: 'The Last Shift',
    summary: 'A Roblox game set in Manila.',
    logo: lastShiftLogo,
    tag: 'In development',
    languages: ['Luau'],
  },
]

export const hackathons: Item[] = [{ title: 'AppBuildersPH 2026', note: 'SikLo' }]

export const experience = [
  { year: '2025', role: 'Lead Software Developer', place: 'Panyings and Girlies' },
]

export const stack = [
  'HTML',
  'CSS',
  'JavaScript',
  'React',
  'TypeScript',
  'Python',
  'Java',
  'C',
  'C#',
  'MySQL',
  'Supabase',
  'Vercel',
  'Claude Code',
]
