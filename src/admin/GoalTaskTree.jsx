import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
  ListOrdered,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'

function TaskForm({ initialValue, onSave, onClose, saving, title, projects = [], showProjectSelector = false, nextSortOrder = 1 }) {
  const [taskTitle, setTaskTitle] = useState(initialValue?.title ?? '')
  const [description, setDescription] = useState(initialValue?.description ?? '')
  const [projectId, setProjectId] = useState(initialValue?.project_id ?? '')
  const [sortOrder, setSortOrder] = useState(initialValue?.sort_order ?? nextSortOrder)

  function handleSubmit(event) {
    event.preventDefault()
    if (!taskTitle.trim()) return

    onSave({
      title: taskTitle.trim(),
      description: description.trim(),
      sort_order: Number(sortOrder),
      ...(showProjectSelector ? { project_id: projectId || null } : {}),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4">
      <form
        onSubmit={handleSubmit}
        className="my-4 max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto border border-neutral-800 bg-[#111313] p-4 shadow-2xl sm:my-8 sm:p-6"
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
          Sort Number
        </label>
        <input
          type="number"
          min="0"
          step="1"
          required
          value={sortOrder}
          onChange={(event) => setSortOrder(event.target.value)}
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

        {showProjectSelector && (
          <div className="mt-5">
            <label className="block text-xs font-medium text-neutral-400">
              Associated Project <span className="text-neutral-600">(optional)</span>
            </label>
            <select
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
              className="mt-2 w-full border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm text-neutral-200 outline-none focus:border-red-500"
            >
              <option value="">No associated project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title} · {project.status}
                </option>
              ))}
            </select>
            <p className="mt-2 text-[11px] leading-5 text-neutral-600">
              Only this root task can be linked to a Project. Its nested subtasks
              will automatically belong to the same Project methodology.
            </p>
          </div>
        )}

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


function BulkSubtaskForm({
  parentTask,
  initialSortOrder,
  reservedSortOrders,
  onSave,
  onClose,
  saving,
}) {
  const [rows, setRows] = useState([
    { title: '', description: '', sort_order: initialSortOrder },
    { title: '', description: '', sort_order: initialSortOrder + 1 },
    { title: '', description: '', sort_order: initialSortOrder + 2 },
  ])
  const [error, setError] = useState('')

  function updateRow(index, field, value) {
    setRows((current) => current.map((row, i) =>
      i === index ? { ...row, [field]: value } : row
    ))
    setError('')
  }

  function submit(event) {
    event.preventDefault()

    const items = rows
      .filter((row) => row.title.trim())
      .map((row) => ({
        title: row.title.trim(),
        description: row.description.trim(),
        sort_order: Number(row.sort_order),
      }))

    if (!items.length) {
      setError('Enter at least one subtask title.')
      return
    }

    const numbers = items.map((item) => item.sort_order)

    if (numbers.some((number) => !Number.isInteger(number) || number < 0)) {
      setError('Sort numbers must be non-negative whole numbers.')
      return
    }

    if (new Set(numbers).size !== numbers.length) {
      setError('New subtasks must have different sort numbers.')
      return
    }

    if (numbers.some((number) => reservedSortOrders.includes(number))) {
      setError('A sort number is already used by an existing sibling.')
      return
    }

    onSave(items)
  }

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center overflow-y-auto bg-black/80 p-4">
      <form onSubmit={submit} className="my-4 max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto border border-neutral-800 bg-[#111313] p-4 shadow-2xl sm:my-8 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Add Multiple Subtasks</h3>
            <p className="mt-1 text-xs text-neutral-500">Parent: {parentTask.title}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={19} className="text-neutral-500 hover:text-white" />
          </button>
        </div>

        <div className="mt-6 space-y-3">
          {rows.map((row, index) => (
            <div key={index} className="flex items-start gap-2">
              <span className="w-6 shrink-0 pt-3 text-xs text-neutral-600">{index + 1}.</span>
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  value={row.title}
                  maxLength={200}
                  onChange={(event) => updateRow(index, 'title', event.target.value)}
                  placeholder="Subtask title"
                  className="w-full border border-neutral-800 bg-[#090A0A] px-3 py-3 text-sm text-white outline-none focus:border-red-500"
                />
                <textarea
                  value={row.description}
                  onChange={(event) => updateRow(index, 'description', event.target.value)}
                  placeholder="Description (optional)"
                  rows={2}
                  className="w-full resize-y border border-neutral-800 bg-[#090A0A] px-3 py-2 text-sm text-white outline-none focus:border-red-500"
                />
              </div>
              <input
                type="number"
                min="0"
                step="1"
                value={row.sort_order}
                onChange={(event) => updateRow(index, 'sort_order', event.target.value)}
                aria-label={`Sort number for subtask ${index + 1}`}
                className="w-20 border border-neutral-800 bg-[#090A0A] px-3 py-3 text-sm text-white outline-none focus:border-red-500"
              />
              <button
                type="button"
                disabled={rows.length === 1}
                onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                aria-label={`Remove row ${index + 1}`}
                className="border border-neutral-800 p-2.5 text-neutral-500 hover:text-red-400 disabled:opacity-30"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setRows((current) => [
            ...current,
            { title: '', sort_order: initialSortOrder + current.length },
          ])}
          className="mt-4 inline-flex items-center gap-2 text-xs text-red-400 hover:text-red-300"
        >
          <Plus size={14} />
          Add another row
        </button>

        {error && <p className="mt-4 text-xs text-red-300">{error}</p>}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="border border-neutral-700 px-4 py-2.5 text-sm text-neutral-300">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !rows.some((row) => row.title.trim())}
            className="bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
          >
            {saving ? 'Saving...' : `Add ${rows.filter((row) => row.title.trim()).length} Subtasks`}
          </button>
        </div>
      </form>
    </div>
  )
}

function SortTasksModal({ siblings, onSave, onClose, saving }) {
  const [rows, setRows] = useState(() => siblings.map((task) => ({
    id: task.id,
    title: task.title,
    sort_order: String(task.sort_order ?? 0),
    previousSortOrder: task.sort_order ?? 0,
  })))
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()

    const numbers = rows.map((row) => Number(row.sort_order))

    if (numbers.some((number) => !Number.isInteger(number) || number < 0)) {
      setError('Sort numbers must be non-negative whole numbers.')
      return
    }

    if (new Set(numbers).size !== numbers.length) {
      setError('Every sibling task must have a unique sort number.')
      return
    }

    onSave(rows.map((row) => ({
      id: row.id,
      sort_order: Number(row.sort_order),
      previousSortOrder: row.previousSortOrder,
    })))
  }

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center overflow-y-auto bg-black/80 p-4">
      <form onSubmit={submit} className="my-4 max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto border border-neutral-800 bg-[#111313] p-4 shadow-2xl sm:my-8 sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Sort Subtasks</h3>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={19} className="text-neutral-500 hover:text-white" />
          </button>
        </div>
        <p className="mt-2 text-xs text-neutral-500">Smaller numbers appear first. Give every sibling a unique number.</p>

        <div className="mt-5 space-y-3">
          {rows.map((row, index) => (
            <div key={row.id} className="flex items-center gap-3">
              <span className="min-w-0 flex-1 truncate text-sm text-neutral-300">{row.title}</span>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={row.sort_order}
                onChange={(event) => {
                  setRows((current) => current.map((item, i) =>
                    i === index ? { ...item, sort_order: event.target.value } : item
                  ))
                  setError('')
                }}
                aria-label={`Sort number for ${row.title}`}
                className="w-24 border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
              />
            </div>
          ))}
        </div>

        {error && <p className="mt-4 text-xs text-red-300">{error}</p>}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="border border-neutral-700 px-4 py-2.5 text-sm text-neutral-300">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="bg-red-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Order'}
          </button>
        </div>
      </form>
    </div>
  )
}

function TaskOrderModal({ task, currentPosition, totalSiblings, onSave, onClose, saving }) {
  const [position, setPosition] = useState(String(currentPosition))
  const [error, setError] = useState('')

  function submit(event) {
    event.preventDefault()
    const number = Number(position)

    if (!Number.isInteger(number) || number < 1 || number > totalSiblings) {
      setError(`Enter a whole number from 1 to ${totalSiblings}.`)
      return
    }

    onSave(number)
  }

  return (
    <div className="fixed inset-0 z-[106] flex items-center justify-center bg-black/80 p-4">
      <form onSubmit={submit} className="my-4 max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto border border-neutral-800 bg-[#111313] p-4 shadow-2xl sm:my-8 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-white">Set Task Order</h3>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={19} className="text-neutral-500 hover:text-white" />
          </button>
        </div>
        <p className="mt-2 text-xs text-neutral-500">
          Set the position of <span className="text-neutral-300">{task.title}</span> among its {totalSiblings} sibling task(s).
        </p>
        <label className="mt-5 block text-xs text-neutral-400" htmlFor="task-order-position">
          Order Number
        </label>
        <input
          id="task-order-position"
          type="number"
          min="1"
          max={totalSiblings}
          step="1"
          required
          value={position}
          onChange={(event) => {
            setPosition(event.target.value)
            setError('')
          }}
          className="mt-2 w-full border border-neutral-800 bg-[#090A0A] px-3 py-3 text-sm text-white outline-none focus:border-red-500"
        />
        {error && <p className="mt-3 text-xs text-red-300">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="border border-neutral-700 px-4 py-2.5 text-sm text-neutral-300">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="bg-red-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Order'}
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
  goalId,
  archived = false,
  depth = 0,
  onAddChild,
  onEdit,
  onDelete,
  onToggle,
  busyTaskId,
  activityEntries = [],
  activityByTask = {},
  onSort,
  onOrder,
}) {
  const [expanded, setExpanded] = useState(task.status !== 'completed')
  const navigate = useNavigate()
  const hasChildren = task.children.length > 0
  const completed = task.status === 'completed'
  const completionCount = activityEntries.filter((entry) => entry.event_type === 'completed').length
  const reopenCount = activityEntries.filter((entry) => entry.event_type === 'reopened').length

  const progress = useMemo(() => getLeafStats([task]), [task])

  return (
    <div className="relative min-w-0">
      <article
        className="min-w-0 w-full border border-neutral-800 bg-[#111313] transition hover:border-neutral-700"
        
      >
        <div className="flex min-w-0 flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-start lg:justify-between">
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

            {!hasChildren && (
              <button
                type="button"
                role="checkbox"
                aria-checked={completed}
                aria-label={completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
                onClick={() => onToggle(task)}
                disabled={busyTaskId === task.id}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  completed
                    ? 'border-red-500 bg-red-500 text-white'
                    : 'border-neutral-600 bg-transparent text-transparent hover:border-red-500'
                }`}
              >
                {busyTaskId === task.id ? (
                  <RefreshCw size={12} className="animate-spin text-red-400" />
                ) : completed ? (
                  <Check size={13} strokeWidth={3} />
                ) : null}
              </button>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className={`break-words text-sm font-medium [overflow-wrap:anywhere] ${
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
                <p className="mt-2 break-words whitespace-pre-wrap text-xs leading-5 text-neutral-500 [overflow-wrap:anywhere]">
                  {task.description}
                </p>
              )}

              {hasChildren && !completed && (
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

          <div className="flex min-w-0 flex-wrap items-center gap-1 pl-8 sm:pl-0 lg:shrink-0">
            {hasChildren && (
              <button
                type="button"
                onClick={() => onSort(task)}
                disabled={archived || Boolean(busyTaskId)}
                title="Sort this task's subtasks"
                className="inline-flex items-center gap-1.5 border border-neutral-800 px-2.5 py-2 text-xs text-neutral-400 transition hover:border-neutral-600 hover:text-white disabled:opacity-40"
              >
                <ListOrdered size={14} />
                Sort
              </button>
            )}

            <button
              type="button"
              onClick={() => onOrder(task)}
              disabled={archived || Boolean(busyTaskId)}
              title="Set this task's position among its siblings"
              className="inline-flex items-center gap-1.5 border border-neutral-800 px-2.5 py-2 text-xs text-neutral-400 transition hover:border-neutral-600 hover:text-white disabled:opacity-40"
            >
              Order
            </button>

            <button
              type="button"
              onClick={() => navigate(`/admin/goals/${goalId}/tasks/${task.id}`)}
              className="inline-flex items-center gap-1.5 border border-neutral-800 px-2.5 py-2 text-xs text-neutral-400 transition hover:border-neutral-600 hover:text-white"
            >
              <ChevronRight size={13} />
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

      {hasChildren && expanded && (
        <div className="mt-2 min-w-0 space-y-2 border-l border-neutral-800 pl-2 sm:pl-3">
          {task.children.map((child) => (
            <TaskBranch
              key={child.id}
              task={child}
              goalId={goalId}
              archived={archived}
              depth={depth + 1}
              onAddChild={onAddChild}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggle={onToggle}
              busyTaskId={busyTaskId}
              activityEntries={activityByTask[child.id] ?? []}
              activityByTask={activityByTask}
              onSort={onSort}
              onOrder={onOrder}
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
  const [sortTarget, setSortTarget] = useState(null)
  const [sortSaving, setSortSaving] = useState(false)
  const [orderTarget, setOrderTarget] = useState(null)
  const [orderSaving, setOrderSaving] = useState(false)
  const [nextSortOrder, setNextSortOrder] = useState(1)
  const [bulkFormOpen, setBulkFormOpen] = useState(false)
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [busyTaskId, setBusyTaskId] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [parentTask, setParentTask] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [completionOutcome, setCompletionOutcome] = useState({
    summary: '',
    deliverables: [],
    evidence: '',
    completionDate: new Date().toLocaleDateString('en-CA'),
  })
  const [activityByTask, setActivityByTask] = useState({})

  const loadTasks = useCallback(async () => {
    if (!goalId) {
      setTasks([])
      setLoading(false)
      return
    }

    setLoading(true)

    const [
      { data: projectData, error: projectError },
      { data: links, error: linkError },
    ] = await Promise.all([
      supabase
        .from('projects')
        .select('id, title, status')
        .order('title', { ascending: true }),
      supabase
        .from('task_goals')
        .select('task_id')
        .eq('goal_id', goalId),
    ])

    if (projectError) {
      showToast('error', `Could not load Projects: ${projectError.message}`)
    } else {
      setProjects(projectData ?? [])
    }

    if (linkError) {
      showToast('error', linkError.message)
      setLoading(false)
      return
    }

    const rootTaskIds = (links ?? []).map((link) => link.task_id)

    if (!rootTaskIds.length) {
      setTasks([])
      setActivityByTask({})
      setLoading(false)
      return
    }

    // Load the Goal's directly linked tasks first.
    const { data: rootTasks, error: rootError } = await supabase
      .from('tasks')
      .select('id, title, description, parent_task_id, project_id, status, sort_order, completed_at, created_at, updated_at')
      .in('id', rootTaskIds)
      .order('sort_order', { ascending: true })

    if (rootError) {
      showToast('error', rootError.message)
      setLoading(false)
      return
    }

    // Recursively load every descendant using parent_task_id.
    const allTasks = [...(rootTasks ?? [])]
    const loadedIds = new Set(allTasks.map((task) => task.id))
    let parentIds = allTasks.map((task) => task.id)

    while (parentIds.length) {
      const { data: children, error: childrenError } = await supabase
        .from('tasks')
        .select('id, title, description, parent_task_id, project_id, status, sort_order, completed_at, created_at, updated_at')
        .in('parent_task_id', parentIds)
        .order('sort_order', { ascending: true })

      if (childrenError) {
        showToast('error', `Could not load nested tasks: ${childrenError.message}`)
        setLoading(false)
        return
      }

      const newChildren = (children ?? []).filter(
        (task) => !loadedIds.has(task.id),
      )

      for (const task of newChildren) {
        loadedIds.add(task.id)
        allTasks.push(task)
      }

      parentIds = newChildren.map((task) => task.id)
    }

    // Load activity history for root tasks and all descendants.
    const allTaskIds = allTasks.map((task) => task.id)

    const { data: activityData, error: activityError } = await supabase
      .from('task_activity_entries')
      .select('id, task_id, event_type, details, occurred_at')
      .in('task_id', allTaskIds)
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

    setTasks(allTasks)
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

    const siblings = tasks.filter(
      (task) => task.parent_task_id === (parent?.id ?? null)
    )
    const nextOrder = siblings.length
      ? Math.max(...siblings.map((task) => Number(task.sort_order ?? 0))) + 1
      : 1

    setNextSortOrder(nextOrder)
    setEditingTask(null)
    setParentTask(parent)

    if (parent) {
      setFormOpen(false)
      setBulkFormOpen(true)
    } else {
      setBulkFormOpen(false)
      setFormOpen(true)
    }
  }

  function openEditForm(task) {
    if (archived) return

    setEditingTask(task)
    setParentTask(null)
    setNextSortOrder(Number(task.sort_order ?? 0))
    setBulkFormOpen(false)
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


  async function saveBulkSubtasks(items) {
    if (!parentTask || archived || saving) return

    setSaving(true)

    const rows = items.map((item) => ({
      title: item.title,
      description: item.description,
      sort_order: item.sort_order,
      parent_task_id: parentTask.id,
      status: 'pending',
    }))

    const { data: createdTasks, error: insertError } = await supabase
      .from('tasks')
      .insert(rows)
      .select('id')

    if (insertError) {
      showToast('error', insertError.message)
      setSaving(false)
      return
    }

    const { error: linkError } = await supabase
      .from('task_goals')
      .insert(createdTasks.map((task) => ({
        task_id: task.id,
        goal_id: goalId,
      })))

    if (linkError) {
      await supabase
        .from('tasks')
        .delete()
        .in('id', createdTasks.map((task) => task.id))

      showToast('error', `Could not assign subtasks to the Goal: ${linkError.message}`)
      setSaving(false)
      return
    }

    showToast('success', `${createdTasks.length} subtask(s) created successfully.`)
    setBulkFormOpen(false)
    setParentTask(null)
    setSaving(false)
    await loadTasks()
  }

  function openSortForm(task) {
    if (archived || busyTaskId || sortSaving) return
    setSortTarget(task)
  }

  async function saveSiblingSort(updates) {
    if (archived || sortSaving) return

    setSortSaving(true)

    const results = await Promise.all(
      updates.map((item) =>
        supabase
          .from('tasks')
          .update({ sort_order: item.sort_order })
          .eq('id', item.id)
      )
    )

    const failed = results.find((result) => result.error)

    if (failed) {
      await Promise.all(
        updates.map((item) =>
          supabase
            .from('tasks')
            .update({ sort_order: item.previousSortOrder })
            .eq('id', item.id)
        )
      )
      showToast('error', `Could not save task order: ${failed.error.message}`)
    } else {
      const orderById = new Map(
        updates.map((item) => [item.id, item.sort_order])
      )

      setTasks((current) => current.map((task) =>
        orderById.has(task.id)
          ? { ...task, sort_order: orderById.get(task.id) }
          : task
      ))

      showToast('success', 'Task order updated.')
      setSortTarget(null)
    }

    setSortSaving(false)
  }

  function openOrderForm(task) {
    if (archived || busyTaskId || orderSaving) return
    setOrderTarget(task)
  }

  async function saveTaskOrder(position) {
    if (!orderTarget || archived || orderSaving) return

    const siblings = tasks
      .filter((item) => item.parent_task_id === orderTarget.parent_task_id)
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))

    const currentIndex = siblings.findIndex((item) => item.id === orderTarget.id)
    if (currentIndex < 0) {
      showToast('error', 'Could not find this task in its sibling group.')
      setOrderTarget(null)
      return
    }

    const reordered = [...siblings]
    const [movingTask] = reordered.splice(currentIndex, 1)
    reordered.splice(position - 1, 0, movingTask)

    const updates = reordered.map((item, index) => ({
      id: item.id,
      sort_order: index + 1,
      previousSortOrder: item.sort_order ?? 0,
    }))

    setOrderSaving(true)

    const results = await Promise.all(
      updates.map((item) =>
        supabase.from('tasks')
          .update({ sort_order: item.sort_order })
          .eq('id', item.id)
      )
    )

    const failed = results.find((result) => result.error)

    if (failed) {
      await Promise.all(
        updates.map((item) =>
          supabase.from('tasks')
            .update({ sort_order: item.previousSortOrder })
            .eq('id', item.id)
        )
      )
      showToast('error', `Could not save task order: ${failed.error.message}`)
    } else {
      const orderById = new Map(updates.map((item) => [item.id, item.sort_order]))
      setTasks((current) => current.map((item) =>
        orderById.has(item.id)
          ? { ...item, sort_order: orderById.get(item.id) }
          : item
      ))
      showToast('success', 'Task position updated.')
      setOrderTarget(null)
    }

    setOrderSaving(false)
  }

  function toggleTask(task) {
    if (archived || tasks.some((item) => item.parent_task_id === task.id)) return

    if (task.status === 'completed') {
      setStatusTarget(task)
      return
    }

    confirmTaskStatusChange(task)
  }

  async function confirmTaskStatusChange(targetTask = null) {
    if ((!targetTask && !statusTarget) || archived || busyTaskId) return

    const task = targetTask || statusTarget
    const isReopening = task.status === 'completed'
    const nextStatus = isReopening ? 'pending' : 'completed'
    const completedAt = isReopening ? null : new Date().toISOString()

    setBusyTaskId(task.id)

    let activityEntryId = null
    let succeeded = false

    const details = isReopening
      ? { previous_completed_at: task.completed_at }
      : {
          outcome_summary: 'Task marked as completed.',
          deliverables: '',
          evidence: '',
          completion_date: new Date().toLocaleDateString('en-CA'),
        }

    try {
      const { data: activityEntry, error: activityError } = await supabase
        .from('task_activity_entries')
        .insert({
          task_id: task.id,
          event_type: isReopening ? 'reopened' : 'completed',
          details,
        })
        .select('id, task_id, event_type, details, occurred_at')
        .single()

      if (activityError) {
        throw new Error(`Could not save ${isReopening ? 'reopen' : 'completion'} history: ${activityError.message}`)
      }

      activityEntryId = activityEntry.id

      const { error: updateError } = await supabase
        .from('tasks')
        .update({
          status: nextStatus,
          completed_at: completedAt,
        })
        .eq('id', task.id)

      if (updateError) {
        await supabase
          .from('task_activity_entries')
          .delete()
          .eq('id', activityEntryId)

        activityEntryId = null
        throw new Error(`Could not update task: ${updateError.message}`)
      }

      succeeded = true

      // Update the existing task tree without reloading every task.
      setTasks((currentTasks) => {
        const updateTask = (items) =>
          items.map((item) => ({
            ...item,
            ...(item.id === task.id
              ? { status: nextStatus, completed_at: completedAt }
              : {}),
            children: updateTask(item.children ?? []),
          }))

        return updateTask(currentTasks)
      })

      // Preserve existing history and add the newly recorded activity.
      setActivityByTask((current) => {
        const existingEntries = current[task.id] ?? []

        return {
          ...current,
          [task.id]: [activityEntry, ...existingEntries].sort(
            (a, b) =>
              new Date(b.occurred_at).getTime() -
              new Date(a.occurred_at).getTime()
          ),
        }
      })

      setStatusTarget(null)
      showToast('success', isReopening ? 'Task reopened.' : 'Task completed.')
    } catch (error) {
      if (activityEntryId) {
        await supabase
          .from('task_deliverables')
          .delete()
          .eq('completion_activity_id', activityEntryId)

        await supabase
          .from('task_activity_entries')
          .delete()
          .eq('id', activityEntryId)
      }

      console.error('Task status change failed:', error)
      showToast(
        'error',
        error?.message || 'Something went wrong while updating this task.'
      )
    } finally {
      setBusyTaskId('')
    }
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
                goalId={goalId}
                archived={archived}
                onAddChild={openCreateForm}
                onEdit={openEditForm}
                onDelete={deleteTask}
                onToggle={toggleTask}
                busyTaskId={busyTaskId}
                activityEntries={activityByTask[task.id] ?? []}
                activityByTask={activityByTask}
                onSort={openSortForm}
                onOrder={openOrderForm}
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
          projects={projects}
          nextSortOrder={nextSortOrder}
          showProjectSelector={!parentTask && (!editingTask || !editingTask.parent_task_id)}
          onSave={saveTask}
          onClose={() => {
            setFormOpen(false)
            setEditingTask(null)
            setParentTask(null)
          }}
          saving={saving}
        />
      )}
      {bulkFormOpen && parentTask && (
        <BulkSubtaskForm
          key={parentTask.id}
          parentTask={parentTask}
          initialSortOrder={nextSortOrder}
          reservedSortOrders={tasks
            .filter((task) => task.parent_task_id === parentTask.id)
            .map((task) => Number(task.sort_order ?? 0))}
          onSave={saveBulkSubtasks}
          onClose={() => {
            setBulkFormOpen(false)
            setParentTask(null)
          }}
          saving={saving}
        />
      )}

      {sortTarget && (
        <SortTasksModal
          key={sortTarget.id}
          siblings={tasks
            .filter((task) => task.parent_task_id === sortTarget.id)
            .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))}
          onSave={saveSiblingSort}
          onClose={() => setSortTarget(null)}
          saving={sortSaving}
        />
      )}

      {orderTarget && (() => {
        const siblings = tasks
          .filter((task) => task.parent_task_id === orderTarget.parent_task_id)
          .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
        const currentPosition = siblings.findIndex((task) => task.id === orderTarget.id) + 1

        return (
          <TaskOrderModal
            key={orderTarget.id}
            task={orderTarget}
            currentPosition={currentPosition}
            totalSiblings={siblings.length}
            onSave={saveTaskOrder}
            onClose={() => setOrderTarget(null)}
            saving={orderSaving}
          />
        )
      })()}

      {statusTarget?.status === 'completed' && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !busyTaskId) setStatusTarget(null)
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="task-status-title"
            className="my-4 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto border border-neutral-700 bg-[#151818] p-4 shadow-2xl shadow-black/50 sm:my-6 sm:p-6"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-950/40 text-red-400">
              <RefreshCw size={20} />
            </div>

            <h3 id="task-status-title" className="mt-5 text-lg font-semibold text-white">
              Reopen this task?
            </h3>

            <p className="mt-2 text-sm leading-6 text-neutral-400">
              Reopen "{statusTarget.title}"? Its previous completion outcomes will remain in the permanent history.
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
                className="flex items-center gap-2 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyTaskId === statusTarget.id ? 'Updating...' : 'Confirm Reopen'}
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
            className="my-4 max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto border border-neutral-700 bg-[#151818] p-4 shadow-2xl shadow-black/50 sm:my-8 sm:p-6"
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
