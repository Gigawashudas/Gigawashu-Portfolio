import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ChevronDown,
  ChevronRight,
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
          .select('id, title, description, status, created_at')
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

  const groupedHistory = useMemo(() => {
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

  const totalCompletions = groupedHistory.reduce(
    (total, goal) => total + goal.history.length,
    0,
  )

  const pageClass = isAdmin
    ? 'w-full'
    : 'page-container min-h-[70vh] py-20 sm:py-28'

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
      <header className="mb-14 border-b border-border pb-10 sm:mb-16 sm:pb-12">
        <p className="mb-7 text-xs font-semibold uppercase tracking-[0.25em] text-text-muted">
          CAREER JOURNEY
        </p>

        <h1 className="font-display text-5xl font-normal leading-[0.98] tracking-tight text-text-primary sm:text-7xl md:text-8xl">
          A continuous
          <br />
          <span className="text-accent">process.</span>
        </h1>

        <p className="mt-7 max-w-xl text-sm leading-7 text-text-secondary md:text-base">
          Every completed task is a record of progress. A growing history of
          goals pursued, milestones reached, and work completed.
        </p>
      </header>

      <section className="mb-14 grid grid-cols-2 border-y border-border sm:mb-16">
        <div className="py-6 pr-5 sm:py-8">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-text-muted sm:text-xs">
            Published goals
          </p>
          <p className="mt-3 text-4xl font-normal tracking-tight text-text-primary tabular-nums sm:text-5xl">
            {String(goals.length).padStart(2, '0')}
          </p>
        </div>

        <div className="border-l border-border py-6 pl-5 sm:py-8 sm:pl-8">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-text-muted sm:text-xs">
            Recorded completions
          </p>
          <p className="mt-3 text-4xl font-normal tracking-tight text-text-primary tabular-nums sm:text-5xl">
            {String(totalCompletions).padStart(2, '0')}
          </p>
        </div>
      </section>

      <div className="mb-6 flex items-center justify-between gap-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-text-muted">
          Completed milestones
        </p>
        <span className="text-[10px] uppercase tracking-wider text-text-muted">
          {String(totalCompletions).padStart(2, '0')} RECORDS
        </span>
      </div>

      {error ? (
        <div className="border-y border-border py-12">
          <p className="text-sm text-accent">
            Unable to load journey: {error}
          </p>
          <button
            type="button"
            onClick={loadJourney}
            className="mt-5 inline-flex items-center gap-2 text-xs text-text-secondary transition-colors hover:text-accent"
          >
            <RefreshCw size={13} />
            Try again
          </button>
        </div>
      ) : goals.length === 0 ? (
        <div className="border-y border-border py-16 sm:py-20">
          <CalendarDays size={22} className="mb-6 text-text-muted" />
          <h2 className="text-2xl font-normal tracking-tight text-text-primary sm:text-3xl">
            The journey is just beginning.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-7 text-text-muted">
            Completed tasks from public Goals will appear here, preserving
            each completion as a separate milestone.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {groupedHistory.map((goal, goalIndex) => {
            const expanded = Boolean(expandedGoals[goal.id])

            return (
              <section key={goal.id}>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedGoals((current) => ({
                      ...current,
                      [goal.id]: !current[goal.id],
                    }))
                  }
                  aria-expanded={expanded}
                  className="group grid w-full grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 py-7 text-left transition-colors sm:grid-cols-[60px_minmax(0,1fr)_auto] sm:gap-6 sm:py-9"
                >
                  <span className="text-xs tabular-nums text-text-muted">
                    {String(goalIndex + 1).padStart(2, '0')}
                  </span>

                  <div className="min-w-0">
                    <h2 className="break-words text-xl font-medium leading-tight text-text-primary transition-colors group-hover:text-accent sm:text-2xl md:text-3xl">
                      {goal.title}
                    </h2>
                    {goal.description && (
                      <p className="mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-text-muted">
                        {goal.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 sm:gap-5">
                    <span className="hidden text-xs text-text-muted sm:inline">
                      {goal.history.length}{' '}
                      {goal.history.length === 1 ? 'completion' : 'completions'}
                    </span>
                    <span className="text-xs text-text-muted sm:hidden">
                      {goal.history.length}
                    </span>
                    {expanded ? (
                      <ChevronDown size={18} className="text-accent" />
                    ) : (
                      <ChevronRight
                        size={18}
                        className="text-text-muted transition-colors group-hover:text-accent"
                      />
                    )}
                  </div>
                </button>

                {expanded && (
                  <div className="grid grid-cols-[32px_minmax(0,1fr)] gap-3 pb-8 sm:grid-cols-[60px_minmax(0,1fr)] sm:gap-6 sm:pb-10">
                    <div />
                    {goal.history.length > 0 ? (
                      <ol className="border-l border-border">
                        {goal.history.map((entry, index) => (
                          <li
                            key={entry.id}
                            className="relative pb-8 pl-5 last:pb-0 sm:pl-7"
                          >
                            <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 bg-accent" />

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                              <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                                <CheckCircle2 size={13} />
                                Completed
                              </span>
                              <span className="text-[10px] uppercase tracking-wider text-text-muted">
                                Record {String(index + 1).padStart(2, '0')}
                              </span>
                            </div>

                            <h3 className="mt-3 break-words text-base font-medium leading-6 text-text-primary sm:text-lg">
                              {entry.task_title_snapshot || 'Completed task'}
                            </h3>

                            <p className="mt-3 inline-flex flex-wrap items-center gap-2 text-xs leading-5 text-text-muted">
                              <Clock3 size={13} />
                              {formatJourneyDate(entry.completed_at)}
                            </p>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="border-l border-border py-2 pl-5 text-sm text-text-muted sm:pl-7">
                        No completed milestones yet. Progress will appear here as tasks are completed.
                      </p>
                    )}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}
    </main>
  )
}
