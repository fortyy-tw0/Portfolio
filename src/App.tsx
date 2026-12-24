import { useEffect, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { Lights, Parol, Snow } from './Christmas'
import Portrait from './Portrait'
import Projects from './Projects'
import { isChristmas } from './season'
import { experience, facts, hackathons, profile, socials, stack } from './content'

type Theme = 'light' | 'dark'

function useTheme() {
  // index.html sets data-theme before the first paint, so there is no flash.
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  )

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const next = theme === 'dark' ? 'light' : 'dark'
    const box = event.currentTarget.getBoundingClientRect()

    const apply = () => {
      document.documentElement.dataset.theme = next
      flushSync(() => setTheme(next))
    }

    try {
      localStorage.setItem('look', next)
    } catch {
      // Storage can be blocked. The switch still works for this visit.
    }

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still || !document.startViewTransition) {
      apply()
      return
    }

    // The new theme opens in a circle from the button.
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    document.startViewTransition(apply).ready.then(
      () =>
        document.documentElement.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: 650,
            easing: 'cubic-bezier(0.65, 0, 0.2, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        ),
      () => {}, // A skipped transition still changes the theme.
    )
  }

  return { theme, toggle }
}

const festive = isChristmas()
if (festive) document.documentElement.dataset.season = 'christmas'

const menu = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'stack', label: 'Stack' },
]

// The menu item whose section is in view, for the dot under it.
function useHere() {
  const [here, setHere] = useState('home')

  useEffect(() => {
    function update() {
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4
      const passed = menu.filter(
        ({ id }) => document.getElementById(id)!.getBoundingClientRect().top < innerHeight * 0.4,
      )
      setHere(atEnd && scrollY > 0 ? menu[menu.length - 1].id : (passed.at(-1)?.id ?? 'home'))
    }
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    return () => {
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    }
  }, [])

  return here
}

// Plays each section's entrance when it comes into view, and again on every return.
function useEntrances() {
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
  }, [])
}

export default function App() {
  const { theme, toggle } = useTheme()
  const here = useHere()
  useEntrances()

  return (
    <div className="page" id="top">
      {festive && <Snow />}
      <header>
        <nav aria-label="Main">
          {menu.map((item) => (
            <a
              key={item.id}
              href={item.id === 'home' ? '#top' : `#${item.id}`}
              aria-current={item.id === here ? 'true' : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <button
          type="button"
          className="theme"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={toggle}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" />
          </svg>
        </button>
        {festive && <Lights />}
        {festive && <Parol />}
      </header>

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
                </a>
              ))}
            </p>
            <div className="contact">
              <p>For work and collabs</p>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </div>
            <a className="more" href="#projects">
              <span>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path
                    d="M12 5v14m-6-6 6 6 6-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              See my work
            </a>
          </div>
          <Portrait theme={theme} festive={festive} />
        </section>

        <section id="about">
          <h2>About</h2>
          <ul className="facts">
            {facts.map((fact) => (
              <li key={fact.title}>
                <span className="title">{fact.title}</span>
                <span className="soft">{fact.note}</span>
              </li>
            ))}
          </ul>
        </section>

        <Projects />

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
      </main>
      <div className="ground" aria-hidden="true" />
    </div>
  )
}
