import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, CheckCircle2, Circle, RefreshCw } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'

function formatDate(value) {
  if (!value) return 'Not recorded'
  return new Intl.DateTimeFormat('en-BD', {
    timeZone: 'Asia/Dhaka',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

const eventLabels = {
  created: 'Task created',
  updated: 'Task details updated',
  completed: 'Task completed',
  reopened: 'Task reopened',
  status_changed: 'Task status changed',
}

export default function AdminTaskDetails() {
  const { goalId, taskId } = useParams()
  const { showToast } = useToast()
  const [task, setTask] = useState(null)
  const [goal, setGoal] = useState(null)
  const [activity, setActivity] = useState([])
  const [children, setChildren] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)

    const [
      { data: taskData, error: taskError },
      { data: activityData, error: activityError },
      { data: goalData, error: goalError },
    ] = await Promise.all([
      supabase.from('tasks').select('*').eq('id', taskId).maybeSingle(),
      supabase
        .from('task_activity_entries')
        .select('id, event_type, details, occurred_at')
        .eq('task_id', taskId)
        .order('occurred_at', { ascending: false }),
      goalId
        ? supabase.from('goals').select('id, title').eq('id', goalId).maybeSingle()
        : supabase
            .from('task_goals')
            .select('goal_id')
            .eq('task_id', taskId)
            .limit(1)
            .maybeSingle(),
    ])

    if (taskError) showToast('error', taskError.message)
    else setTask(taskData)

    if (activityError) showToast('error', activityError.message)
    else setActivity(activityData ?? [])

    if (goalError) showToast('error', goalError.message)
    else if (goalId) setGoal(goalData)
    else if (goalData?.goal_id) {
      const { data: linkedGoal, error: linkedGoalError } = await supabase
        .from('goals')
        .select('id, title')
        .eq('id', goalData.goal_id)
        .maybeSingle()

      if (linkedGoalError) showToast('error', linkedGoalError.message)
      setGoal(linkedGoal)
    } else {
      setGoal(null)
    }

    if (taskData) {
      const { data: childData, error: childError } = await supabase
        .from('tasks')
        .select('id, title, status')
        .eq('parent_task_id', taskId)
        .order('sort_order', { ascending: true })

      if (childError) showToast('error', childError.message)
      else setChildren(childData ?? [])
    }

    setLoading(false)
  }, [goalId, taskId, showToast])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-neutral-500">
        <RefreshCw size={16} className="animate-spin" /> Loading Task details...
      </div>
    )
  }

  if (!task) {
    return <div className="p-6 text-sm text-neutral-400">Task not found.</div>
  }

  const completionCount = activity.filter((item) => item.event_type === 'completed').length
  const reopenCount = activity.filter((item) => item.event_type === 'reopened').length

  return (
    <section className="space-y-6">
      <Link
        to={goal ? `/admin/goals/${goal.id}` : '/admin/projects'}
        className="inline-flex items-center gap-2 text-sm text-neutral-400 transition hover:text-white"
      >
        <ArrowLeft size={16} /> {goal ? `Back to ${goal.title}` : 'Back to Projects'}
      </Link>

      <header className="border border-neutral-800 bg-[#111313] p-6 md:p-8">
        <p className="text-xs uppercase tracking-[0.2em] text-red-400">Task Details</p>
        <h1 className="mt-4 text-2xl font-semibold text-white md:text-3xl">{task.title}</h1>
        {task.description && (
          <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-neutral-400">
            {task.description}
          </p>
        )}
        <div className="mt-5 flex items-center gap-2 text-xs">
          {task.status === 'completed' ? (
            <CheckCircle2 size={16} className="text-red-400" />
          ) : (
            <Circle size={16} className="text-neutral-500" />
          )}
          <span className="capitalize text-neutral-300">{task.status}</span>
          {children.length > 0 && (
            <span className="ml-2 text-neutral-500">Parent task · {children.length} direct subtasks</span>
          )}
        </div>
      </header>

      <section className="border border-neutral-800 bg-[#111313] p-6">
        <h2 className="text-sm font-semibold text-neutral-200">Task Timeline</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {[
            ['Created', task.created_at],
            ['Last updated', task.updated_at],
            ['Current completion', task.completed_at],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-neutral-600">{label}</p>
              <p className="mt-1 text-sm text-neutral-300">{formatDate(value)}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="border border-neutral-800 p-4">
            <p className="text-xs text-neutral-500">Total completions</p>
            <p className="mt-2 text-2xl font-semibold text-neutral-200">{completionCount}</p>
          </div>
          <div className="border border-neutral-800 p-4">
            <p className="text-xs text-neutral-500">Total reopens</p>
            <p className="mt-2 text-2xl font-semibold text-neutral-200">{reopenCount}</p>
          </div>
        </div>
      </section>

      {children.length > 0 && (
        <section className="border border-neutral-800 bg-[#111313] p-6">
          <h2 className="text-sm font-semibold text-neutral-200">Direct Subtasks</h2>
          <ul className="mt-4 space-y-3">
            {children.map((child) => (
              <li key={child.id} className="flex items-center justify-between gap-3 border-b border-neutral-800 pb-3">
                <Link
                  to={goal ? `/admin/goals/${goal.id}/tasks/${child.id}` : `/admin/tasks/${child.id}`}
                  className="text-sm text-neutral-300 transition hover:text-red-400"
                >
                  {child.title}
                </Link>
                <span className="text-xs capitalize text-neutral-500">{child.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="border border-neutral-800 bg-[#111313] p-6">
        <h2 className="text-sm font-semibold text-neutral-200">Permanent Activity History</h2>
        {activity.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-600">No activity recorded yet.</p>
        ) : (
          <ol className="mt-5 space-y-4">
            {activity.map((entry) => (
              <li key={entry.id} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-neutral-300">
                    {eventLabels[entry.event_type] ?? entry.event_type}
                  </p>

                  <p className="mt-1 text-xs text-neutral-600">
                    {formatDate(entry.occurred_at)}
                  </p>

                  {entry.event_type === 'completed' && entry.details && (
                    <div className="mt-3 space-y-3 border-l border-red-900/60 pl-4">
                      {entry.details.outcome_summary && (
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                            Completion Summary
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-neutral-300">
                            {entry.details.outcome_summary}
                          </p>
                        </div>
                      )}

                      {entry.details.deliverables && (
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                            Deliverables
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-neutral-400">
                            {entry.details.deliverables}
                          </p>
                        </div>
                      )}

                      {entry.details.evidence && (
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                            Evidence / Links
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-400">
                            {entry.details.evidence.split(/(https?:\/\/[^\s]+)/g).map((part, index) =>
                              /^https?:\/\//.test(part) ? (
                                <a
                                  key={index}
                                  href={part}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-red-400 underline hover:text-red-300"
                                >
                                  {part}
                                </a>
                              ) : part
                            )}
                          </p>
                        </div>
                      )}

                      {entry.details.completion_date && (
                        <p className="text-xs text-neutral-500">
                          Completion date: {entry.details.completion_date}
                        </p>
                      )}
                    </div>
                  )}

                  {entry.event_type === 'reopened' && (
                    <p className="mt-2 text-xs text-neutral-500">
                      Previous completion records have been preserved.
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  )
}
