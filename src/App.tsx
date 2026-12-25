import { useEffect, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { Lights, Parol, Snow, SnowPile } from './Christmas'
import { pixelWave } from './pixelWave'
import Contributions from './Contributions'
import Portrait from './Portrait'
import Projects from './Projects'
import { isSeason } from './season'
import { listenForPresses, playTheme } from './sound'
import ThemeButton from './ThemeButton'
import { christmas, experience, facts, hackathons, profile, snowPile, socials, stack } from './content'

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

// Makes links to a section stop with it centered below the menu.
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

// The page scrolls without adding the section to the address, so a refresh starts at home.
function useCenteredLinks() {
  useEffect(() => {
    function onClick(event: globalThis.MouseEvent) {
      const link = (event.target as Element).closest('a[href^="#"]')
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      const section = centerSection(link.getAttribute('href')!.slice(1))
      if (!section) {
        scrollTo({ top: 0 })
        return
      }
      section.scrollIntoView()
      // The next Tab press continues from the section, as it does with a normal link.
      section.tabIndex = -1
      section.focus({ preventScroll: true })
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
}

// The menu item whose section is in view, for the dot under it.
function useHere() {
  const [here, setHere] = useState('home')

  useEffect(() => {
    function update() {
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4
      const middle = (menuSpace() + innerHeight) / 2
      const passed = menu.filter(({ id }) => document.getElementById(id)!.getBoundingClientRect().top < middle)
      // Right after a press, the section rests exactly where its link stops.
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

// Points down. The "up" class turns it around.
function Arrow() {
  return (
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
  )
}

// Points up and to the right, for links that leave the site.
function OutArrow() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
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

export default function App() {
  const { theme, toggle } = useTheme()
  const here = useHere()
  useEntrances()
  useCenteredLinks()
  useEffect(listenForPresses, [])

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
                  <OutArrow />
                </a>
              ))}
            </p>
            <a className="more" href="#projects">
              <Arrow />
              See my work
            </a>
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
              </a>
            </div>
            <a className="more up" href="#top">
              <Arrow />
              Back to top
            </a>
          </div>
        </section>
      </main>
      <div className="ground" aria-hidden="true" />
      <ThemeButton theme={theme} onToggle={toggle} />
    </div>
  )
}
