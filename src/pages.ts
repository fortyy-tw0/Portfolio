import type { MouseEvent } from 'react'
import { projects } from './content'
import type { Project } from './content'

// Every project has its own page at /projects/its-slug. Any other address is the home page.
export const addressOf = (project: Project) => `/projects/${project.slug}`

export const projectHere = () =>
  projects.find((project) => addressOf(project) === location.pathname.replace(/\/$/, ''))

// Changes the page without loading the site again. Opening a link in a new tab still works.
export const follow = (go: () => void) => (event: MouseEvent) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  go()
}
