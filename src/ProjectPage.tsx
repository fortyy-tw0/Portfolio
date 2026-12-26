import { Arrow, OutArrow, Round } from './arrows'
import { projects } from './content'
import type { Project } from './content'
import { Heading, Rows } from './lists'
import { initial, intro, more, name } from './looks'
import { addressOf, follow } from './pages'

const logo =
  'size-18 transition-[translate] group-hover:-translate-y-1 group-focus-visible:-translate-y-1 motion-reduce:transition-none'

// One project: what it is, what it does, what it is built with, and the link to it.
export default function ProjectPage({
  project,
  onOpen,
  onBack,
}: {
  project: Project
  onOpen: (project: Project) => void
  onBack: () => void
}) {
  const others = projects.filter((other) => other !== project)

  return (
    <main className="flex flex-col gap-18 pt-14 *:outline-none max-sm:gap-14">
      <section>
        <div className={intro}>
          <a className="mb-10 flex w-fit items-center gap-2 py-2 text-soft hover:text-ink" href="/" onClick={follow(onBack)}>
            <span className="grid rotate-90">
              <Arrow />
            </span>
            All projects
          </a>
          {project.logo && <img className="mb-6 rounded-[17px]" src={project.logo} alt="" width="72" height="72" />}
          <h1 className={name}>{project.name}</h1>
          <p className="mt-6 text-soft">{project.summary}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-3.5 gap-y-2">
            <p className="rounded-full bg-ink px-3 py-0.75 text-small text-page">{project.tag}</p>
            {project.madeBy && <p className="text-small text-soft">Made by {project.madeBy}</p>}
          </div>
          {project.site && (
            <a className={`mt-8 ${more}`} href={project.site}>
              <Round className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <OutArrow />
              </Round>
              Open site
            </a>
          )}
          {project.siteNote && <p className="mt-4 text-soft">{project.siteNote}</p>}
        </div>
      </section>

      <section>
        <Heading>About the project</Heading>
        <div className="grid max-w-[44em] gap-3.5 md:text-justify">
          {project.about.map((paragraph) => (
            <p key={paragraph} className="enter-up text-pretty [--step:1]">{paragraph}</p>
          ))}
        </div>
      </section>

      {project.features && (
        <section>
          <Heading>What it does</Heading>
          <Rows items={project.features} />
        </section>
      )}

      <section>
        <Heading>Built with</Heading>
        {/* The line above the other projects closes this list. */}
        <Rows open items={project.builtWith} />
      </section>

      <section className="border-t border-line pt-14">
        <Heading>Other Projects</Heading>
        <ul className="mt-5 flex flex-wrap gap-7">
          {others.map((other) => (
            <li key={other.slug}>
              <a className="group relative block pb-8" href={addressOf(other)} onClick={follow(() => onOpen(other))}>
                {other.logo ? (
                  <img className={`rounded-[17px] ${logo}`} src={other.logo} alt="" width="72" height="72" />
                ) : (
                  <span className={`rounded-[14px] max-sm:rounded-[11px] ${initial} ${logo}`} aria-hidden="true">
                    {other.name[0]}
                  </span>
                )}
                {/* The name shows while the cursor or the keyboard is on the logo. A touch screen has no
                    cursor, so it always shows there. */}
                <strong className="absolute bottom-0 left-1/2 -translate-x-1/2 text-small font-medium whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none [@media(hover:none)]:opacity-100">
                  {other.name}
                </strong>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
