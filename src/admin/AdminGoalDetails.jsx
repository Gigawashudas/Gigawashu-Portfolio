import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, RefreshCw, Target } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'
import GoalTaskTree from './GoalTaskTree.jsx'

function formatDate(value) {
  if (!value) return 'Not recorded'
  return new Intl.DateTimeFormat('en-BD', {
    timeZone: 'Asia/Dhaka',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

const eventLabels = {
  created: 'Goal created',
  updated: 'Goal details updated',
  completed: 'Goal completed',
  reopened: 'Goal reopened',
  status_changed: 'Goal status changed',
}

export default function AdminGoalDetails() {
  const { goalId } = useParams()
  const { showToast } = useToast()
  const [goal, setGoal] = useState(null)
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)

    const [{ data: goalData, error: goalError }, { data: activityData, error: activityError }] =
      await Promise.all([
        supabase.from('goals').select('*').eq('id', goalId).maybeSingle(),
        supabase
          .from('goal_activity_entries')
          .select('id, event_type, details, occurred_at')
          .eq('goal_id', goalId)
          .order('occurred_at', { ascending: false }),
      ])

    if (goalError) showToast('error', goalError.message)
    else setGoal(goalData)

    if (activityError) showToast('error', activityError.message)
    else setActivity(activityData ?? [])

    setLoading(false)
  }, [goalId, showToast])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-neutral-500">
        <RefreshCw size={16} className="animate-spin" /> Loading Goal details...
      </div>
    )
  }

  if (!goal) {
    return <div className="p-6 text-sm text-neutral-400">Goal not found.</div>
  }

  return (
    <section className="min-w-0 space-y-5 sm:space-y-6">
      <Link
        to="/admin/goals"
        className="inline-flex items-center gap-2 text-sm text-neutral-400 transition hover:text-white"
      >
        <ArrowLeft size={16} /> Back to Goals
      </Link>

      <header className="min-w-0 border border-neutral-800 bg-[#111313] p-4 sm:p-6 md:p-8">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-red-400">
          <Target size={15} /> Goal Details
        </div>
        <h1 className="mt-4 break-words text-2xl font-semibold text-white [overflow-wrap:anywhere] md:text-3xl">
          {goal.title}
        </h1>
        {goal.description && (
          <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-neutral-400">
            {goal.description}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2 text-xs">
          <span className="border border-neutral-700 px-3 py-1.5 text-neutral-300">
            {goal.status?.replaceAll('_', ' ')}
          </span>
          <span className="border border-neutral-700 px-3 py-1.5 text-neutral-400">
            {goal.archived_at ? 'Archived' : 'Not archived'}
          </span>
          <span className="border border-neutral-700 px-3 py-1.5 text-neutral-400">
            {goal.is_public ? 'Public' : 'Private'}
          </span>
        </div>
      </header>

      <section className="min-w-0 border border-neutral-800 bg-[#111313] p-4 sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-neutral-200">Tasks & Subtasks</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Manage this goal's tasks, subtasks and progress.
          </p>
        </div>
        <GoalTaskTree
          goalId={goal.id}
          archived={Boolean(goal.archived_at)}
        />
      </section>


      <section className="min-w-0 border border-neutral-800 bg-[#111313] p-4 sm:p-6">
        <h2 className="text-sm font-semibold text-neutral-200">Goal Timeline</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {[
            ['Created', goal.created_at],
            ['Last updated', goal.updated_at],
            ['Completed', goal.completed_at],
            ['Last activity', goal.last_activity_at],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-neutral-600">{label}</p>
              <p className="mt-1 break-words text-sm text-neutral-300">{formatDate(value)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="min-w-0 border border-neutral-800 bg-[#111313] p-4 sm:p-6">
        <h2 className="text-sm font-semibold text-neutral-200">Permanent Activity History</h2>
        {activity.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-600">No activity recorded yet.</p>
        ) : (
          <ol className="mt-5 space-y-4">
            {activity.map((entry) => (
              <li key={entry.id} className="flex min-w-0 gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
                <div>
                  <p className="text-sm text-neutral-300">
                    {eventLabels[entry.event_type] ?? entry.event_type}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">
                    {formatDate(entry.occurred_at)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  )
}
