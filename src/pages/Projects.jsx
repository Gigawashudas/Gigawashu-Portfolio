import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import ProjectCover from '../components/ProjectCover.jsx'

const statusLabels = {
  planned: 'Planned',
  ongoing: 'Ongoing',
  completed: 'Completed',
}

function formatDate(value) {
  if (!value) return null

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProjects() {
      const { data, error } = await supabase
        .from('projects')
        .select('id, title, slug, summary, status, technologies, started_on')
        .eq('visibility', 'published')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false })

      if (!active) return

      if (error) setError(error.message)
      else setProjects(data || [])

      setLoading(false)
    }

    loadProjects()

    return () => {
      active = false
    }
  }, [])

  return (
    <main className="page-container min-h-[70vh] py-20 sm:py-28">
      <header className="mb-20 border-b border-border pb-12">
        <p className="mb-8 font-mono text-xs uppercase tracking-[0.25em] text-text-muted">
          PORTFOLIO · SELECTED WORK
        </p>

        <h1 className="font-display text-6xl font-normal leading-[0.95] tracking-tight text-text-primary sm:text-7xl md:text-8xl">
          Things I've<br />
          <span className="text-[#E32636]">built.</span>
        </h1>

        <p className="mt-8 max-w-xl text-sm leading-7 text-text-secondary md:text-base">
          A collection of projects, experiments and technical work developed
          through curiosity and continuous learning.
        </p>
      </header>

      <div className="mb-8 flex items-center justify-between gap-4">
        <p className="font-mono text-xs uppercase tracking-widest text-text-muted">
          Project archive
        </p>

        <span className="font-mono text-xs text-text-muted">
          {projects.length.toString().padStart(2, '0')} ENTRIES
        </span>
      </div>

      {loading ? (
        <p className="py-16 text-sm text-text-muted">Loading projects...</p>
      ) : error ? (
        <p className="py-16 text-sm text-[#E32636]">
          Unable to load projects: {error}
        </p>
      ) : projects.length === 0 ? (
        <div className="border-y border-border py-20">
          <p className="font-display text-3xl text-text-primary">
            The collection is taking shape.
          </p>
          <p className="mt-3 text-sm text-text-muted">
            Published projects will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {projects.map((project, index) => (
            <article
              key={project.id}
              className="grid gap-5 py-9 md:grid-cols-[44px_minmax(0,220px)_minmax(0,1fr)_auto] md:items-center md:gap-8"
            >
              <span className="font-mono text-xs text-text-muted">
                {String(index + 1).padStart(2, '0')}
              </span>

              <Link
                to={`/projects/${project.slug}`}
                className="block min-w-0 overflow-hidden"
                aria-label={`View ${project.title}`}
              >
                <ProjectCover project={project} compact />
              </Link>

              <div className="min-w-0">
                <div className="mb-4 flex flex-wrap items-center gap-4 font-mono text-[10px] uppercase tracking-widest text-text-muted">
                  <span className="text-[#E32636]">
                    {statusLabels[project.status] || project.status}
                  </span>

                  {project.started_on && (
                    <span className="flex items-center gap-2">
                      <CalendarDays size={13} />
                      {formatDate(project.started_on)}
                    </span>
                  )}
                </div>

                <h2 className="max-w-3xl font-display text-3xl leading-tight text-text-primary sm:text-4xl">
                  {project.title}
                </h2>

                {project.summary && (
                  <p className="mt-4 max-w-2xl text-sm leading-7 text-text-secondary">
                    {project.summary}
                  </p>
                )}

                {project.technologies?.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
                    {project.technologies.map((technology) => (
                      <span
                        key={technology}
                        className="font-mono text-[10px] uppercase tracking-wider text-text-muted"
                      >
                        {technology}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to={`/projects/${project.slug}`}
                className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary transition-colors hover:text-[#E32636] md:mt-2"
              >
                View project
                <ArrowUpRight
                  size={15}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
