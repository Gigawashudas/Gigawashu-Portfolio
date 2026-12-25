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
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'

function TaskForm({ initialValue, onSave, onClose, saving, title, projects = [], showProjectSelector = false }) {
  const [taskTitle, setTaskTitle] = useState(initialValue?.title ?? '')
  const [description, setDescription] = useState(initialValue?.description ?? '')
  const [projectId, setProjectId] = useState(initialValue?.project_id ?? '')

  function handleSubmit(event) {
    event.preventDefault()
    if (!taskTitle.trim()) return

    onSave({
      title: taskTitle.trim(),
      description: description.trim(),
      ...(showProjectSelector ? { project_id: projectId || null } : {}),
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
  depth = 0,
  onAddChild,
  onEdit,
  onDelete,
  onToggle,
  busyTaskId,
  activityEntries = [],
  activityByTask = {},
}) {
  const [expanded, setExpanded] = useState(true)
  const navigate = useNavigate()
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
        <div className="mt-2 space-y-2 border-l border-neutral-800 pl-2">
          {task.children.map((child) => (
            <TaskBranch
              key={child.id}
              task={child}
              goalId={goalId}
              depth={depth + 1}
              onAddChild={onAddChild}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggle={onToggle}
              busyTaskId={busyTaskId}
              activityEntries={activityByTask[child.id] ?? []}
              activityByTask={activityByTask}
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

    const { data: projectData, error: projectError } = await supabase
      .from('projects')
      .select('id, title, status')
      .order('title', { ascending: true })

    if (projectError) {
      showToast('error', `Could not load Projects: ${projectError.message}`)
    } else {
      setProjects(projectData ?? [])
    }

    const { data: links, error: linkError } = await supabase
      .from('task_goals')
      .select('task_id')
      .eq('goal_id', goalId)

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

    if (task.status !== 'completed') {
      setCompletionOutcome({
        summary: '',
        deliverables: [],
        evidence: '',
        completionDate: new Date().toLocaleDateString('en-CA'),
      })
    }

    setStatusTarget(task)
  }

  async function confirmTaskStatusChange() {
    if (!statusTarget || archived || busyTaskId) return

    const task = statusTarget
    const isReopening = task.status === 'completed'
    const nextStatus = isReopening ? 'pending' : 'completed'

    if (!isReopening && !completionOutcome.summary.trim()) {
      showToast('error', 'Please enter a completion summary.')
      return
    }

    setBusyTaskId(task.id)

    let activityEntryId = null
    let succeeded = false

    const details = isReopening
      ? { previous_completed_at: task.completed_at }
      : {
          outcome_summary: completionOutcome.summary.trim(),
          deliverables: '',
          evidence: completionOutcome.evidence.trim(),
          completion_date: completionOutcome.completionDate,
        }

    try {
      // Insert the detailed event first. The database trigger added in
      // migration 0009 recognizes it and skips its generic duplicate event.
      const { data: activityEntry, error: activityError } = await supabase
        .from('task_activity_entries')
        .insert({
          task_id: task.id,
          event_type: isReopening ? 'reopened' : 'completed',
          details,
        })
        .select('id')
        .single()

      if (activityError) {
        throw new Error(`Could not save ${isReopening ? 'reopen' : 'completion'} history: ${activityError.message}`)
      }

      activityEntryId = activityEntry.id

      if (!isReopening) {
        const { data: summaryRecord, error: summaryError } = await supabase
          .from('task_completion_summaries')
          .insert({
            task_id: task.id,
            completion_activity_id: activityEntryId,
            summary: completionOutcome.summary.trim(),
            completion_date: completionOutcome.completionDate || null,
          })
          .select('id')
          .single()

        if (summaryError) {
          throw new Error(`Could not save Completion Summary: ${summaryError.message}`)
        }

        const { error: summaryVersionError } = await supabase
          .from('task_completion_summary_versions')
          .insert({
            summary_id: summaryRecord.id,
            version_number: 1,
            summary: completionOutcome.summary.trim(),
          })

        if (summaryVersionError) {
          throw new Error(`Could not save Summary version: ${summaryVersionError.message}`)
        }

        // Deliverables are optional documentation. Their save failures
        // must never prevent the Task itself from being completed.
        for (const [index, deliverable] of completionOutcome.deliverables.entries()) {
          if (!deliverable.title.trim()) continue

          const blocks = deliverable.blocks
            .filter((block) => block.content.trim())
            .map((block) => ({
              id: block.id,
              type: block.type,
              content: block.content.trim(),
            }))

          if (!blocks.length) continue

          let savedDeliverableId = null

          try {
            const { data: savedDeliverable, error: deliverableError } = await supabase
              .from('task_deliverables')
              .insert({
                task_id: task.id,
                completion_activity_id: activityEntryId,
                title: deliverable.title.trim(),
                content: blocks,
                sort_order: index,
              })
              .select('id, title, description, content')
              .single()

            if (deliverableError) {
              throw new Error(deliverableError.message)
            }

            savedDeliverableId = savedDeliverable.id

            const { error: versionError } = await supabase
              .from('task_deliverable_versions')
              .insert({
                deliverable_id: savedDeliverable.id,
                version_number: 1,
                title: savedDeliverable.title,
                description: savedDeliverable.description,
                content: savedDeliverable.content,
              })

            if (versionError) {
              throw new Error(versionError.message)
            }
          } catch (deliverableSaveError) {
            // Avoid leaving a Deliverable without its initial version.
            if (savedDeliverableId) {
              await supabase
                .from('task_deliverables')
                .delete()
                .eq('id', savedDeliverableId)
            }

            console.error('Optional Deliverable could not be saved:', deliverableSaveError)
            showToast(
              'error',
              `Task completion will continue, but a Deliverable could not be saved: ${
                deliverableSaveError?.message || 'Unknown error'
              }`
            )
          }
        }
      }

      const { error: updateError } = await supabase
        .from('tasks')
        .update({
          status: nextStatus,
          completed_at: isReopening ? null : new Date().toISOString(),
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

    if (succeeded) {
      await loadTasks()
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
                onAddChild={openCreateForm}
                onEdit={openEditForm}
                onDelete={deleteTask}
                onToggle={toggleTask}
                busyTaskId={busyTaskId}
                activityEntries={activityByTask[task.id] ?? []}
                activityByTask={activityByTask}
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
      {statusTarget && (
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
            className="my-6 w-full max-w-lg border border-neutral-700 bg-[#151818] p-6 shadow-2xl shadow-black/50"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-950/40 text-red-400">
              {statusTarget.status === 'completed'
                ? <RefreshCw size={20} />
                : <Check size={20} />}
            </div>

            <h3 id="task-status-title" className="mt-5 text-lg font-semibold text-white">
              {statusTarget.status === 'completed'
                ? 'Reopen this task?'
                : 'Record completion outcome'}
            </h3>

            <p className="mt-2 text-sm leading-6 text-neutral-400">
              {statusTarget.status === 'completed'
                ? `Reopen "${statusTarget.title}"? Its previous completion outcomes will remain in the permanent history.`
                : `Describe the outcome of completing "${statusTarget.title}". This record will be preserved permanently.`}
            </p>

            {statusTarget.status !== 'completed' && (
              <div className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-300">
                    Completion Summary <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={completionOutcome.summary}
                    onChange={(event) => setCompletionOutcome((current) => ({
                      ...current,
                      summary: event.target.value,
                    }))}
                    placeholder="What was accomplished?"
                    className="mt-2 w-full resize-y border border-neutral-800 bg-[#090A0A] px-3 py-3 text-sm text-white outline-none focus:border-red-500"
                  />
                </div>

                <div className="space-y-4 border-t border-neutral-800 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-300">
                        Deliverables <span className="text-neutral-600">(optional)</span>
                      </label>
                      <p className="mt-1 text-[11px] text-neutral-600">
                        Add independent outputs with multiple content blocks.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCompletionOutcome((current) => ({
                        ...current,
                        deliverables: [
                          ...current.deliverables,
                          {
                            id: crypto.randomUUID(),
                            title: '',
                            blocks: [{
                              id: crypto.randomUUID(),
                              type: 'paragraph',
                              content: '',
                            }],
                          },
                        ],
                      }))}
                      className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2 text-xs text-neutral-300 hover:border-neutral-500 hover:text-white"
                    >
                      <Plus size={14} /> Add Deliverable
                    </button>
                  </div>

                  {completionOutcome.deliverables.map((deliverable, deliverableIndex) => (
                    <div key={deliverable.id} className="space-y-3 border border-neutral-800 bg-[#0d1010] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-medium text-neutral-300">
                          Deliverable {deliverableIndex + 1}
                        </p>
                        <button
                          type="button"
                          onClick={() => setCompletionOutcome((current) => ({
                            ...current,
                            deliverables: current.deliverables.filter((item) => item.id !== deliverable.id),
                          }))}
                          className="text-xs text-red-400 hover:text-red-300"
                        >
                          Remove
                        </button>
                      </div>

                      <input
                        value={deliverable.title}
                        onChange={(event) => setCompletionOutcome((current) => ({
                          ...current,
                          deliverables: current.deliverables.map((item) =>
                            item.id === deliverable.id
                              ? { ...item, title: event.target.value }
                              : item
                          ),
                        }))}
                        placeholder="Deliverable title"
                        className="w-full border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
                      />

                      {deliverable.blocks.map((block, blockIndex) => (
                        <div key={block.id} className="space-y-2 border-l-2 border-neutral-800 pl-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <select
                              value={block.type}
                              onChange={(event) => setCompletionOutcome((current) => ({
                                ...current,
                                deliverables: current.deliverables.map((item) =>
                                  item.id === deliverable.id
                                    ? {
                                        ...item,
                                        blocks: item.blocks.map((entry) =>
                                          entry.id === block.id
                                            ? { ...entry, type: event.target.value }
                                            : entry
                                        ),
                                      }
                                    : item
                                ),
                              }))}
                              className="border border-neutral-800 bg-[#090A0A] px-2 py-2 text-xs text-neutral-300 outline-none"
                            >
                              <option value="heading">Heading</option>
                              <option value="paragraph">Paragraph</option>
                              <option value="code">Code</option>
                              <option value="table">Table</option>
                              <option value="image">Image URL</option>
                              <option value="file">File URL</option>
                              <option value="link">Link</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => setCompletionOutcome((current) => ({
                                ...current,
                                deliverables: current.deliverables.map((item) =>
                                  item.id === deliverable.id
                                    ? { ...item, blocks: item.blocks.filter((entry) => entry.id !== block.id) }
                                    : item
                                ),
                              }))}
                              className="text-[11px] text-neutral-500 hover:text-red-400"
                            >
                              Remove block
                            </button>
                          </div>

                          <textarea
                            rows={block.type === 'code' || block.type === 'table' ? 5 : 3}
                            value={block.content}
                            onChange={(event) => setCompletionOutcome((current) => ({
                              ...current,
                              deliverables: current.deliverables.map((item) =>
                                item.id === deliverable.id
                                  ? {
                                      ...item,
                                      blocks: item.blocks.map((entry) =>
                                        entry.id === block.id
                                          ? { ...entry, content: event.target.value }
                                          : entry
                                      ),
                                    }
                                  : item
                              ),
                            }))}
                            placeholder={
                              block.type === 'code' ? 'Paste code...' :
                              block.type === 'table' ? 'Add table data...' :
                              block.type === 'image' ? 'Image URL...' :
                              block.type === 'file' ? 'File URL...' :
                              block.type === 'link' ? 'URL or link description...' :
                              block.type === 'heading' ? 'Heading text...' :
                              'Write content...'
                            }
                            className="w-full resize-y border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
                          />
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => setCompletionOutcome((current) => ({
                          ...current,
                          deliverables: current.deliverables.map((item) =>
                            item.id === deliverable.id
                              ? {
                                  ...item,
                                  blocks: [
                                    ...item.blocks,
                                    {
                                      id: crypto.randomUUID(),
                                      type: 'paragraph',
                                      content: '',
                                    },
                                  ],
                                }
                              : item
                          ),
                        }))}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        + Add content block
                      </button>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300">
                    Evidence / Links <span className="text-neutral-600">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={completionOutcome.evidence}
                    onChange={(event) => setCompletionOutcome((current) => ({
                      ...current,
                      evidence: event.target.value,
                    }))}
                    placeholder="Add URLs, repository links, documents, or evidence."
                    className="mt-2 w-full resize-y border border-neutral-800 bg-[#090A0A] px-3 py-3 text-sm text-white outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-300">
                    Completion Date
                  </label>
                  <input
                    type="date"
                    required
                    value={completionOutcome.completionDate}
                    onChange={(event) => setCompletionOutcome((current) => ({
                      ...current,
                      completionDate: event.target.value,
                    }))}
                    className="mt-2 w-full border border-neutral-800 bg-[#090A0A] px-3 py-3 text-sm text-white outline-none focus:border-red-500"
                  />
                </div>
              </div>
            )}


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
                disabled={
                  Boolean(busyTaskId) ||
                  (statusTarget.status !== 'completed' && !completionOutcome.summary.trim())
                }
                onClick={confirmTaskStatusChange}
                className="flex items-center gap-2 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busyTaskId === statusTarget.id
                  ? 'Updating...'
                  : statusTarget.status === 'completed'
                    ? 'Confirm Reopen'
                    : 'Confirm Completion'}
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
