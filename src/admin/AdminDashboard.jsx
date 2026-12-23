import { useEffect, useState } from 'react'
import {
  Target,
  CheckCircle2,
  Activity,
  TrendingUp,
  Clock3,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'

const dateFormatter = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const relativeFormatter = new Intl.RelativeTimeFormat('en', {
  numeric: 'auto',
})

function formatDate(value) {
  if (!value) return '—'
  return dateFormatter.format(new Date(value))
}

function formatRelativeDate(value) {
  if (!value) return '—'

  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000)
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]

  for (const [unit, duration] of units) {
    if (Math.abs(seconds) >= duration) {
      return relativeFormatter.format(Math.round(seconds / duration), unit)
    }
  }

  return 'Just now'
}

function StatCard({ label, value, description, icon: Icon }) {
  return (
    <article className="border border-neutral-800 bg-[#111313] p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm text-neutral-400">{label}</p>
        <Icon size={18} className="text-red-500" />
      </div>

      <p className="mt-6 text-3xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>

      <p className="mt-2 text-xs text-neutral-500">{description}</p>
    </article>
  )
}

function EmptyState({ children }) {
  return (
    <div className="flex min-h-32 items-center justify-center border border-dashed border-neutral-800 px-5 text-center text-sm text-neutral-500">
      {children}
    </div>
  )
}

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadDashboard() {
    setLoading(true)
    setError('')

    try {
      const [goalsResult, tasksResult, journeyResult] = await Promise.all([
        supabase
          .from('goals')
          .select('id, title, status, last_activity_at, archived_at')
          .is('archived_at', null)
          .order('last_activity_at', { ascending: false }),

        supabase
          .from('tasks')
          .select('id, parent_task_id, status'),

        supabase
          .from('journey_entries')
          .select('id, task_title_snapshot, goal_ids, completed_at')
          .order('completed_at', { ascending: false })
          .limit(6),
      ])

      if (goalsResult.error) throw goalsResult.error
      if (tasksResult.error) throw tasksResult.error
      if (journeyResult.error) throw journeyResult.error

      const goals = goalsResult.data ?? []
      const tasks = tasksResult.data ?? []
      const journey = journeyResult.data ?? []

      // Count only leaf tasks, so nested parent tasks are not double-counted.
      // A shared task exists once in the tasks table and is counted once globally.
      const parentIds = new Set(
        tasks
          .map((task) => task.parent_task_id)
          .filter(Boolean),
      )

      const leafTasks = tasks.filter((task) => !parentIds.has(task.id))
      const completedTasks = leafTasks.filter(
        (task) => task.status === 'completed',
      ).length

      const goalMap = new Map(goals.map((goal) => [goal.id, goal]))

      const recentActivity = journey.map((entry) => ({
        ...entry,
        goalTitles: (entry.goal_ids ?? [])
          .map((id) => goalMap.get(id)?.title)
          .filter(Boolean),
      }))

      setDashboard({
        totalGoals: goals.length,
        activeGoals: goals.filter((goal) => goal.status === 'active').length,
        completedTasks,
        totalTasks: leafTasks.length,
        progress: leafTasks.length
          ? Math.round((completedTasks / leafTasks.length) * 100)
          : 0,
        lastActiveGoal: goals[0] ?? null,
        recentActivity,
      })
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center gap-3 text-sm text-neutral-400">
        <RefreshCw size={16} className="animate-spin" />
        Loading your dashboard...
      </div>
    )
  }

  if (error) {
    return (
      <section className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-red-500">
          Dashboard
        </p>
        <h2 className="mt-3 text-3xl font-semibold">Unable to load data</h2>
        <p role="alert" className="mt-4 text-sm leading-6 text-neutral-400">
          {error}
        </p>
        <button
          onClick={loadDashboard}
          className="mt-6 inline-flex items-center gap-2 bg-red-600 px-4 py-3 text-sm font-medium transition hover:bg-red-500"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </section>
    )
  }

  const {
    totalGoals,
    activeGoals,
    completedTasks,
    totalTasks,
    progress,
    lastActiveGoal,
    recentActivity,
  } = dashboard

  return (
    <section className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-red-500">
            Overview
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">
            Dashboard
          </h2>
          <p className="mt-2 text-sm text-neutral-500">
            Your career progress, at a glance.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 border border-neutral-800 px-4 py-2.5 text-xs text-neutral-300 transition hover:border-neutral-600 hover:text-white"
        >
          <RefreshCw size={14} />
          Refresh data
        </button>
      </div>

      <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Goals"
          value={totalGoals}
          description="Non-archived goals"
          icon={Target}
        />
        <StatCard
          label="Completed Tasks"
          value={completedTasks}
          description={`Out of ${totalTasks} leaf tasks`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Active Goals"
          value={activeGoals}
          description="Currently in progress"
          icon={Activity}
        />
        <StatCard
          label="Overall Progress"
          value={`${progress}%`}
          description="Based on unique leaf tasks"
          icon={TrendingUp}
        />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <article className="border border-neutral-800 bg-[#111313] p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
                Current focus
              </p>
              <h3 className="mt-2 text-lg font-semibold">
                Last Active Goal
              </h3>
            </div>
            <Clock3 size={19} className="text-red-500" />
          </div>

          {lastActiveGoal ? (
            <div className="mt-7">
              <h4 className="text-2xl font-semibold tracking-tight">
                {lastActiveGoal.title}
              </h4>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300">
                  {lastActiveGoal.status.replaceAll('_', ' ')}
                </span>
                <span className="text-xs text-neutral-500">
                  Updated {formatRelativeDate(lastActiveGoal.last_activity_at)}
                </span>
              </div>

              <div className="mt-7 border-t border-neutral-800 pt-4">
                <p className="text-xs text-neutral-500">
                  Last activity date
                </p>
                <p className="mt-1 text-sm text-neutral-300">
                  {formatDate(lastActiveGoal.last_activity_at)}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-6">
              <EmptyState>No goals have been created yet.</EmptyState>
            </div>
          )}
        </article>

        <article className="border border-neutral-800 bg-[#111313] p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
                Activity log
              </p>
              <h3 className="mt-2 text-lg font-semibold">Recent Activity</h3>
            </div>
            <ArrowUpRight size={19} className="text-red-500" />
          </div>

          {recentActivity.length ? (
            <div className="mt-5 divide-y divide-neutral-800">
              {recentActivity.map((entry) => (
                <div key={entry.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-neutral-200">
                        Completed: {entry.task_title_snapshot}
                      </p>

                      {entry.goalTitles.length > 0 && (
                        <p className="mt-1 text-xs text-neutral-500">
                          {entry.goalTitles.join(' · ')}
                        </p>
                      )}

                      <p className="mt-2 text-xs text-neutral-600">
                        {formatDate(entry.completed_at)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6">
              <EmptyState>No task completion activity yet.</EmptyState>
            </div>
          )}
        </article>
      </div>
    </section>
  )
}
