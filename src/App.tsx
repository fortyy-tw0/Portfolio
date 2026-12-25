import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { Lights, Parol, Snow, SnowPile } from './Christmas'
import { Arrow, OutArrow } from './arrows'
import { pixelWave } from './pixelWave'
import Contributions from './Contributions'
import Portrait from './Portrait'
import { projectHere, addressOf } from './pages'
import ProjectPage from './ProjectPage'
import Projects from './Projects'
import { isSeason } from './season'
import { listenForPresses, playTheme } from './sound'
import ThemeButton from './ThemeButton'
import { christmas, experience, facts, hackathons, profile, snowPile, socials, stack } from './content'
import type { Project } from './content'

type Theme = 'light' | 'dark'

function useTheme() {
  // index.html sets data-theme before the first paint, so there is no flash.
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  )

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const next = theme === 'dark' ? 'light' : 'dark'
    const box = event.currentTarget.getBoundingClientRect()

    const change = () => {
      document.documentElement.dataset.theme = next
      flushSync(() => setTheme(next))
      try {
        localStorage.setItem('look', next)
      } catch {
        // Storage can be blocked. The switch still works for this visit.
      }
    }

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) change()
    else if (!pixelWave(next, box.left + box.width / 2, box.top + box.height / 2, change)) return
    playTheme(next)
  }

  return { theme, toggle }
}

const festive = isSeason(christmas)
const snowy = isSeason(snowPile)
if (festive) document.documentElement.dataset.season = 'christmas'

const menu = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'stack', label: 'Stack' },
  { id: 'contact', label: 'Contact' },
]

// The height the menu and its lights take up, set as scroll-padding-top in index.css.
const menuSpace = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)

// Makes scrolling to a section stop with it centered below the menu.
// A section taller than the screen starts at its top instead. So does the stack,
// which leaves room for the GitHub calendar under it.
function centerSection(id: string) {
  const section = document.getElementById(id)
  if (!section?.matches('main > section')) return null
  section.style.scrollMarginTop = ''
  if (id === 'stack') return section
  const least = parseFloat(getComputedStyle(section).scrollMarginTop)
  const spare = innerHeight - menuSpace() - section.offsetHeight
  section.style.scrollMarginTop = `${Math.max(least, spare / 2)}px`
  return section
}

// Buttons use this instead of links, so the address never changes and a refresh starts at home.
function goTo(id: string, behavior: ScrollBehavior = 'auto') {
  const section = id === 'home' ? null : centerSection(id)
  if (!section) {
    scrollTo({ top: 0, behavior })
    return
  }
  section.scrollIntoView({ behavior })
  // The next Tab press continues from the section, as it does with a link.
  section.tabIndex = -1
  section.focus({ preventScroll: true })
}

// The menu item whose section is in view, for the dot under it.
function useHere(open?: Project) {
  const [here, setHere] = useState('home')

  useEffect(() => {
    if (open) return
    function update() {
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4
      const middle = (menuSpace() + innerHeight) / 2
      const passed = menu.filter(({ id }) => document.getElementById(id)!.getBoundingClientRect().top < middle)
      // Right after a press, the section rests exactly where its button stops.
      const resting = menu.find(({ id }) => {
        const section = document.getElementById(id)!
        const stop = menuSpace() + parseFloat(getComputedStyle(section).scrollMarginTop)
        return Math.abs(section.getBoundingClientRect().top - stop) < 2
      })
      if (resting) setHere(resting.id)
      else setHere(atEnd && scrollY > 0 ? menu[menu.length - 1].id : (passed.at(-1)?.id ?? 'home'))
    }
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    return () => {
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    }
  }, [open])

  return open ? 'projects' : here
}

// Plays each section's entrance when it comes into view, and again on every return.
function useEntrances(open?: Project) {
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>('main > section')
    const enter = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) (entry.target as HTMLElement).dataset.shown = ''
        }
      },
      { rootMargin: '0px 0px -18% 0px' },
    )
    const leave = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) delete (entry.target as HTMLElement).dataset.shown
      }
    })
    for (const section of sections) {
      enter.observe(section)
      leave.observe(section)
    }
    return () => {
      enter.disconnect()
      leave.disconnect()
    }
  }, [open])
}

// Which project's page is open, if any, and a way to go to another page.
function usePage() {
  const [open, setOpen] = useState(projectHere)
  const section = useRef('') // Where the home page starts.

  useEffect(() => {
    if (!projectHere()) history.replaceState(null, '', '/')
    function back() {
      section.current = 'projects'
      setOpen(projectHere())
    }
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])

  // Runs before the paint, so a new page never shows at the old scroll position.
  useLayoutEffect(() => {
    document.title = open ? `${open.name} — ${profile.name}` : `${profile.name} — Full-Stack Developer`
    if (open) scrollTo({ top: 0, behavior: 'instant' })
    else if (section.current) goTo(section.current, 'instant')
  }, [open])

  function visit(project?: Project, start = 'home') {
    history.pushState(null, '', project ? addressOf(project) : '/')
    section.current = start
    setOpen(project)
  }

  return { open, visit }
}

function Home({ theme, onOpen }: { theme: Theme; onOpen: (project: Project) => void }) {
  return (
    <main>
      <section className="hero" id="home">
        <div className="intro">
          {festive && <p className="greeting">maligayang pasko!</p>}
          <h1>{profile.name}</h1>
          <p className="lead">{profile.bio}</p>
          <p className="links">
            {socials.map((link) => (
              <a key={link.label} href={link.url}>
                {link.label}
                <OutArrow />
              </a>
            ))}
          </p>
          <button type="button" className="more" onClick={() => goTo('projects')}>
            <Arrow />
            See my work
          </button>
        </div>
        <Portrait theme={theme} festive={festive} />
      </section>

      <section id="about">
        <h2>About Me</h2>
        <div className="about">
          {profile.about.map((paragraph) => (
            <p key={paragraph}>
              {paragraph.split(/(👋)/u).map((part) =>
                part === '👋' ? (
                  <span key={part} className="hand">
                    <span>{part}</span>
                  </span>
                ) : (
                  part
                ),
              )}
            </p>
          ))}
        </div>
        <ul className="facts">
          {facts.map((fact) => (
            <li key={fact.title}>
              <span className="title">{fact.title}</span>
              <span className="soft">{fact.note}</span>
            </li>
          ))}
        </ul>
      </section>

      <Projects onOpen={onOpen} />

      <section id="hackathons">
        <h2>Hackathons</h2>
        <ul className="rows">
          {hackathons.map((hackathon) => (
            <li key={hackathon.title}>
              <h3 className="title">{hackathon.title}</h3>
              <p className="soft">{hackathon.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="experience">
        <h2>Experience</h2>
        <ul className="rows experience">
          {experience.map((job) => (
            <li key={job.role + job.place}>
              <span className="soft">{job.year}</span>
              <h3 className="title">{job.role}</h3>
              <p className="soft">{job.place}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="stack">
        <h2>Stack</h2>
        <ul className="stack">
          {stack.map((tool, index) => (
            <li key={tool} style={{ '--step': index * 0.6 + 1 } as CSSProperties}>
              {tool}
            </li>
          ))}
        </ul>
      </section>

      <Contributions />

      <section id="contact">
        {snowy && <SnowPile />}
        <h2>Contact</h2>
        <div className="reach">
          <div>
            <p className="soft">{profile.contact}</p>
            <a className="way" href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
            <a className="way" href={profile.facebook}>
              Facebook
              <OutArrow />
            </a>
          </div>
          <button type="button" className="more up" onClick={() => goTo('home')}>
            <Arrow />
            Back to top
          </button>
        </div>
      </section>
    </main>
  )
}

export default function App() {
  const { theme, toggle } = useTheme()
  const { open, visit } = usePage()
  const here = useHere(open)
  useEntrances(open)
  useEffect(listenForPresses, [])

  return (
    <div className="page">
      {festive && <Snow />}
      <header>
        <nav aria-label="Main">
          {menu.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => (open ? visit(undefined, item.id) : goTo(item.id))}
              aria-current={item.id === here ? 'true' : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>
        {festive && <Lights />}
        {festive && <Parol />}
      </header>

      {open ? (
        <ProjectPage key={open.slug} project={open} onOpen={visit} onBack={() => visit(undefined, 'projects')} />
      ) : (
        <Home theme={theme} onOpen={visit} />
      )}
      <div className="ground" aria-hidden="true" />
      <ThemeButton theme={theme} onToggle={toggle} />
    </div>
  )
}
