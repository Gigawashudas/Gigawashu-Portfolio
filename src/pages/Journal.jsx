import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, BookOpen } from 'lucide-react'
import { supabase } from '../lib/supabase.js'

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
}

export default function Journal() {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadEntries() {
      const { data, error: queryError } = await supabase
        .from('journal_entries')
        .select('id, title, slug, excerpt, content, published_at, created_at')
        .eq('status', 'published')
        .order('published_at', { ascending: false })

      if (!active) return

      if (queryError) {
        setError(queryError.message)
      } else {
        setEntries(data ?? [])
      }

      setLoading(false)
    }

    loadEntries()

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="page-container py-16 md:py-24">
      <header className="max-w-3xl border-b border-border pb-10 md:pb-14">
        <p className="text-sm text-text-muted">Writing, learning and reflection</p>
        <h1 className="mt-4 text-5xl font-semibold tracking-tight text-text-primary md:text-7xl">
          Journal<span className="text-accent">.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-8 text-text-secondary">
          Notes from the process of learning, building, researching and growing.
          Ideas worth exploring, lessons worth keeping.
        </p>
      </header>

      <section className="mt-8 md:mt-12">
        {loading ? (
          <p className="py-12 text-sm text-text-muted">Loading entries...</p>
        ) : error ? (
          <p className="py-12 text-sm text-red-500">{error}</p>
        ) : entries.length === 0 ? (
          <div className="py-16 text-center">
            <BookOpen size={28} className="mx-auto text-text-muted" />
            <p className="mt-4 text-sm text-text-secondary">
              No journal entries have been published yet.
            </p>
          </div>
        ) : (
          <div>
            {entries.map((entry, index) => (
              <article
                key={entry.id}
                className="border-b border-border py-8 first:pt-0 md:py-10"
              >
                <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
                  <time dateTime={entry.published_at || entry.created_at}>
                    {formatDate(entry.published_at || entry.created_at)}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span>Entry {String(entries.length - index).padStart(2, '0')}</span>
                </div>

                <h2 className="mt-4 text-2xl font-semibold tracking-tight text-text-primary md:text-3xl">
                  {entry.title}
                </h2>

                {entry.excerpt && (
                  <p className="mt-3 max-w-3xl text-base leading-7 text-text-secondary">
                    {entry.excerpt}
                  </p>
                )}

                {entry.content && (
                  <div className="mt-6 max-w-3xl whitespace-pre-wrap text-sm leading-8 text-text-secondary">
                    {entry.content}
                  </div>
                )}

                <Link
                  to={`/journal/${entry.slug}`}
                  className="mt-5 inline-flex items-center gap-2 text-sm text-text-muted transition hover:text-accent"
                >
                  Entry link <ArrowUpRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
