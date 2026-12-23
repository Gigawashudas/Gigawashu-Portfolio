import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, CalendarDays, FileText, Image as ImageIcon } from 'lucide-react'
import { supabase } from '../lib/supabase.js'

function AcademicEventDetails() {
  const { slug } = useParams()
  const [event, setEvent] = useState(null)
  const [media, setMedia] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadEvent() {
      const { data: eventData, error: eventError } = await supabase
        .from('academic_events')
        .select('*')
        .eq('slug', slug)
        .eq('visibility', 'published')
        .maybeSingle()

      if (!active) return

      if (eventError || !eventData) {
        setError(eventError?.message || 'This academic event could not be found.')
        setLoading(false)
        return
      }

      setEvent(eventData)

      const [{ data: mediaData, error: mediaError }, { data: linksData, error: linksError }] =
        await Promise.all([
          supabase
            .from('academic_event_media')
            .select('*')
            .eq('event_id', eventData.id)
            .order('sort_order'),
          supabase
            .from('event_projects')
            .select('project_id')
            .eq('event_id', eventData.id),
        ])

      if (!active) return

      if (mediaError) setError(mediaError.message)
      else setMedia(mediaData || [])

      if (linksError) setError(linksError.message)

      const projectIds = (linksData || []).map((item) => item.project_id)

      if (projectIds.length) {
        const { data: projectData, error: projectError } = await supabase
          .from('projects')
          .select('id, title, slug, summary')
          .in('id', projectIds)
          .eq('visibility', 'published')

        if (!active) return

        if (projectError) setError(projectError.message)
        else setProjects(projectData || [])
      }

      setLoading(false)
    }

    loadEvent()
    return () => { active = false }
  }, [slug])

  if (loading) {
    return <main className="page-container min-h-[70vh] py-24 text-sm text-text-muted">Loading event...</main>
  }

  if (error && !event) {
    return (
      <main className="page-container min-h-[70vh] py-24">
        <p className="text-sm text-[#E32636]">{error}</p>
        <Link to="/academic-events" className="mt-8 inline-flex items-center gap-2 text-sm text-text-primary">
          <ArrowLeft size={16} /> Back to Academic Events
        </Link>
      </main>
    )
  }

  if (!event) return null

  const formattedDate = new Date(`${event.event_date}T00:00:00`).toLocaleDateString('en-US', {
    day: '2-digit', month: 'long', year: 'numeric',
  })

  return (
    <main className="page-container min-h-[70vh] py-16 sm:py-24">
      <Link
        to="/academic-events"
        className="mb-16 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-muted transition-colors hover:text-[#E32636]"
      >
        <ArrowLeft size={15} /> All Academic Events
      </Link>

      <article>
        <header className="max-w-4xl border-b border-border pb-12">
          <div className="mb-6 flex flex-wrap items-center gap-5 font-mono text-[10px] uppercase tracking-widest text-text-muted">
            <span className="flex items-center gap-2">
              <CalendarDays size={13} /> {formattedDate}
            </span>
            {event.category && <span className="text-[#E32636]">{event.category}</span>}
          </div>

          <h1 className="font-display text-5xl font-normal leading-[1.02] tracking-tight text-text-primary sm:text-6xl md:text-7xl">
            {event.title}
          </h1>

          {event.summary && (
            <p className="mt-8 max-w-2xl text-base leading-8 text-text-secondary">
              {event.summary}
            </p>
          )}
        </header>

        {event.description && (
          <section className="max-w-3xl py-14">
            <h2 className="mb-6 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
              About this event
            </h2>
            <div className="whitespace-pre-wrap text-sm leading-8 text-text-secondary sm:text-base">
              {event.description}
            </div>
          </section>
        )}

        {event.notes && (
          <section className="max-w-3xl border-l-2 border-[#E32636] py-2 pl-6">
            <p className="font-mono text-[10px] uppercase tracking-widest text-text-muted">Notes</p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-text-secondary">{event.notes}</p>
          </section>
        )}

        {media.length > 0 && (
          <section className="border-t border-border py-14">
            <h2 className="mb-8 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
              Event archive / Media
            </h2>

            <div className="grid gap-6 sm:grid-cols-2">
              {media.map((item) => {
                const { data } = supabase.storage
                  .from('academic-event-media')
                  .getPublicUrl(item.storage_path)

                const isImage = item.media_type === 'image'

                return (
                  <a
                    key={item.id}
                    href={data.publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group block overflow-hidden border border-border"
                  >
                    {isImage ? (
                      <img src={data.publicUrl} alt={item.caption || item.file_name} className="max-h-[480px] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
                    ) : (
                      <div className="flex min-h-32 items-center gap-4 p-6">
                        <FileText size={24} className="text-[#E32636]" />
                        <span className="min-w-0 flex-1 truncate text-sm text-text-primary">{item.file_name}</span>
                        <ArrowUpRight size={16} className="text-text-muted" />
                      </div>
                    )}
                    {isImage && (
                      <p className="flex items-center gap-2 p-4 text-xs text-text-secondary">
                        <ImageIcon size={13} /> {item.caption || item.file_name}
                      </p>
                    )}
                  </a>
                )
              })}
            </div>
          </section>
        )}

        <section className="border-t border-border py-14">
          <h2 className="mb-8 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
            Related Projects
          </h2>

          {projects.length ? (
            <div className="divide-y divide-border border-y border-border">
              {projects.map((project) => (
                <div key={project.id} className="flex flex-col justify-between gap-5 py-7 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-display text-2xl text-text-primary">{project.title}</h3>
                    {project.summary && <p className="mt-2 text-sm text-text-secondary">{project.summary}</p>}
                  </div>
                  <Link
                    to={`/projects/${project.slug}`}
                    className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary hover:text-[#E32636]"
                  >
                    View Project Details <ArrowUpRight size={15} />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">No related projects have been linked to this event.</p>
          )}
        </section>
      </article>
    </main>
  )
}

export default AcademicEventDetails
