import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Check,
  Circle,
  X,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'

function TaskForm({ initialValue, onSave, onClose, saving, title }) {
  const [taskTitle, setTaskTitle] = useState(initialValue?.title ?? '')
  const [description, setDescription] = useState(initialValue?.description ?? '')

  function handleSubmit(event) {
    event.preventDefault()
    if (!taskTitle.trim()) return

    onSave({
      title: taskTitle.trim(),
      description: description.trim(),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4">
      <form
        onSubmit={handleSubmit}
        className="my-8 w-full max-w-xl border border-neutral-800 bg-[#111313] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={19} className="text-neutral-500 hover:text-white" />
          </button>
        </div>

        <label className="mt-6 block text-xs font-medium text-neutral-400">
          Task title
        </label>
        <input
          autoFocus
          required
          maxLength={200}
          value={taskTitle}
          onChange={(event) => setTaskTitle(event.target.value)}
          placeholder="Enter task title"
          className="mt-2 w-full border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm outline-none focus:border-red-500"
        />

        <label className="mt-5 block text-xs font-medium text-neutral-400">
          Description <span className="text-neutral-600">(optional)</span>
        </label>
        <textarea
          rows={4}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Add task details..."
          className="mt-2 w-full resize-y border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm outline-none focus:border-red-500"
        />

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="border border-neutral-700 px-4 py-2.5 text-sm text-neutral-300 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !taskTitle.trim()}
            className="bg-red-600 px-5 py-2.5 text-sm font-semibold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Task'}
          </button>
        </div>
      </form>
    </div>
  )
}

function buildTaskTree(tasks) {
  const nodes = new Map(
    tasks.map((task) => [task.id, { ...task, children: [] }]),
  )
  const roots = []

  nodes.forEach((node) => {
    const parent = node.parent_task_id ? nodes.get(node.parent_task_id) : null

    if (parent) {
      parent.children.push(node)
    } else {
      roots.push(node)
    }
  })

  function sortNodes(items) {
    items.sort((a, b) => a.sort_order - b.sort_order)
    items.forEach((item) => sortNodes(item.children))
  }

  sortNodes(roots)
  return roots
}

function getLeafStats(tasks) {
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
  return { total, completed }
}

function formatDhakaDate(value) {
  if (!value) return 'Not recorded'
  return new Intl.DateTimeFormat('en-BD', {
    timeZone: 'Asia/Dhaka',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function TaskBranch({
  task,
  depth = 0,
  onAddChild,
  onEdit,
  onDelete,
  onToggle,
  busyTaskId,
  activityEntries = [],
}) {
  const [expanded, setExpanded] = useState(true)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const hasChildren = task.children.length > 0
  const completed = task.status === 'completed'
  const completionCount = activityEntries.filter((entry) => entry.event_type === 'completed').length
  const reopenCount = activityEntries.filter((entry) => entry.event_type === 'reopened').length

  const progress = useMemo(() => getLeafStats([task]), [task])

  return (
    <div className="relative">
      <article
        className="border border-neutral-800 bg-[#111313] transition hover:border-neutral-700"
        style={{ marginLeft: `${Math.min(depth, 5) * 18}px` }}
      >
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                aria-label={expanded ? 'Collapse task' : 'Expand task'}
                className="mt-0.5 shrink-0 text-neutral-400 hover:text-white"
              >
                {expanded
                  ? <ChevronDown size={17} />
                  : <ChevronRight size={17} />}
              </button>
            ) : (
              <span className="mt-0.5 block w-[17px] shrink-0" />
            )}

            <button
              type="button"
              onClick={() => !hasChildren && onToggle(task)}
              disabled={hasChildren || busyTaskId === task.id}
              title={
                hasChildren
                  ? 'Parent task status is managed automatically'
                  : completed
                    ? 'Mark as pending'
                    : 'Mark as completed'
              }
              className={`mt-0.5 shrink-0 ${
                hasChildren
                  ? 'cursor-not-allowed text-neutral-600'
                  : completed
                    ? 'text-red-400 hover:text-red-300'
                    : 'text-neutral-500 hover:text-red-400'
              }`}
            >
              {completed ? <Check size={17} /> : <Circle size={17} />}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className={`text-sm font-medium ${
                  completed ? 'text-neutral-500 line-through' : 'text-neutral-200'
                }`}>
                  {task.title}
                </h4>

                <span className={`border px-2 py-0.5 text-[9px] uppercase tracking-wider ${
                  completed
                    ? 'border-red-900/50 text-red-400'
                    : 'border-neutral-700 text-neutral-500'
                }`}>
                  {completed ? 'Completed' : 'Pending'}
                </span>

                {hasChildren && (
                  <span className="text-[10px] text-neutral-600">
                    Parent task · {progress.completed}/{progress.total} subtasks complete
                  </span>
                )}
              </div>

              {task.description && (
                <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-neutral-500">
                  {task.description}
                </p>
              )}

              {hasChildren && (
                <div className="mt-3 h-1 max-w-xs overflow-hidden bg-neutral-800">
                  <div
                    className="h-full bg-red-600 transition-all"
                    style={{
                      width: `${progress.total
                        ? (progress.completed / progress.total) * 100
                        : 0}%`,
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1 pl-8 sm:pl-0">
            <button
              type="button"
              onClick={() => setDetailsOpen((value) => !value)}
              aria-expanded={detailsOpen}
              className="inline-flex items-center gap-1.5 border border-neutral-800 px-2.5 py-2 text-xs text-neutral-400 transition hover:border-neutral-600 hover:text-white"
            >
              {detailsOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              Details
            </button>

            <button
              type="button"
              onClick={() => onAddChild(task)}
              title="Add subtask"
              aria-label={`Add subtask to ${task.title}`}
              className="inline-flex items-center gap-1.5 border border-neutral-800 px-2.5 py-2 text-xs text-neutral-400 transition hover:border-red-900 hover:text-red-400"
            >
              <Plus size={14} />
              Add Subtask
            </button>

            <button
              type="button"
              onClick={() => onEdit(task)}
              title="Edit task"
              aria-label={`Edit ${task.title}`}
              className="border border-neutral-800 p-2 text-neutral-400 transition hover:border-neutral-600 hover:text-white"
            >
              <Pencil size={14} />
            </button>

            <button
              type="button"
              onClick={() => onDelete(task)}
              title="Delete task and descendants"
              aria-label={`Delete ${task.title}`}
              className="border border-neutral-800 p-2 text-neutral-500 transition hover:border-red-900 hover:text-red-400"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </article>

      {detailsOpen && (
        <section className="mt-2 border border-neutral-800 bg-[#0d0f0f] p-4">
          <h5 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
            Task Details & Activity
          </h5>

          <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <p className="text-neutral-600">Created</p>
              <p className="mt-1 text-neutral-300">{formatDhakaDate(task.created_at)}</p>
            </div>
            <div>
              <p className="text-neutral-600">Last updated</p>
              <p className="mt-1 text-neutral-300">{formatDhakaDate(task.updated_at)}</p>
            </div>
            <div>
              <p className="text-neutral-600">Current completion timestamp</p>
              <p className="mt-1 text-neutral-300">{formatDhakaDate(task.completed_at)}</p>
            </div>
            <div>
              <p className="text-neutral-600">Completion / Reopen totals</p>
              <p className="mt-1 text-neutral-300">
                {completionCount} completions · {reopenCount} reopens
              </p>
            </div>
          </div>

          <div className="mt-4 border-t border-neutral-800 pt-3">
            <p className="text-xs font-medium text-neutral-400">Permanent activity history</p>
            {activityEntries.length === 0 ? (
              <p className="mt-2 text-xs text-neutral-600">No activity recorded yet.</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {activityEntries.map((entry) => (
                  <li key={entry.id} className="flex gap-3 text-xs">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                    <div className="min-w-0">
                      <p className="text-neutral-300">
                        {({
                          created: 'Task created',
                          updated: 'Task details updated',
                          completed: 'Task completed',
                          reopened: 'Task reopened',
                          status_changed: 'Task status changed',
                        })[entry.event_type] ?? entry.event_type}
                      </p>
                      <p className="mt-1 text-neutral-600">
                        {formatDhakaDate(entry.occurred_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      )}

      {hasChildren && expanded && (
        <div className="mt-2 space-y-2 border-l border-neutral-800 pl-2">
          {task.children.map((child) => (
            <TaskBranch
              key={child.id}
              task={child}
              depth={depth + 1}
              onAddChild={onAddChild}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggle={onToggle}
              busyTaskId={busyTaskId}
              activityEntries={activityEntries}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function GoalTaskTree({ goalId, archived = false }) {
  const { showToast } = useToast()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [busyTaskId, setBusyTaskId] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [parentTask, setParentTask] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [activityByTask, setActivityByTask] = useState({})

  const loadTasks = useCallback(async () => {
    if (!goalId) {
      setTasks([])
      setLoading(false)
      return
    }

    setLoading(true)
    const { data: links, error: linkError } = await supabase
      .from('task_goals')
      .select('task_id')
      .eq('goal_id', goalId)

    if (linkError) {
      showToast('error', linkError.message)
      setLoading(false)
      return
    }

    const taskIds = (links ?? []).map((link) => link.task_id)

    if (!taskIds.length) {
      setTasks([])
      setActivityByTask({})
      setLoading(false)
      return
    }

    const { data: activityData, error: activityError } = await supabase
      .from('task_activity_entries')
      .select('id, task_id, event_type, details, occurred_at')
      .in('task_id', taskIds)
      .order('occurred_at', { ascending: false })

    if (activityError) {
      showToast('error', `Could not load task activity: ${activityError.message}`)
    } else {
      const grouped = {}
      for (const entry of activityData ?? []) {
        if (!grouped[entry.task_id]) grouped[entry.task_id] = []
        grouped[entry.task_id].push(entry)
      }
      setActivityByTask(grouped)
    }

    const { data, error: taskError } = await supabase
      .from('tasks')
      .select('id, title, description, parent_task_id, status, sort_order, completed_at, created_at, updated_at')
      .in('id', taskIds)
      .order('sort_order', { ascending: true })

    if (taskError) {
      showToast('error', taskError.message)
    } else {
      setTasks(data ?? [])
    }

    setLoading(false)
  }, [goalId])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  const taskTree = useMemo(() => buildTaskTree(tasks), [tasks])
  const stats = useMemo(() => getLeafStats(taskTree), [taskTree])
  const progress = stats.total
    ? Math.round((stats.completed / stats.total) * 100)
    : 0

  function openCreateForm(parent = null) {
    if (archived) return

    setEditingTask(null)
    setParentTask(parent)
    setFormOpen(true)
  }

  function openEditForm(task) {
    if (archived) return

    setEditingTask(task)
    setParentTask(null)
    setFormOpen(true)
  }

  async function saveTask(form) {
    setSaving(true)
    if (editingTask) {
      const { error: updateError } = await supabase
        .from('tasks')
        .update(form)
        .eq('id', editingTask.id)

      if (updateError) {
        showToast('error', updateError.message)
        setSaving(false)
        return
      }

      showToast('success', 'Task updated successfully.')
    } else {
      const { data: newTask, error: insertError } = await supabase
        .from('tasks')
        .insert({
          ...form,
          parent_task_id: parentTask?.id ?? null,
          status: 'pending',
        })
        .select('id')
        .single()

      if (insertError) {
        showToast('error', insertError.message)
        setSaving(false)
        return
      }

      const { error: linkError } = await supabase
        .from('task_goals')
        .insert({ task_id: newTask.id, goal_id: goalId })

      if (linkError) {
        await supabase.from('tasks').delete().eq('id', newTask.id)
        showToast('error', `Could not assign this task to the Goal: ${linkError.message}`)
        setSaving(false)
        return
      }

      showToast('success', parentTask ? 'Subtask created successfully.' : 'Task created successfully.')
    }

    setFormOpen(false)
    setEditingTask(null)
    setParentTask(null)
    setSaving(false)
    await loadTasks()
  }

  function toggleTask(task) {
    if (archived || tasks.some((item) => item.parent_task_id === task.id)) return
    setStatusTarget(task)
  }

  async function confirmTaskStatusChange() {
    if (!statusTarget || archived) return

    const task = statusTarget
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed'
    setBusyTaskId(task.id)

    const { error: updateError } = await supabase
      .from('tasks')
      .update({
        status: nextStatus,
        completed_at: nextStatus === 'completed' ? new Date().toISOString() : null,
      })
      .eq('id', task.id)

    setBusyTaskId('')
    if (updateError) {
      showToast('error', updateError.message)
      return
    }

    setStatusTarget(null)
    showToast('success', nextStatus === 'completed' ? 'Task completed.' : 'Task reopened.')
    await loadTasks()
  }

  function deleteTask(task) {
    if (archived) return
    setDeleteTarget(task)
  }

  async function confirmDeleteTask() {
    if (!deleteTarget || archived) return

    const task = deleteTarget
    const hasChildren = tasks.some((item) => item.parent_task_id === task.id)

    setBusyTaskId(task.id)

    const { error: deleteError } = await supabase
      .from('tasks')
      .delete()
      .eq('id', task.id)

    setBusyTaskId('')

    if (deleteError) {
      showToast('error', deleteError.message)
      return
    }

    setDeleteTarget(null)
    showToast(
      'success',
      hasChildren
        ? 'Task and its nested tasks deleted.'
        : 'Task deleted.',
    )
    await loadTasks()
  }

  return (
    <div className="border-t border-neutral-800 px-5 py-5 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-neutral-200">Tasks</h4>
          <p className="mt-1 text-xs text-neutral-500">
            {stats.completed}/{stats.total} leaf tasks complete · {progress}% progress
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadTasks}
            disabled={loading}
            aria-label="Refresh tasks"
            className="border border-neutral-800 p-2.5 text-neutral-400 hover:text-white disabled:opacity-40"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={() => openCreateForm()}
            disabled={archived}
            className="inline-flex items-center gap-2 border border-red-900/60 px-3 py-2.5 text-xs text-red-400 transition hover:bg-red-950/30 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={14} />
            Add Task
          </button>
        </div>
      </div>

      <div className="mt-4 h-1 overflow-hidden bg-neutral-800">
        <div
          className="h-full bg-red-600 transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="flex min-h-24 items-center justify-center gap-2 text-xs text-neutral-500">
            <RefreshCw size={14} className="animate-spin" />
            Loading tasks...
          </div>
        ) : taskTree.length === 0 ? (
          <div className="border border-dashed border-neutral-800 px-4 py-8 text-center">
            <p className="text-sm text-neutral-400">No tasks in this Goal yet.</p>
            <p className="mt-1 text-xs text-neutral-600">
              Add a task to start building this Goal.
            </p>
            {!archived && (
              <button
                type="button"
                onClick={() => openCreateForm()}
                className="mt-4 inline-flex items-center gap-2 border border-red-900/60 px-3 py-2 text-xs text-red-400 hover:bg-red-950/30"
              >
                <Plus size={14} />
                Create first task
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {taskTree.map((task) => (
              <TaskBranch
                key={task.id}
                task={task}
                onAddChild={openCreateForm}
                onEdit={openEditForm}
                onDelete={deleteTask}
                onToggle={toggleTask}
                busyTaskId={busyTaskId}
                activityEntries={activityByTask[task.id] ?? []}
              />
            ))}
          </div>
        )}
      </div>

      {formOpen && (
        <TaskForm
          key={editingTask?.id ?? parentTask?.id ?? 'new-task'}
          title={
            editingTask
              ? 'Edit Task'
              : parentTask
                ? `Add subtask under "${parentTask.title}"`
                : 'Create Task'
          }
          initialValue={editingTask}
          onSave={saveTask}
          onClose={() => {
            setFormOpen(false)
            setEditingTask(null)
            setParentTask(null)
          }}
          saving={saving}
        />
      )}
      {statusTarget && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !busyTaskId) setStatusTarget(null)
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="task-status-title"
            className="w-full max-w-md border border-neutral-700 bg-[#151818] p-6 shadow-2xl shadow-black/50"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-950/40 text-red-400">
              {statusTarget.status === 'completed' ? <RefreshCw size={20} /> : <Check size={20} />}
            </div>
            <h3 id="task-status-title" className="mt-5 text-lg font-semibold text-white">
              {statusTarget.status === 'completed' ? 'Reopen this task?' : 'Complete this task?'}
            </h3>
            <p className="mt-2 text-sm leading-6 text-neutral-400">
              {statusTarget.status === 'completed'
                ? `Reopen "${statusTarget.title}"? Its previous completion history will be preserved.`
                : `Mark "${statusTarget.title}" as completed? This completion will be added to its permanent activity history.`}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={Boolean(busyTaskId)}
                onClick={() => setStatusTarget(null)}
                className="border border-neutral-700 px-4 py-2.5 text-sm text-neutral-300 hover:border-neutral-500 hover:text-white disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyTaskId)}
                onClick={confirmTaskStatusChange}
                className="flex items-center gap-2 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
              >
                {busyTaskId === statusTarget.id ? 'Updating...' : statusTarget.status === 'completed' ? 'Reopen Task' : 'Complete Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !busyTaskId) {
              setDeleteTarget(null)
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-task-title"
            aria-describedby="delete-task-description"
            className="w-full max-w-md border border-neutral-700 bg-[#151818] p-6 shadow-2xl shadow-black/50"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-950/60 text-red-400">
              <Trash2 size={21} />
            </div>

            <h3 id="delete-task-title" className="mt-5 text-lg font-semibold text-white">
              Delete this task?
            </h3>

            <p className="mt-2 break-words text-sm text-neutral-400">
              You are about to permanently delete
              <span className="font-semibold text-neutral-200"> "{deleteTarget.title}"</span>.
            </p>

            {tasks.some((item) => item.parent_task_id === deleteTarget.id) && (
              <p className="mt-3 border border-red-900/50 bg-red-950/20 p-3 text-xs leading-5 text-red-300">
                This task has nested subtasks. All of its nested tasks will also be permanently deleted.
              </p>
            )}

            <p id="delete-task-description" className="mt-3 text-xs text-neutral-500">
              This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={Boolean(busyTaskId)}
                onClick={() => setDeleteTarget(null)}
                className="border border-neutral-700 px-4 py-2.5 text-sm text-neutral-300 transition hover:border-neutral-500 hover:text-white disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={Boolean(busyTaskId)}
                onClick={confirmDeleteTask}
                className="flex items-center gap-2 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 size={15} />
                {busyTaskId === deleteTarget.id ? 'Deleting...' : 'Delete Task'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
