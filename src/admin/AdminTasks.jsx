import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Plus, Pencil, Trash2, ChevronDown, ChevronRight,
  ListTodo, RefreshCw, Check, Circle, X, Star,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'

function TaskForm({ initialValue, onSave, onClose, saving, title }) {
  const [taskTitle, setTaskTitle] = useState(initialValue?.title ?? '')
  const [description, setDescription] = useState(initialValue?.description ?? '')
  const [priority, setPriority] = useState(initialValue?.priority ?? 1)

  function handleSubmit(event) {
    event.preventDefault()
    if (!taskTitle.trim()) return

    onSave({
      title: taskTitle.trim(),
      description: description.trim(),
      priority: Math.max(1, Math.floor(Number(priority) || 1)),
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

        <div className="mt-5">
          <label className="block text-xs font-medium text-neutral-400">
            Priority
          </label>

          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPriority((value) => Math.max(1, value - 1))}
              disabled={priority <= 1}
              aria-label="Decrease priority"
              className="flex h-9 w-9 items-center justify-center border border-neutral-800 text-lg text-neutral-300 hover:border-red-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              −
            </button>

            <input
              type="number"
              min="1"
              step="1"
              value={priority}
              onChange={(event) => {
                const value = Number(event.target.value)
                setPriority(
                  event.target.value === ''
                    ? 1
                    : Math.max(1, Math.floor(value || 1)),
                )
              }}
              aria-label="Priority star count"
              className="w-20 border border-neutral-800 bg-[#090A0A] px-3 py-2 text-center text-sm tabular-nums outline-none focus:border-red-500"
            />

            <button
              type="button"
              onClick={() => setPriority((value) => value + 1)}
              aria-label="Increase priority"
              className="flex h-9 w-9 items-center justify-center border border-neutral-800 text-lg text-neutral-300 hover:border-red-900 hover:text-white"
            >
              +
            </button>

            <div className="flex flex-wrap items-center gap-0.5 text-yellow-500">
              {Array.from({ length: priority }, (_, index) => (
                <Star key={index} size={15} fill="currentColor" />
              ))}
            </div>
          </div>

          <p className="mt-2 text-[11px] text-neutral-600">
            More stars mean higher priority. There is no maximum.
          </p>
        </div>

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

function TaskBranch({
  task,
  depth = 0,
  onAddChild,
  onEdit,
  onDelete,
  onToggle,
  busyTaskId,
}) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = task.children.length > 0
  const completed = task.status === 'completed'
  const descendants = task.children

  const progress = useMemo(() => {
    function getLeaves(node) {
      if (!node.children.length) {
        return {
          total: 1,
          completed: node.status === 'completed' ? 1 : 0,
        }
      }

      return node.children.reduce(
        (result, child) => {
          const childResult = getLeaves(child)
          return {
            total: result.total + childResult.total,
            completed: result.completed + childResult.completed,
          }
        },
        { total: 0, completed: 0 },
      )
    }

    return getLeaves(task)
  }, [task])

  return (
    <div className="relative">
      <article
        className="border border-neutral-800 bg-[#111313] transition hover:border-neutral-700"
        style={{ marginLeft: `${Math.min(depth, 5) * 18}px` }}
      >
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              disabled={!hasChildren}
              aria-label={expanded ? 'Collapse task' : 'Expand task'}
              className={`mt-0.5 shrink-0 ${hasChildren ? 'text-neutral-400 hover:text-white' : 'cursor-default text-neutral-700'}`}
            >
              {hasChildren
                ? expanded
                  ? <ChevronDown size={17} />
                  : <ChevronRight size={17} />
                : <span className="block w-[17px]" />}
            </button>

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
                <h4 className={`text-sm font-medium ${completed ? 'text-neutral-500 line-through' : 'text-neutral-200'}`}>
                  {task.title}
                </h4>
                <span
                  className="inline-flex flex-wrap items-center gap-0.5 text-yellow-500"
                  title={`${task.priority ?? 1} star priority`}
                  aria-label={`${task.priority ?? 1} star priority`}
                >
                  {Array.from(
                    { length: task.priority ?? 1 },
                    (_, index) => (
                      <Star
                        key={index}
                        size={12}
                        fill="currentColor"
                      />
                    ),
                  )}
                </span>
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
                      width: `${progress.total ? (progress.completed / progress.total) * 100 : 0}%`,
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1 pl-8 sm:pl-0">
            <button
              type="button"
              onClick={() => onAddChild(task)}
              title="Add nested task"
              aria-label={`Add subtask to ${task.title}`}
              className="border border-neutral-800 p-2 text-neutral-400 transition hover:border-red-900 hover:text-red-400"
            >
              <Plus size={14} />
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

      {hasChildren && expanded && (
        <div className="mt-2 space-y-2 border-l border-neutral-800 pl-2">
          {descendants.map((child) => (
            <TaskBranch
              key={child.id}
              task={child}
              depth={depth + 1}
              onAddChild={onAddChild}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggle={onToggle}
              busyTaskId={busyTaskId}
            />
          ))}
        </div>
      )}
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
    items.sort(
      (a, b) =>
        (b.priority ?? 1) - (a.priority ?? 1) ||
        a.sort_order - b.sort_order,
    )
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

export default function AdminTasks() {
  const [goals, setGoals] = useState([])
  const [selectedGoalId, setSelectedGoalId] = useState('')
  const [tasks, setTasks] = useState([])
  const [loadingGoals, setLoadingGoals] = useState(true)
  const [loadingTasks, setLoadingTasks] = useState(false)
  const [saving, setSaving] = useState(false)
  const [busyTaskId, setBusyTaskId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [parentTask, setParentTask] = useState(null)

  const selectedGoal = goals.find((goal) => goal.id === selectedGoalId)

  const loadGoals = useCallback(async () => {
    setLoadingGoals(true)
    setError('')

    const { data, error: queryError } = await supabase
      .from('goals')
      .select('id, title, status, archived_at')
      .order('last_activity_at', { ascending: false })

    if (queryError) {
      setError(queryError.message)
      setLoadingGoals(false)
      return
    }

    setGoals(data ?? [])
    setSelectedGoalId((current) => {
      if (current && data?.some((goal) => goal.id === current)) return current
      return data?.[0]?.id ?? ''
    })
    setLoadingGoals(false)
  }, [])

  const loadTasks = useCallback(async (goalId) => {
    if (!goalId) {
      setTasks([])
      return
    }

    setLoadingTasks(true)
    setError('')

    const { data: links, error: linkError } = await supabase
      .from('task_goals')
      .select('task_id')
      .eq('goal_id', goalId)

    if (linkError) {
      setError(linkError.message)
      setLoadingTasks(false)
      return
    }

    const taskIds = (links ?? []).map((link) => link.task_id)

    if (!taskIds.length) {
      setTasks([])
      setLoadingTasks(false)
      return
    }

    const { data, error: taskError } = await supabase
      .from('tasks')
      .select('id, title, description, parent_task_id, status, priority, sort_order, completed_at, created_at')
      .in('id', taskIds)
      .order('sort_order', { ascending: true })

    if (taskError) {
      setError(taskError.message)
    } else {
      setTasks(data ?? [])
    }

    setLoadingTasks(false)
  }, [])

  useEffect(() => {
    loadGoals()
  }, [loadGoals])

  useEffect(() => {
    loadTasks(selectedGoalId)
  }, [selectedGoalId, loadTasks])

  const taskTree = useMemo(() => buildTaskTree(tasks), [tasks])
  const stats = useMemo(() => getLeafStats(taskTree), [taskTree])
  const progress = stats.total
    ? Math.round((stats.completed / stats.total) * 100)
    : 0

  function openCreateForm(parent = null) {
    setEditingTask(null)
    setParentTask(parent)
    setFormOpen(true)
    setError('')
    setNotice('')
  }

  function openEditForm(task) {
    setEditingTask(task)
    setParentTask(null)
    setFormOpen(true)
    setError('')
    setNotice('')
  }

  async function saveTask(form) {
    if (!selectedGoalId) return

    setSaving(true)
    setError('')
    setNotice('')

    if (editingTask) {
      const { error: updateError } = await supabase
        .from('tasks')
        .update(form)
        .eq('id', editingTask.id)

      if (updateError) {
        setError(updateError.message)
        setSaving(false)
        return
      }

      setNotice('Task updated successfully.')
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
        setError(insertError.message)
        setSaving(false)
        return
      }

      const { error: linkError } = await supabase
        .from('task_goals')
        .insert({ task_id: newTask.id, goal_id: selectedGoalId })

      if (linkError) {
        await supabase.from('tasks').delete().eq('id', newTask.id)
        setError(`Could not assign this task to the selected Goal: ${linkError.message}`)
        setSaving(false)
        return
      }

      setNotice(parentTask ? 'Nested task created successfully.' : 'Task created successfully.')
    }

    setFormOpen(false)
    setEditingTask(null)
    setParentTask(null)
    setSaving(false)
    await Promise.all([loadTasks(selectedGoalId), loadGoals()])
  }

  async function toggleTask(task) {
    if (tasks.some((item) => item.parent_task_id === task.id)) return

    setBusyTaskId(task.id)
    setError('')
    setNotice('')

    const nextStatus = task.status === 'completed' ? 'pending' : 'completed'
    const { error: updateError } = await supabase
      .from('tasks')
      .update({
        status: nextStatus,
        completed_at: nextStatus === 'completed' ? new Date().toISOString() : null,
      })
      .eq('id', task.id)

    if (updateError) {
      setError(updateError.message)
    } else {
      setNotice(nextStatus === 'completed' ? 'Task completed.' : 'Task reopened.')
      await Promise.all([loadTasks(selectedGoalId), loadGoals()])
    }

    setBusyTaskId('')
  }

  async function deleteTask(task) {
    const hasChildren = tasks.some((item) => item.parent_task_id === task.id)
    const message = hasChildren
      ? `Delete "${task.title}" and all its nested tasks? This cannot be undone.`
      : `Delete "${task.title}"? This cannot be undone.`

    if (!window.confirm(message)) return

    setError('')
    setNotice('')

    const { error: deleteError } = await supabase
      .from('tasks')
      .delete()
      .eq('id', task.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    setNotice(hasChildren ? 'Task and its nested tasks deleted.' : 'Task deleted.')
    await Promise.all([loadTasks(selectedGoalId), loadGoals()])
  }

  return (
    <section className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-red-500">
            Career planning
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">Task Manager</h2>
          <p className="mt-2 text-sm text-neutral-500">
            Organise each Goal into tasks and nested milestones.
          </p>
        </div>

        <button
          onClick={() => openCreateForm()}
          disabled={!selectedGoalId}
          className="inline-flex items-center gap-2 bg-red-600 px-4 py-3 text-sm font-semibold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={17} />
          Add Task
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-5 border border-red-900/60 bg-red-950/20 p-4 text-sm text-red-400">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="mt-5 border border-neutral-800 bg-[#111313] p-4 text-sm text-neutral-300">
          {notice}
        </p>
      )}

      <div className="mt-8 border border-neutral-800 bg-[#111313] p-5 md:p-6">
        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
          Select Goal
        </label>

        {loadingGoals ? (
          <p className="mt-3 text-sm text-neutral-500">Loading Goals...</p>
        ) : goals.length ? (
          <select
            value={selectedGoalId}
            onChange={(event) => {
              setSelectedGoalId(event.target.value)
              setNotice('')
              setError('')
            }}
            className="mt-3 w-full max-w-2xl border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm text-neutral-200 outline-none focus:border-red-500"
          >
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.title}{goal.archived_at ? ' — Archived' : ''}
              </option>
            ))}
          </select>
        ) : (
          <p className="mt-3 text-sm text-neutral-500">
            No Goals found. Create a Goal before adding tasks.
          </p>
        )}

        {selectedGoal && (
          <div className="mt-5 border-t border-neutral-800 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">{selectedGoal.title}</h3>
                <p className="mt-1 text-xs text-neutral-500">
                  {selectedGoal.archived_at ? 'Archived Goal' : 'Goal task hierarchy'}
                </p>
              </div>
              <span className="text-sm tabular-nums text-neutral-400">
                {stats.completed}/{stats.total} leaf tasks complete
              </span>
            </div>

            <div className="mt-4 h-1.5 overflow-hidden bg-neutral-800">
              <div
                className="h-full bg-red-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-right text-xs tabular-nums text-neutral-500">
              {progress}% complete
            </p>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Task hierarchy</h3>
          <p className="mt-1 text-xs text-neutral-500">
            Each task belongs exclusively to this Goal.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadTasks(selectedGoalId)}
          disabled={!selectedGoalId || loadingTasks}
          aria-label="Refresh tasks"
          className="flex items-center gap-2 border border-neutral-800 px-3 py-2.5 text-xs text-neutral-400 transition hover:text-white disabled:opacity-40"
        >
          <RefreshCw size={14} className={loadingTasks ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="mt-4">
        {loadingTasks ? (
          <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-neutral-400">
            <RefreshCw size={16} className="animate-spin" />
            Loading tasks...
          </div>
        ) : !selectedGoalId ? (
          <div className="flex min-h-48 flex-col items-center justify-center border border-dashed border-neutral-800 px-5 text-center">
            <ListTodo size={25} className="text-neutral-600" />
            <p className="mt-4 text-sm text-neutral-400">Select a Goal to manage its tasks.</p>
          </div>
        ) : taskTree.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center border border-dashed border-neutral-800 px-5 text-center">
            <ListTodo size={27} className="text-neutral-600" />
            <p className="mt-4 text-sm text-neutral-300">No tasks in this Goal yet.</p>
            <p className="mt-1 text-xs text-neutral-600">
              Start with a top-level task, then add nested tasks as needed.
            </p>
            <button
              onClick={() => openCreateForm()}
              className="mt-5 inline-flex items-center gap-2 border border-red-900/60 px-4 py-2.5 text-xs text-red-400 transition hover:bg-red-950/30"
            >
              <Plus size={14} />
              Create first task
            </button>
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
                ? `Add nested task under "${parentTask.title}"`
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
    </section>
  )
}
