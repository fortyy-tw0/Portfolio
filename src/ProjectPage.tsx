import { Arrow, OutArrow } from './arrows'
import { projects } from './content'
import type { Item, Project } from './content'
import { addressOf, follow } from './pages'

function Rows({ items }: { items: Item[] }) {
  return (
    <ul className="rows details">
      {items.map((item) => (
        <li key={item.title}>
          <h3 className="title">{item.title}</h3>
          <p className="soft">{item.note}</p>
        </li>
      ))}
    </ul>
  )
}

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
    <main className="project">
      <section>
        <div className="intro">
          <a className="back" href="/" onClick={follow(onBack)}>
            <Arrow />
            All projects
          </a>
          {project.logo && <img src={project.logo} alt="" width="72" height="72" />}
          <h1>{project.name}</h1>
          <p className="lead">{project.summary}</p>
          <p className="tag">{project.tag}</p>
          {project.site && (
            <a className="more out" href={project.site}>
              <span>
                <OutArrow />
              </span>
              Open site
            </a>
          )}
          {project.siteNote && <p className="soft site-note">{project.siteNote}</p>}
        </div>
      </section>

      <section>
        <h2>About the project</h2>
        <div className="about">
          {project.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>

      {project.features && (
        <section>
          <h2>What it does</h2>
          <Rows items={project.features} />
        </section>
      )}

      <section>
        <h2>Built with</h2>
        <Rows items={project.builtWith} />
      </section>

      <section className="others">
        <h2>Other Projects</h2>
        <ul>
          {others.map((other) => (
            <li key={other.slug}>
              <a href={addressOf(other)} onClick={follow(() => onOpen(other))}>
                {other.logo ? (
                  <img src={other.logo} alt="" width="72" height="72" />
                ) : (
                  <span className="initial" aria-hidden="true">
                    {other.name[0]}
                  </span>
                )}
                <strong>{other.name}</strong>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
