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
  ListChecks,
  Plus,} from 'lucide-react'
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
  pending: 'Pending',
}

function buildTaskTree(tasks) {
  const nodes = new Map(
    tasks.map((task) => [task.id, { ...task, children: [] }]),
  )

  const roots = []

  nodes.forEach((node) => {
    const parent = nodes.get(node.parent_task_id)

    if (parent) {
      parent.children.push(node)
    } else {
      roots.push(node)
    }
  })

  const sortNodes = (items) => {
    items.sort(
      (a, b) =>
        (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    )

    items.forEach((item) => sortNodes(item.children))
  }

  sortNodes(roots)
  return roots
}

function getTaskStats(tasks) {
  let total = 0
  let completed = 0

  function visit(task) {
    if (!task.children.length) {
      total += 1
      if (task.status === 'completed') completed += 1
      return
    }

    task.children.forEach(visit)
  }

  tasks.forEach(visit)

  return {
    total,
    completed,
    progress: total ? Math.round((completed / total) * 100) : 0,
  }
}

function RoadmapTask({
  task,
  taskKey,
  depth = 0,
  expandedTasks,
  toggleExpanded,
}) {
  const hasChildren = task.children.length > 0
  const expanded = Boolean(expandedTasks[taskKey])
  const stats = getTaskStats([task])
  const completed = task.status === 'completed'

  return (
    <div className={depth === 0 ? 'border border-border bg-background/40' : 'border-l border-border'}>
      <div
        className="flex items-start gap-3 px-4 py-4 sm:px-5"
        style={{ marginLeft: depth > 0 ? `${Math.min(depth, 5) * 12}px` : 0 }}
      >
        <div className="mt-0.5 shrink-0">
          {completed ? (
            <CheckCircle2 size={17} className="text-accent" />
          ) : (
            <Clock3 size={17} className="text-text-muted" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className={`break-words text-sm font-semibold leading-6 ${completed ? 'text-text-secondary' : 'text-text-primary'}`}>
              {task.title}
            </h4>
            <span
              className={`border px-2 py-1 text-[9px] font-semibold uppercase tracking-wider ${
                completed
                  ? 'border-accent/40 text-accent'
                  : 'border-border text-text-muted'
              }`}
            >
              {statusLabels[task.status] || task.status || 'Pending'}
            </span>
          </div>

          {task.description && (
            <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-text-muted">
              {task.description}
            </p>
          )}

          {hasChildren && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-[10px] uppercase tracking-wider text-text-muted">
                {stats.completed}/{stats.total} subtasks complete
              </span>
              <span className="text-[10px] tabular-nums text-text-muted">
                {stats.progress}%
              </span>
            </div>
          )}

          {hasChildren && (
            <div className="mt-2 h-1 max-w-xs overflow-hidden bg-border">
              <div
                className="h-full bg-accent transition-all"
                style={{ width: `${stats.progress}%` }}
              />
            </div>
          )}

          {hasChildren && (
            <button
              type="button"
              onClick={() => toggleExpanded(taskKey)}
              aria-expanded={expanded}
              className="mt-3 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-text-secondary transition-colors hover:text-accent"
            >
              {expanded ? 'Hide subtasks' : `View ${task.children.length} ${task.children.length === 1 ? 'subtask' : 'subtasks'}`}
              {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            </button>
          )}
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="space-y-2 border-t border-border px-3 py-3 sm:px-4">
          {task.children.map((child, childIndex) => {
            const childKey = `${taskKey}.${childIndex}`

            return (
              <RoadmapTask
                key={childKey}
                task={child}
                taskKey={childKey}
                depth={depth + 1}
                expandedTasks={expandedTasks}
                toggleExpanded={toggleExpanded}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function Journey() {
  const { pathname } = useLocation()
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/')

  const [goals, setGoals] = useState([])
  const [entries, setEntries] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expandedGoals, setExpandedGoals] = useState({})
  const [expandedRoadmaps, setExpandedRoadmaps] = useState({})
  const [expandedTasks, setExpandedTasks] = useState({})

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

      const visibleGoals = goalData ?? []
      const goalIds = visibleGoals.map((goal) => goal.id)

      let taskData = []

      if (goalIds.length) {
        const { data: links, error: linkError } = await supabase
          .from('task_goals')
          .select('goal_id, task_id')
          .in('goal_id', goalIds)

        if (linkError) throw linkError

        const taskIds = [...new Set((links ?? []).map((link) => link.task_id))]

        if (taskIds.length) {
          const { data: fetchedTasks, error: taskError } = await supabase
            .from('tasks')
            .select('id, title, description, parent_task_id, status, sort_order, created_at')
            .in('id', taskIds)
            .order('sort_order', { ascending: true })

          if (taskError) throw taskError

          taskData = (fetchedTasks ?? []).map((task) => ({
            ...task,
            goal_id: (links ?? []).find((link) => link.task_id === task.id)?.goal_id,
          }))
        }
      }

      setGoals(visibleGoals)
      setEntries(entryData ?? [])
      setTasks(taskData)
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

        const goalTasks = tasks.filter((task) => task.goal_id === goal.id)
        const taskTree = buildTaskTree(goalTasks)
        const taskStats = getTaskStats(taskTree)

        return {
          ...goal,
          history,
          taskTree,
          taskStats,
        }
      })
      .sort((a, b) => {
        const aDate = a.history[0]?.completed_at ?? a.created_at
        const bDate = b.history[0]?.completed_at ?? b.created_at
        return new Date(bDate).getTime() - new Date(aDate).getTime()
      })
  }, [goals, entries, tasks])

  const totalCompletions = journeyGoals.reduce(
    (total, goal) => total + goal.history.length,
    0,
  )

  const totalTasks = journeyGoals.reduce(
    (total, goal) => total + goal.taskStats.total,
    0,
  )

  const completedTasks = journeyGoals.reduce(
    (total, goal) => total + goal.taskStats.completed,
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
                        Started {formatJourneyDate(goal.created_at)}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.12em] text-text-muted">
                        {goal.history.length} {goal.history.length === 1 ? 'Milestone' : 'Milestones'} completed
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const nextExpanded = !expandedRoadmaps[goal.id]

                        if (!nextExpanded) {
                          setExpandedTasks((current) => {
                            const nextTasks = { ...current }

                            const resetTree = (node, taskKey) => {
                              delete nextTasks[taskKey]
                              node.children.forEach((child, index) => {
                                resetTree(child, `${taskKey}.${index}`)
                              })
                            }

                            goal.taskTree.forEach((task, index) => {
                              resetTree(task, `${goal.id}.${index}`)
                            })

                            return nextTasks
                          })
                        }

                        setExpandedRoadmaps((current) => ({
                          ...current,
                          [goal.id]: nextExpanded,
                        }))
                      }}

                          return {
                            ...current,
                            [goal.id]: nextExpanded,
                          }
                        })
                      }
                      aria-expanded={Boolean(expandedRoadmaps[goal.id])}
                      className="mt-8 flex w-full items-center justify-between gap-4 border border-border bg-background/70 px-5 py-4 text-left transition-all hover:border-accent/60 hover:bg-accent/5 group"
                    >
                      <span className="flex min-w-0 items-center gap-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-accent/30 bg-accent/5 text-accent">
                          <ListChecks size={18} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-text-primary group-hover:text-accent">
                            {expandedRoadmaps[goal.id] ? 'Hide Learning Roadmap' : 'View Learning Roadmap'}
                          </span>
                          <span className="mt-1 block text-xs text-text-muted">
                            {goal.taskStats.total} learning tasks · {goal.taskStats.completed} completed · {goal.taskStats.progress}% progress
                          </span>
                        </span>
                      </span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-border text-text-secondary transition-colors group-hover:border-accent group-hover:text-accent">
                        {expandedRoadmaps[goal.id] ? <ChevronDown size={16} /> : <Plus size={16} />}
                      </span>
                    </button>

                    {expandedRoadmaps[goal.id] && (
                      <>
                      <div className="mt-8 border-t border-border pt-7">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-text-muted">
                              <ListChecks size={14} className="text-accent" />
                              Learning Roadmap
                            </p>
                            <p className="mt-2 text-xs text-text-secondary">
                              {goal.taskStats.completed} of {goal.taskStats.total} learning tasks completed
                            </p>
                          </div>
                          <span className="text-sm font-semibold tabular-nums text-text-primary">
                            {goal.taskStats.progress}%
                          </span>
                        </div>
  
                        <div className="mt-4 h-1.5 overflow-hidden bg-border">
                          <div
                            className="h-full bg-accent transition-all"
                            style={{ width: `${goal.taskStats.progress}%` }}
                          />
                        </div>
  
                        {goal.taskTree.length > 0 ? (
                          <div className="mt-6 space-y-3">
                            {goal.taskTree.map((task, taskIndex) => (
                              <div key={task.id}>
                                <div className="mb-2 flex items-center justify-between gap-3">
                                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                                    Phase {String(taskIndex + 1).padStart(2, '0')}
                                  </span>
                                  {task.children.length > 0 && (
                                    <span className="text-[10px] tabular-nums text-text-muted">
                                      {getTaskStats([task]).progress}% complete
                                    </span>
                                  )}
                                </div>
                                <RoadmapTask
                                  task={task}
                                  taskKey={`${goal.id}.${taskIndex}`}
                                  expandedTasks={expandedTasks}
                                  toggleExpanded={(taskKey) =>
                                    setExpandedTasks((current) => ({
                                      ...current,
                                      [taskKey]: !current[taskKey],
                                    }))
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-5 border-l border-border py-2 pl-4 text-sm leading-6 text-text-muted">
                            No learning tasks have been added to this Goal yet.
                          </p>
                        )}
                      </div>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGoals((current) => ({
                          ...current,
                          [goal.id]: !current[goal.id],
                        }))
                      }
                      aria-expanded={expanded}
                      className="mt-4 flex w-full items-center justify-between gap-4 border border-border bg-background/70 px-5 py-4 text-left transition-all hover:border-accent/60 hover:bg-accent/5 group"
                    >
                      <span className="flex min-w-0 items-center gap-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-accent/30 bg-accent/5 text-accent">
                          <Clock3 size={18} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-text-primary group-hover:text-accent">
                            {expanded ? 'Hide Completed Milestones' : 'View Completed Milestones'}
                          </span>
                          <span className="mt-1 block text-xs text-text-muted">
                            {goal.history.length} recorded {goal.history.length === 1 ? 'milestone' : 'milestones'} · View completion history
                          </span>
                        </span>
                      </span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-border text-text-secondary transition-colors group-hover:border-accent group-hover:text-accent">
                        {expanded ? <ChevronDown size={16} /> : <Plus size={16} />}
                      </span>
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
