import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { Lights, Parol, Snow, SnowPile } from './Christmas'
import { Arrow, LinkArrow, Round } from './arrows'
import { pixelWave } from './pixelWave'
import Contributions from './Contributions'
import Portrait from './Portrait'
import { projectHere, addressOf } from './pages'
import ProjectPage from './ProjectPage'
import Projects from './Projects'
import Minigame from './Minigame'
import { Facts, Heading, Jobs, Rows } from './lists'
import { intro, more, name, underlined } from './looks'
import { isSeason } from './season'
import { listenForPresses, playTheme } from './sound'
import ThemeButton from './ThemeButton'
import { christmas, experience, facts, hackathons, profile, snowPile, socials } from './content'
import type { Project } from './content'
import { Stack } from './Stack'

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

// The height the menu and its lights take up, set as scroll-pt in index.html.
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

// A way to reach me: the email or a profile.
const way = `group mt-2.5 block w-fit font-medium wrap-anywhere ${underlined}`

function Home({ theme, onOpen }: { theme: Theme; onOpen: (project: Project) => void }) {
  return (
    <main className="flex flex-col gap-18 pt-10 *:outline-none max-sm:gap-14 max-sm:pt-4">
      {/* On computers there is room above the portrait, and for its hat in December. */}
      <section
        className="relative isolate grid grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] items-center gap-8 max-md:grid-cols-1 max-md:gap-3 md:pt-12 md:christmas:pt-23"
        id="home"
      >
        <div className={intro}>
          {festive && <p className="mb-3.5 font-medium max-md:text-center">maligayang pasko!</p>}
          <h1 className={name}>{profile.name}</h1>
          <p className="mt-6 text-soft">{profile.bio}</p>
          {/* The smaller gap keeps the three links on one line on the smallest phones. */}
          <p className="mt-4 flex flex-wrap gap-x-5 max-md:mt-7 max-[361px]:gap-x-2.5">
            {socials.map((link) => (
              <a key={link.label} className={`group py-2.25 ${underlined}`} href={link.url}>
                {link.label}
                <LinkArrow />
              </a>
            ))}
          </p>
          <button type="button" className={`mt-8 max-md:mx-auto ${more}`} onClick={() => goTo('projects')}>
            <Round className="group-hover:translate-y-1">
              <Arrow />
            </Round>
            See my work
          </button>
        </div>
        <Portrait theme={theme} festive={festive} />
      </section>

      {/* At Christmas there is room for the parol beside the first line. */}
      <section className="md:christmas:scroll-mt-12" id="about">
        <Heading>About Me</Heading>
        {/* On wide screens the lines end where the table below ends. */}
        <div className="mb-8 grid gap-3.5 md:text-justify">
          {profile.about.map((paragraph) => (
            <p key={paragraph} className="enter-up [--step:1]">
              {paragraph.split(/(👋)/u).map((part) =>
                part === '👋' ? (
                  // The hand waves while the cursor is on it, or after a tap.
                  <span key={part} className="group inline-block">
                    <span className="inline-block origin-[70%_75%] motion-safe:group-hover:animate-wave">{part}</span>
                  </span>
                ) : (
                  part
                ),
              )}
            </p>
          ))}
        </div>
        <Facts items={facts} />
      </section>

      <Projects onOpen={onOpen} />

      <section id="hackathons">
        <Heading>Hackathons</Heading>
        <Rows items={hackathons} />
      </section>

      <section id="experience">
        <Heading>Experience</Heading>
        <Jobs items={experience} />
      </section>

      <section className="md:christmas:scroll-mt-12" id="stack">
        <Heading>Stack</Heading>
        <Stack />
      </section>

      <Contributions />

      {/* The line sets this section apart from the rest. The snow draws a thicker one in its place, and
          the margin leaves room for a snowman. */}
      <section className={`relative border-t pt-14 ${snowy ? 'mt-14 border-transparent' : 'border-line'}`} id="contact">
        {snowy && <SnowPile />}
        <Heading>Contact</Heading>
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div className="enter-up">
            <p className="text-soft">{profile.contact}</p>
            <a className={way} href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
            <a className={way} href={profile.facebook}>
              Facebook
              <LinkArrow />
            </a>
          </div>
          {/* The game's button is first on the left, so the other one keeps its place while this one is hidden. */}
          <div className="enter-up flex flex-row-reverse gap-8 max-md:w-full max-md:flex-col max-md:gap-5">
            <button type="button" className={`max-md:mx-auto ${more}`} onClick={() => goTo('home')}>
              <Round className="group-hover:-translate-y-1">
                <Arrow className="rotate-180" />
              </Round>
              Back to top
            </button>
            <Minigame />
          </div>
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
    // Its own layer, so the snow stays above the background of the page.
    <div className="isolate mx-auto max-w-280 px-8 max-sm:px-6">
      {festive && <Snow />}
      {/* The background covers the full width, so nothing shows beside the menu while scrolling.
          The page breaks into pixels as it slides under it. */}
      <header className="sticky top-0 z-1 flex min-h-18 items-center justify-center bg-page before:pointer-events-none before:absolute before:inset-y-0 before:left-1/2 before:-z-1 before:w-screen before:-translate-x-1/2 before:bg-page after:pointer-events-none after:absolute after:top-full after:left-1/2 after:-z-1 after:h-7.5 after:w-screen after:-translate-x-1/2 after:fade-down after:bg-page">
        <nav className="flex gap-8 text-[1.0625rem] max-sm:gap-3 max-sm:text-[0.9375rem]" aria-label="Main">
          {menu.map((item) => (
            <button
              key={item.id}
              type="button"
              className="relative cursor-pointer py-2.5 text-soft after:absolute after:bottom-1 after:left-1/2 after:size-1.25 after:-translate-x-1/2 after:scale-0 after:rounded-full after:bg-ink after:transition-[scale] hover:text-ink aria-[current]:text-ink aria-[current]:after:scale-100"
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
      {/* On computers its margin lets the page scroll far enough to center the contact section, which is 217px tall. */}
      <div
        className="pointer-events-none relative left-1/2 mt-6 h-40 w-screen -translate-x-1/2 fade-up bg-dust md:mt-[max(24px,calc((100vh-120px-217px)/2-160px))]"
        aria-hidden="true"
      />
      <ThemeButton theme={theme} onToggle={toggle} />
    </div>
  )
}
