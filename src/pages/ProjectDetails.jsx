import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, ExternalLink, CalendarDays } from 'lucide-react'
import { supabase } from '../lib/supabase.js'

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

function ProjectDetails() {
  const { slug } = useParams()
  const [project, setProject] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProject() {
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .select('*')
        .eq('slug', slug)
        .eq('visibility', 'published')
        .maybeSingle()

      if (!active) return

      if (projectError || !projectData) {
        setError(projectError?.message || 'This project could not be found.')
        setLoading(false)
        return
      }

      setProject(projectData)

      const { data: linksData, error: linksError } = await supabase
        .from('event_projects')
        .select('event_id')
        .eq('project_id', projectData.id)

      if (!active) return

      if (linksError) {
        setError(linksError.message)
        setLoading(false)
        return
      }

      const eventIds = (linksData || []).map((item) => item.event_id)

      if (eventIds.length) {
        const { data: eventData, error: eventError } = await supabase
          .from('academic_events')
          .select('id, title, slug, event_date, category, summary')
          .in('id', eventIds)
          .eq('visibility', 'published')
          .order('event_date', { ascending: false })

        if (!active) return

        if (eventError) setError(eventError.message)
        else setEvents(eventData || [])
      }

      setLoading(false)
    }

    loadProject()
    return () => { active = false }
  }, [slug])

  if (loading) {
    return (
      <main className="page-container min-h-[70vh] py-24 text-sm text-text-muted">
        Loading project...
      </main>
    )
  }

  if (error && !project) {
    return (
      <main className="page-container min-h-[70vh] py-24">
        <p className="text-sm text-[#E32636]">{error}</p>
        <Link to="/projects" className="mt-8 inline-flex items-center gap-2 text-sm text-text-primary">
          <ArrowLeft size={16} /> Back to Projects
        </Link>
      </main>
    )
  }

  if (!project) return null

  return (
    <main className="page-container min-h-[70vh] py-16 sm:py-24">
      <Link
        to="/projects"
        className="mb-16 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-muted transition-colors hover:text-[#E32636]"
      >
        <ArrowLeft size={15} /> All Projects
      </Link>

      <article>
        <header className="max-w-4xl border-b border-border pb-12">
          <div className="mb-6 flex flex-wrap items-center gap-5 font-mono text-[10px] uppercase tracking-widest">
            <span className="text-[#E32636]">
              {statusLabels[project.status] || project.status}
            </span>

            {project.started_on && (
              <span className="flex items-center gap-2 text-text-muted">
                <CalendarDays size={13} />
                {formatDate(project.started_on)}
              </span>
            )}
          </div>

          <h1 className="font-display text-5xl font-normal leading-[1.02] tracking-tight text-text-primary sm:text-6xl md:text-7xl">
            {project.title}
          </h1>

          {project.summary && (
            <p className="mt-8 max-w-2xl text-base leading-8 text-text-secondary">
              {project.summary}
            </p>
          )}

          <div className="mt-8 flex flex-wrap gap-6">
            {project.repository_url && (
              <a
                href={project.repository_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary hover:text-[#E32636]"
              >
                Source Repository <ExternalLink size={14} />
              </a>
            )}

            {project.live_url && (
              <a
                href={project.live_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary hover:text-[#E32636]"
              >
                Live Project <ArrowUpRight size={15} />
              </a>
            )}
          </div>
        </header>

        {project.cover_image_url && (
          <div className="py-12">
            <img
              src={project.cover_image_url}
              alt={project.title}
              className="max-h-[620px] w-full object-cover"
            />
          </div>
        )}

        <div className="grid gap-14 border-b border-border py-14 md:grid-cols-[1fr_260px] md:gap-20">
          <section className="max-w-3xl">
            <h2 className="mb-6 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
              About this project
            </h2>

            <div className="whitespace-pre-wrap text-sm leading-8 text-text-secondary sm:text-base">
              {project.description || project.summary || 'No detailed description has been added yet.'}
            </div>
          </section>

          <aside className="space-y-8">
            {project.technologies?.length > 0 && (
              <div>
                <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
                  Technologies
                </h2>
                <div className="flex flex-wrap gap-2">
                  {project.technologies.map((technology) => (
                    <span
                      key={technology}
                      className="border border-border px-3 py-2 font-mono text-[10px] text-text-secondary"
                    >
                      {technology}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(project.started_on || project.completed_on) && (
              <div>
                <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
                  Timeline
                </h2>

                {project.started_on && (
                  <p className="text-sm text-text-secondary">
                    Started: {formatDate(project.started_on)}
                  </p>
                )}

                {project.completed_on && (
                  <p className="mt-2 text-sm text-text-secondary">
                    Completed: {formatDate(project.completed_on)}
                  </p>
                )}
              </div>
            )}
          </aside>
        </div>

        <section className="py-14">
          <h2 className="mb-8 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
            Related Events
          </h2>

          {events.length ? (
            <div className="divide-y divide-border border-y border-border">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="flex flex-col justify-between gap-5 py-7 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="mb-3 flex flex-wrap items-center gap-4 font-mono text-[10px] uppercase tracking-widest text-text-muted">
                      <span>{formatDate(event.event_date)}</span>
                      {event.category && <span className="text-[#E32636]">{event.category}</span>}
                    </div>

                    <h3 className="font-display text-2xl text-text-primary">
                      {event.title}
                    </h3>

                    {event.summary && (
                      <p className="mt-2 max-w-2xl text-sm text-text-secondary">
                        {event.summary}
                      </p>
                    )}
                  </div>

                  <Link
                    to={`/academic-events/${event.slug}`}
                    className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary hover:text-[#E32636]"
                  >
                    View Event Details <ArrowUpRight size={15} />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">
              No academic events have been linked to this project.
            </p>
          )}
        </section>
      </article>
    </main>
  )
}

export default ProjectDetails
