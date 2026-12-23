import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays } from 'lucide-react'
import { supabase } from '../lib/supabase.js'

function AcademicEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadEvents() {
      const { data, error } = await supabase
        .from('academic_events')
        .select('id, title, slug, event_date, category, summary')
        .eq('visibility', 'published')
        .order('event_date', { ascending: false })

      if (!active) return

      if (error) setError(error.message)
      else setEvents(data || [])

      setLoading(false)
    }

    loadEvents()
    return () => { active = false }
  }, [])

  return (
    <main className="page-container min-h-[70vh] py-20 sm:py-28">
      <header className="mb-20 border-b border-border pb-12">
        <p className="mb-8 font-mono text-xs uppercase tracking-[0.25em] text-text-muted">
          ACADEMIC ARCHIVE
        </p>
        <h1 className="font-display text-6xl font-normal leading-[0.95] tracking-tight text-text-primary sm:text-7xl md:text-8xl">
          Academic<br />
          <span className="text-[#E32636]">Events.</span>
        </h1>
        <p className="mt-8 max-w-xl text-sm leading-7 text-text-secondary md:text-base">
          A record of academic experiences, conferences, competitions,
          workshops and milestones that shaped the learning journey.
        </p>
      </header>

      <div className="mb-8 flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-widest text-text-muted">
          Selected academic experiences
        </p>
        <span className="font-mono text-xs text-text-muted">
          {events.length.toString().padStart(2, '0')} ENTRIES
        </span>
      </div>

      {loading ? (
        <p className="py-16 text-sm text-text-muted">Loading academic events...</p>
      ) : error ? (
        <p className="py-16 text-sm text-[#E32636]">Unable to load events: {error}</p>
      ) : events.length === 0 ? (
        <div className="border-y border-border py-20">
          <p className="font-display text-3xl text-text-primary">The archive is being built.</p>
          <p className="mt-3 text-sm text-text-muted">
            Published academic events will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {events.map((event, index) => (
            <article key={event.id} className="grid gap-5 py-9 md:grid-cols-[100px_1fr_auto] md:items-start md:gap-10">
              <span className="font-mono text-xs text-text-muted">
                {String(index + 1).padStart(2, '0')}
              </span>

              <div>
                <div className="mb-4 flex flex-wrap items-center gap-4 font-mono text-[10px] uppercase tracking-widest text-text-muted">
                  <span className="flex items-center gap-2">
                    <CalendarDays size={13} />
                    {new Date(`${event.event_date}T00:00:00`).toLocaleDateString('en-US', {
                      day: '2-digit', month: 'long', year: 'numeric',
                    })}
                  </span>
                  {event.category && <span className="text-[#E32636]">{event.category}</span>}
                </div>

                <h2 className="max-w-3xl font-display text-3xl leading-tight text-text-primary sm:text-4xl">
                  {event.title}
                </h2>

                {event.summary && (
                  <p className="mt-4 max-w-2xl text-sm leading-7 text-text-secondary">
                    {event.summary}
                  </p>
                )}
              </div>

              <Link
                to={`/academic-events/${event.slug}`}
                className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary transition-colors hover:text-[#E32636] md:mt-2"
              >
                View details
                <ArrowUpRight size={15} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

export default AcademicEvents
