import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ExternalLink } from 'lucide-react'
import { supabase } from '../lib/supabase.js'

const statusLabels = {
  planned: 'Planned',
  ongoing: 'Ongoing',
  completed: 'Completed',
}

function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProjects() {
      const { data, error } = await supabase
        .from('projects')
        .select('id, title, slug, summary, status, technologies, cover_image_url, repository_url, live_url, started_on, completed_on')
        .eq('visibility', 'published')
        .order('sort_order', { ascending: true })
        .order('started_on', { ascending: false, nullsFirst: false })

      if (!active) return

      if (error) setError(error.message)
      else setProjects(data || [])

      setLoading(false)
    }

    loadProjects()
    return () => { active = false }
  }, [])

  return (
    <main className="page-container min-h-[70vh] py-20 sm:py-28">
      <header className="mb-20 border-b border-border pb-12">
        <p className="mb-8 font-mono text-xs uppercase tracking-[0.25em] text-text-muted">
          SELECTED WORK / PROJECT ARCHIVE
        </p>

        <h1 className="font-display text-6xl font-normal leading-[0.95] tracking-tight text-text-primary sm:text-7xl md:text-8xl">
          Ideas made<br />
          <span className="text-[#E32636]">tangible.</span>
        </h1>

        <p className="mt-8 max-w-xl text-sm leading-7 text-text-secondary md:text-base">
          A record of ideas explored, problems approached and things built.
          Each project represents a step in learning, experimentation and creation.
        </p>
      </header>

      <div className="mb-8 flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-widest text-text-muted">
          Project archive
        </p>
        <span className="font-mono text-xs text-text-muted">
          {projects.length.toString().padStart(2, '0')} PROJECTS
        </span>
      </div>

      {loading ? (
        <p className="py-16 text-sm text-text-muted">Loading projects...</p>
      ) : error ? (
        <p className="py-16 text-sm text-[#E32636]">Unable to load projects: {error}</p>
      ) : projects.length === 0 ? (
        <div className="border-y border-border py-20">
          <p className="font-display text-3xl text-text-primary">
            Work in progress.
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
              className="grid gap-6 py-10 md:grid-cols-[80px_1fr] md:gap-10"
            >
              <span className="font-mono text-xs text-text-muted">
                {String(index + 1).padStart(2, '0')}
              </span>

              <div className="min-w-0">
                {project.cover_image_url && (
                  <Link to={`/projects/${project.slug}`} className="mb-7 block overflow-hidden">
                    <img
                      src={project.cover_image_url}
                      alt={project.title}
                      loading="lazy"
                      className="max-h-[480px] w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                    />
                  </Link>
                )}

                <div className="mb-4 flex flex-wrap items-center gap-4 font-mono text-[10px] uppercase tracking-widest">
                  <span className="text-[#E32636]">
                    {statusLabels[project.status] || project.status}
                  </span>
                  {project.started_on && (
                    <span className="text-text-muted">
                      Started {new Date(`${project.started_on}T00:00:00`).toLocaleDateString('en-US', {
                        month: 'short', year: 'numeric',
                      })}
                    </span>
                  )}
                </div>

                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                  <div className="max-w-3xl">
                    <Link to={`/projects/${project.slug}`} className="group">
                      <h2 className="font-display text-3xl leading-tight text-text-primary transition-colors group-hover:text-[#E32636] sm:text-4xl">
                        {project.title}
                      </h2>
                    </Link>

                    {project.summary && (
                      <p className="mt-4 text-sm leading-7 text-text-secondary">
                        {project.summary}
                      </p>
                    )}

                    {project.technologies?.length > 0 && (
                      <div className="mt-5 flex flex-wrap gap-2">
                        {project.technologies.map((technology) => (
                          <span
                            key={technology}
                            className="border border-border px-3 py-1.5 font-mono text-[10px] text-text-muted"
                          >
                            {technology}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-5">
                    {project.repository_url && (
                      <a
                        href={project.repository_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary"
                      >
                        Repository <ExternalLink size={13} />
                      </a>
                    )}

                    <Link
                      to={`/projects/${project.slug}`}
                      className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary hover:text-[#E32636]"
                    >
                      View project <ArrowUpRight size={15} />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

export default Projects
