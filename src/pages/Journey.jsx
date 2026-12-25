import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Target,
  ArrowUpRight,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'

function formatJourneyDate(value) {
  if (!value) return 'Date unavailable'

  return new Intl.DateTimeFormat('en-BD', {
    timeZone: 'Asia/Dhaka',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(value))
}

const statusLabels = {
  not_started: 'Not started',
  active: 'Active',
  on_hold: 'On hold',
  completed: 'Completed',
}

export default function Journey() {
  const { pathname } = useLocation()
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/')

  const [goals, setGoals] = useState([])
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expandedGoals, setExpandedGoals] = useState({})

  const loadJourney = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [
        { data: goalData, error: goalError },
        { data: entryData, error: entryError },
      ] = await Promise.all([
        supabase
          .from('goals')
          .select('id, title, description, status, category, goal_type, created_at')
          .eq('is_public', true)
          .is('archived_at', null),

        supabase
          .from('journey_entries')
          .select('id, task_id, task_title_snapshot, goal_ids, completed_at')
          .order('completed_at', { ascending: false }),
      ])

      if (goalError) throw goalError
      if (entryError) throw entryError

      setGoals(goalData ?? [])
      setEntries(entryData ?? [])
    } catch (err) {
      setError(err.message || 'Could not load Journey.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadJourney()
  }, [loadJourney])

  const journeyGoals = useMemo(() => {
    return goals
      .map((goal) => {
        const history = entries
          .filter((entry) => (entry.goal_ids ?? []).includes(goal.id))
          .sort(
            (a, b) =>
              new Date(b.completed_at).getTime() -
              new Date(a.completed_at).getTime(),
          )

        return { ...goal, history }
      })
      .sort((a, b) => {
        const aDate = a.history[0]?.completed_at ?? a.created_at
        const bDate = b.history[0]?.completed_at ?? b.created_at
        return new Date(bDate).getTime() - new Date(aDate).getTime()
      })
  }, [goals, entries])

  const totalCompletions = journeyGoals.reduce(
    (total, goal) => total + goal.history.length,
    0,
  )

  const pageClass = isAdmin
    ? 'w-full'
    : 'page-container min-h-[70vh] py-16 sm:py-24'

  if (loading) {
    return (
      <main className={pageClass}>
        <div className="flex items-center gap-3 py-24 text-sm text-text-muted">
          <RefreshCw size={15} className="animate-spin" />
          Loading career journey...
        </div>
      </main>
    )
  }

  return (
    <main className={pageClass}>
      <header className="mb-12 border-b border-border pb-10 sm:mb-16 sm:pb-12">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-text-muted">
            Career Journey / 2026
          </p>
          <span className="border border-border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-text-secondary">
            {String(journeyGoals.filter((goal) => goal.status === 'active').length).padStart(2, '0')} Active Goals
          </span>
        </div>

        <h1 className="text-5xl font-semibold leading-[1.02] tracking-tight text-text-primary sm:text-7xl md:text-8xl">
          The path
          <br />
          <span className="text-accent">I'm building.</span>
        </h1>

        <p className="mt-7 max-w-xl text-sm leading-7 text-text-secondary md:text-base">
          A record of ambitions, consistent effort, and milestones along the way.
          Every goal represents a direction; every completed task marks progress.
        </p>
      </header>

      <section className="mb-14 grid grid-cols-2 border-y border-border sm:mb-16">
        <div className="py-6 pr-5 sm:py-8">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-text-muted sm:text-xs">
            Published goals
          </p>
          <p className="mt-3 text-4xl font-semibold tracking-tight text-text-primary tabular-nums sm:text-5xl">
            {String(journeyGoals.length).padStart(2, '0')}
          </p>
        </div>

        <div className="border-l border-border py-6 pl-5 sm:py-8 sm:pl-8">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-text-muted sm:text-xs">
            Completed milestones
          </p>
          <p className="mt-3 text-4xl font-semibold tracking-tight text-text-primary tabular-nums sm:text-5xl">
            {String(totalCompletions).padStart(2, '0')}
          </p>
        </div>
      </section>

      <section>
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">
              Current objectives
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
              Goals in focus<span className="text-accent">.</span>
            </h2>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-text-muted">
            {String(journeyGoals.length).padStart(2, '0')} Goals
          </span>
        </div>

        {error ? (
          <div className="border-y border-border py-12">
            <p className="text-sm text-accent">Unable to load journey: {error}</p>
            <button
              type="button"
              onClick={loadJourney}
              className="mt-5 inline-flex items-center gap-2 text-xs text-text-secondary transition-colors hover:text-accent"
            >
              <RefreshCw size={13} />
              Try again
            </button>
          </div>
        ) : journeyGoals.length === 0 ? (
          <div className="border-y border-border py-16 sm:py-20">
            <Target size={24} className="mb-6 text-text-muted" />
            <h3 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
              The journey is just beginning.
            </h3>
            <p className="mt-4 max-w-md text-sm leading-7 text-text-muted">
              Published career goals will appear here as they are added.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {journeyGoals.map((goal, index) => {
              const expanded = Boolean(expandedGoals[goal.id])

              return (
                <article
                  key={goal.id}
                  className="relative overflow-hidden border border-border bg-surface/70 transition-colors hover:border-accent/50"
                >
                  <div className="absolute inset-y-0 left-0 w-1 bg-accent" />

                  <div className="p-5 pl-7 sm:p-8 sm:pl-10 md:p-10 md:pl-12">
                    <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="border border-accent/40 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                          {statusLabels[goal.status] || goal.status}
                        </span>
                        {goal.goal_type && (
                          <span className="border border-border px-3 py-1.5 text-[10px] uppercase tracking-[0.12em] text-text-muted">
                            {goal.goal_type}
                          </span>
                        )}
                      </div>
                      <span className="text-xs tabular-nums text-text-muted">
                        {String(index + 1).padStart(2, '0')} / {String(journeyGoals.length).padStart(2, '0')}
                      </span>
                    </div>

                    <h3 className="max-w-4xl break-words text-2xl font-semibold leading-tight tracking-tight text-text-primary sm:text-3xl md:text-4xl">
                      {goal.title}
                    </h3>

                    {goal.description && (
                      <p className="mt-5 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-text-secondary sm:text-base">
                        {goal.description}
                      </p>
                    )}

                    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-5">
                      {goal.category && (
                        <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                          <Target size={13} className="text-accent" />
                          {goal.category}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-text-muted">
                        <CalendarDays size={13} />
                        Started {formatJourneyDate(goal.created_at).split(',')[0]}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.12em] text-text-muted">
                        {goal.history.length} {goal.history.length === 1 ? 'Milestone' : 'Milestones'} completed
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGoals((current) => ({
                          ...current,
                          [goal.id]: !current[goal.id],
                        }))
                      }
                      aria-expanded={expanded}
                      className="mt-7 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.13em] text-text-primary transition-colors hover:text-accent"
                    >
                      {expanded ? 'Hide milestones' : 'View milestones'}
                      {expanded ? (
                        <ChevronDown size={15} />
                      ) : (
                        <ArrowUpRight size={15} />
                      )}
                    </button>

                    {expanded && (
                      <div className="mt-7 border-t border-border pt-7">
                        <p className="mb-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-text-muted">
                          Completed milestones
                        </p>

                        {goal.history.length > 0 ? (
                          <ol className="border-l border-border">
                            {goal.history.map((entry, entryIndex) => (
                              <li
                                key={entry.id}
                                className="relative pb-8 pl-5 last:pb-0 sm:pl-7"
                              >
                                <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 bg-accent" />
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                  <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                                    <CheckCircle2 size={13} />
                                    Completed
                                  </span>
                                  <span className="text-[10px] uppercase tracking-wider text-text-muted">
                                    Record {String(entryIndex + 1).padStart(2, '0')}
                                  </span>
                                </div>
                                <h4 className="mt-3 break-words text-base font-medium leading-6 text-text-primary sm:text-lg">
                                  {entry.task_title_snapshot || 'Completed task'}
                                </h4>
                                <p className="mt-3 inline-flex flex-wrap items-center gap-2 text-xs leading-5 text-text-muted">
                                  <Clock3 size={13} />
                                  {formatJourneyDate(entry.completed_at)}
                                </p>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <p className="border-l border-border py-2 pl-5 text-sm leading-6 text-text-muted sm:pl-7">
                            No completed milestones yet. Progress will appear here as tasks are completed.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}
