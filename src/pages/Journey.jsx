import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CalendarDays, CheckCircle2, Clock3, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react'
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
  const isAdmin = pathname.startsWith('/admin/')
  const [goals, setGoals] = useState([])
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expandedGoals, setExpandedGoals] = useState({})

  const loadJourney = useCallback(async () => {
    setLoading(true)
    setError('')

    const [
      { data: goalData, error: goalError },
      { data: entryData, error: entryError },
    ] = await Promise.all([
      supabase
        .from('goals')
        .select('id, title, description')
        .eq('is_public', true)
        .is('archived_at', null),

      supabase
        .from('journey_entries')
        .select('id, task_id, task_title_snapshot, goal_ids, completed_at')
        .order('completed_at', { ascending: false }),
    ])

    if (goalError || entryError) {
      setError(goalError?.message || entryError?.message || 'Could not load Journey.')
      setLoading(false)
      return
    }

    setGoals(goalData ?? [])
    setEntries(entryData ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    loadJourney()
  }, [loadJourney])

  const groupedHistory = useMemo(() => {
    const groups = (goals ?? []).map((goal) => {
      const history = (entries ?? [])
        .filter((entry) => (entry.goal_ids ?? []).includes(goal.id))
        .sort(
          (a, b) =>
            new Date(b.completed_at).getTime() -
            new Date(a.completed_at).getTime(),
        )

      return { ...goal, history }
    })
    .filter((goal) => goal.history.length > 0)
    .sort((a, b) => {
      const latestA = new Date(a.history[0].completed_at).getTime()
      const latestB = new Date(b.history[0].completed_at).getTime()
      return latestB - latestA
    })

    return groups
  }, [goals, entries])

  const totalCompletions = groupedHistory.reduce(
    (total, goal) => total + goal.history.length,
    0,
  )

  if (loading) {
    return (
      <main className={isAdmin ? "bg-[#090A0A] text-white" : "min-h-screen bg-[#090A0A] px-5 py-24 text-white md:px-10"}>
        <div className={isAdmin ? "flex items-center justify-center gap-3 py-16 text-sm text-neutral-500" : "mx-auto flex max-w-5xl items-center justify-center gap-3 py-32 text-sm text-neutral-500"}>
          <RefreshCw size={16} className="animate-spin" />
          Loading career journey...
        </div>
      </main>
    )
  }

  return (
    <main className={isAdmin ? "bg-[#090A0A] text-white" : "min-h-screen bg-[#090A0A] px-5 pb-24 pt-28 text-white md:px-10 md:pt-36"}>
      <div className={isAdmin ? "mx-0 w-full max-w-none" : "mx-auto max-w-5xl"}>
        <header className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-red-500">
            Journey · Career Progress
          </p>

          <h1 className={isAdmin ? "mt-2 text-3xl font-semibold tracking-tight md:text-4xl" : "mt-5 text-4xl font-semibold tracking-tight md:text-6xl"}>
            A continuous process.
          </h1>

          <p className={isAdmin ? "mt-3 max-w-2xl text-sm leading-6 text-neutral-400" : "mt-6 max-w-2xl text-sm leading-7 text-neutral-400 md:text-base"}>
            Every completed task is a record of progress. This is the evolving
            history of goals pursued, milestones reached, and work completed.
          </p>
        </header>

        <section className={isAdmin ? "mt-7 grid grid-cols-2 gap-3 border-y border-neutral-800 py-5 md:gap-8" : "mt-12 grid grid-cols-2 gap-3 border-y border-neutral-800 py-6 md:mt-16 md:gap-8"}>
          <div>
            <p className="text-xs uppercase tracking-wider text-neutral-500">
              Goals with progress
            </p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">
              {groupedHistory.length}
            </p>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider text-neutral-500">
              Recorded completions
            </p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">
              {totalCompletions}
            </p>
          </div>
        </section>

        {error ? (
          <div className="mt-12 border border-red-900/50 bg-red-950/10 p-6">
            <p className="text-sm text-red-400">{error}</p>
            <button
              type="button"
              onClick={loadJourney}
              className="mt-4 inline-flex items-center gap-2 text-xs text-neutral-300 hover:text-white"
            >
              <RefreshCw size={13} /> Try again
            </button>
          </div>
        ) : groupedHistory.length === 0 ? (
          <div className="mt-16 border border-dashed border-neutral-800 px-6 py-16 text-center">
            <CalendarDays size={25} className="mx-auto text-neutral-600" />
            <h2 className="mt-5 text-lg font-medium text-neutral-300">
              The journey is just beginning.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-neutral-500">
              Completed tasks from public Goals will appear here, preserving
              each completion as a separate milestone.
            </p>
          </div>
        ) : (
          <div className={isAdmin ? "mt-8 space-y-10" : "mt-12 space-y-14 md:mt-16"}>
            {groupedHistory.map((goal, goalIndex) => (
              <section key={goal.id} className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedGoals((current) => ({
                      ...current,
                      [goal.id]: !current[goal.id],
                    }))
                  }
                  aria-expanded={Boolean(expandedGoals[goal.id])}
                  className={`group flex w-full items-center justify-between gap-4 border border-neutral-800 bg-[#101212] px-4 py-4 text-left transition-all duration-200 hover:border-red-500/50 hover:bg-[#151818] md:px-5 ${expandedGoals[goal.id] ? "border-red-500/40 bg-[#141616]" : ""}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {expandedGoals[goal.id] ? (
                      <ChevronDown size={20} className="shrink-0 text-red-400" />
                    ) : (
                      <ChevronRight size={20} className="shrink-0 text-neutral-400 transition group-hover:text-red-400" />
                    )}

                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-red-500">
                        Goal {String(goalIndex + 1).padStart(2, '0')}
                      </p>

                      <h2 className="mt-2 break-words text-xl font-semibold text-neutral-100 md:text-2xl">
                        {goal.title}
                      </h2>

                      {goal.description && (
                        <p className="mt-2 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-neutral-500">
                          {goal.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    {goal.history.length}{' '}
                    {goal.history.length === 1 ? 'completion' : 'completions'}
                    <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider ${expandedGoals[goal.id] ? "text-red-400" : "text-neutral-500 group-hover:text-neutral-300"}`}>
                      {expandedGoals[goal.id] ? "Hide history" : "View history"}
                    </span>
                  </div>
                </button>

                {expandedGoals[goal.id] && (
                <ol className="mt-6 space-y-0">
                  {goal.history.map((entry, index) => (
                    <li
                      key={entry.id}
                      className="relative flex gap-4 pb-8 last:pb-0 md:gap-6"
                    >
                      <div className="relative flex w-5 shrink-0 justify-center">
                        <span className="absolute bottom-0 top-5 w-px bg-neutral-800 last:hidden" />
                        <span className="relative z-10 mt-1 flex h-5 w-5 items-center justify-center border border-red-900/70 bg-[#090A0A]">
                          <span className="h-1.5 w-1.5 bg-red-500" />
                        </span>
                      </div>

                      <article className="min-w-0 flex-1 border border-neutral-800 bg-[#101212] p-4 transition hover:border-neutral-700 md:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-red-400">
                            <CheckCircle2 size={13} />
                            Completed
                          </span>

                          <span className="inline-flex items-center gap-1.5 text-[11px] text-neutral-500">
                            <Clock3 size={12} />
                            {formatJourneyDate(entry.completed_at)}
                          </span>
                        </div>

                        <h3 className="mt-4 break-words text-sm font-medium leading-6 text-neutral-200 md:text-base">
                          {entry.task_title_snapshot || 'Completed task'}
                        </h3>

                        <p className="mt-2 text-[11px] text-neutral-600">
                          Completion {goal.history.length - index} ·{' '}
                          {formatJourneyDate(entry.completed_at)}
                        </p>
                      </article>
                    </li>
                  ))}
                </ol>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
