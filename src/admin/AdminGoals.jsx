import { useCallback, useEffect, useState } from 'react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Archive,
  ArchiveRestore,
  X,
  Eye,
  EyeOff,
  Target,
  RefreshCw,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import GoalTaskTree from './GoalTaskTree.jsx'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'

function formatGoalDate(value) {
  if (!value) return 'Not recorded'
  return new Intl.DateTimeFormat('en-BD', {
    timeZone: 'Asia/Dhaka',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

const emptyForm = {
  title: '',
  description: '',
  status: 'not_started',
  is_public: true,
}

const statusLabels = {
  not_started: 'Not started',
  active: 'Active',
  on_hold: 'On hold',
  completed: 'Completed',
}

const statusStyles = {
  not_started: 'border-neutral-700 text-neutral-400',
  active: 'border-red-500/40 text-red-400',
  on_hold: 'border-amber-500/40 text-amber-400',
  completed: 'border-emerald-500/40 text-emerald-400',
}

function GoalForm({ initialValue, onSave, onClose, saving }) {
  const [form, setForm] = useState(initialValue ?? emptyForm)

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function submit(event) {
    event.preventDefault()
    onSave({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
      <form
        onSubmit={submit}
        className="my-auto w-full max-w-xl border border-neutral-800 bg-[#111313] p-6 shadow-2xl md:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-500">
              Goal management
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              {initialValue?.id ? 'Edit Goal' : 'Create Goal'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="text-neutral-500 transition hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mt-7 space-y-5">
          <div>
            <label htmlFor="goal-title" className="mb-2 block text-sm text-neutral-300">
              Goal title
            </label>
            <input
              id="goal-title"
              required
              maxLength={200}
              value={form.title}
              onChange={(event) => update('title', event.target.value)}
              placeholder="Enter your career goal"
              className="w-full border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label htmlFor="goal-description" className="mb-2 block text-sm text-neutral-300">
              Description
            </label>
            <textarea
              id="goal-description"
              rows={4}
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              placeholder="Describe what you want to achieve..."
              className="w-full resize-y border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label htmlFor="goal-status" className="mb-2 block text-sm text-neutral-300">
              Status
            </label>
            <select
              id="goal-status"
              value={form.status}
              onChange={(event) => update('status', event.target.value)}
              className="w-full border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm outline-none focus:border-red-500"
            >
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-4 border border-neutral-800 p-4">
            <div className="flex items-center gap-3">
              {form.is_public ? (
                <Eye size={18} className="text-neutral-300" />
              ) : (
                <EyeOff size={18} className="text-neutral-500" />
              )}
              <div>
                <p className="text-sm font-medium">Public visibility</p>
                <p className="mt-1 text-xs text-neutral-500">
                  Allow this goal to appear on the public website.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.is_public}
              onChange={(event) => update('is_public', event.target.checked)}
              className="h-4 w-4 accent-red-600"
            />
          </label>
        </div>

        <div className="mt-7 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="border border-neutral-700 px-4 py-3 text-sm text-neutral-300 hover:bg-neutral-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !form.title.trim()}
            className="bg-red-600 px-5 py-3 text-sm font-semibold transition hover:bg-red-500 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Goal'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function AdminGoals() {
  const { showToast } = useToast()
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [editingGoal, setEditingGoal] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [expandedGoals, setExpandedGoals] = useState({})
  const [goalDetailsOpen, setGoalDetailsOpen] = useState({})
  const [goalActivity, setGoalActivity] = useState({})
  const [goalActivityLoading, setGoalActivityLoading] = useState({})

  function toggleGoalExpanded(goalId) {
    setExpandedGoals((current) => ({
      ...current,
      [goalId]: !current[goalId],
    }))
  }

  async function toggleGoalDetails(goalId) {
    const willOpen = !goalDetailsOpen[goalId]
    setGoalDetailsOpen((current) => ({ ...current, [goalId]: willOpen }))
    if (!willOpen || goalActivity[goalId]) return

    setGoalActivityLoading((current) => ({ ...current, [goalId]: true }))
    const { data, error } = await supabase
      .from('goal_activity_entries')
      .select('id, event_type, details, occurred_at')
      .eq('goal_id', goalId)
      .order('occurred_at', { ascending: false })

    if (error) {
      showToast('error', `Could not load Goal activity: ${error.message}`)
    } else {
      setGoalActivity((current) => ({ ...current, [goalId]: data ?? [] }))
    }
    setGoalActivityLoading((current) => ({ ...current, [goalId]: false }))
  }

  const loadGoals = useCallback(async () => {
    setLoading(true)
    const { data, error: queryError } = await supabase
      .from('goals')
      .select('*')
      .order('archived_at', { ascending: true, nullsFirst: true })
      .order('last_activity_at', { ascending: false })

    if (queryError) {
      showToast('error', queryError.message)
    } else {
      setGoals(data ?? [])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    loadGoals()
  }, [loadGoals])

  const visibleGoals = goals.filter((goal) => {
    const matchesSearch = `${goal.title} ${goal.description}`
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesFilter =
      filter === 'all' ||
      (filter === 'archived' && Boolean(goal.archived_at)) ||
      (filter === 'active' && !goal.archived_at && goal.status === 'active') ||
      (filter === 'not_started' && !goal.archived_at && goal.status === 'not_started') ||
      (filter === 'on_hold' && !goal.archived_at && goal.status === 'on_hold') ||
      (filter === 'completed' && !goal.archived_at && goal.status === 'completed')

    return matchesSearch && matchesFilter
  })

  function openCreateForm() {
    setEditingGoal(null)
    setFormOpen(true)
  }

  function openEditForm(goal) {
    setEditingGoal({
      id: goal.id,
      title: goal.title,
      description: goal.description,
      status: goal.status,
      is_public: goal.is_public,
    })
    setFormOpen(true)
  }

  async function saveGoal(form) {
    setSaving(true)
    const result = editingGoal?.id
      ? await supabase.from('goals').update(form).eq('id', editingGoal.id)
      : await supabase.from('goals').insert(form)

    if (result.error) {
      showToast('error', result.error.message)
      setSaving(false)
      return
    }

    setFormOpen(false)
    setEditingGoal(null)
    showToast('success', editingGoal?.id ? 'Goal updated successfully.' : 'Goal created successfully.')
    setSaving(false)
    await loadGoals()
  }

  async function toggleArchive(goal) {
    const archived = Boolean(goal.archived_at)
    const action = archived ? 'restore' : 'archive'

    if (!window.confirm(`Are you sure you want to ${action} "${goal.title}"?`)) {
      return
    }
    const { error: updateError } = await supabase
      .from('goals')
      .update({ archived_at: archived ? null : new Date().toISOString() })
      .eq('id', goal.id)

    if (updateError) {
      showToast('error', updateError.message)
      return
    }

    showToast('success', archived ? 'Goal restored.' : 'Goal archived.')
    await loadGoals()
  }

  async function deleteGoal(goal) {
    if (
      !window.confirm(
        `Permanently delete "${goal.title}"? Its task-goal links will also be removed. This cannot be undone.`,
      )
    ) {
      return
    }
    const { error: deleteError } = await supabase
      .from('goals')
      .delete()
      .eq('id', goal.id)

    if (deleteError) {
      showToast('error', deleteError.message)
      return
    }

    showToast('success', 'Goal permanently deleted.')
    await loadGoals()
  }

  return (
    <section className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-red-500">
            Career planning
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">Goals</h2>
          <p className="mt-2 text-sm text-neutral-500">
            Create and manage your career objectives.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 bg-red-600 px-4 py-3 text-sm font-semibold transition hover:bg-red-500"
        >
          <Plus size={17} />
          Create Goal
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="border border-neutral-800 bg-[#111313] p-5">
          <p className="text-sm text-neutral-500">Total goals</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums">
            {goals.filter((goal) => !goal.archived_at).length}
          </p>
        </div>
        <div className="border border-neutral-800 bg-[#111313] p-5">
          <p className="text-sm text-neutral-500">Active goals</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums">
            {goals.filter((goal) => !goal.archived_at && goal.status === 'active').length}
          </p>
        </div>
        <div className="border border-neutral-800 bg-[#111313] p-5">
          <p className="text-sm text-neutral-500">Archived goals</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums">
            {goals.filter((goal) => Boolean(goal.archived_at)).length}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 lg:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search goals..."
            aria-label="Search goals"
            className="w-full border border-neutral-800 bg-[#111313] py-3 pl-11 pr-4 text-sm outline-none focus:border-red-500"
          />
        </div>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filter goals"
          className="border border-neutral-800 bg-[#111313] px-4 py-3 text-sm text-neutral-300 outline-none focus:border-red-500"
        >
          <option value="all">All goals</option>
          <option value="active">Active</option>
          <option value="not_started">Not started</option>
          <option value="on_hold">On hold</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>

        <button
          onClick={loadGoals}
          aria-label="Refresh goals"
          className="flex items-center justify-center border border-neutral-800 px-4 py-3 text-neutral-400 transition hover:text-white"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-neutral-400">
            <RefreshCw size={16} className="animate-spin" />
            Loading goals...
          </div>
        ) : visibleGoals.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center border border-dashed border-neutral-800 px-5 text-center">
            <Target size={25} className="text-neutral-600" />
            <p className="mt-4 text-sm text-neutral-400">No goals found.</p>
            <p className="mt-1 text-xs text-neutral-600">
              Try another filter or create a new goal.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleGoals.map((goal) => (
              <article
                key={goal.id}
                className={`border border-neutral-800 bg-[#111313] p-5 transition hover:border-neutral-700 md:p-6 ${
                  goal.archived_at ? 'opacity-65' : ''
                }`}
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleGoalExpanded(goal.id)}
                        aria-expanded={Boolean(expandedGoals[goal.id])}
                        aria-label={`${expandedGoals[goal.id] ? 'Collapse' : 'Expand'} ${goal.title}`}
                        className="inline-flex items-center gap-2 text-left text-lg font-semibold transition hover:text-red-400"
                      >
                        {expandedGoals[goal.id]
                          ? <ChevronDown size={17} className="shrink-0 text-red-400" />
                          : <ChevronRight size={17} className="shrink-0 text-neutral-500" />}
                        {goal.title}
                      </button>

                      <span className={`border px-2 py-1 text-[10px] uppercase tracking-wider ${statusStyles[goal.status]}`}>
                        {statusLabels[goal.status]}
                      </span>

                      {goal.archived_at && (
                        <span className="border border-neutral-700 px-2 py-1 text-[10px] uppercase tracking-wider text-neutral-500">
                          Archived
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
                        {goal.is_public ? <Eye size={13} /> : <EyeOff size={13} />}
                        {goal.is_public ? 'Public' : 'Private'}
                      </span>
                    </div>

                    {goal.description && (
                      <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-neutral-400">
                        {goal.description}
                      </p>
                    )}

                    <p className="mt-3 text-xs text-neutral-600">
                      Last activity: {new Date(goal.last_activity_at).toLocaleDateString('en', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleGoalDetails(goal.id)}
                      aria-expanded={Boolean(goalDetailsOpen[goal.id])}
                      className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2.5 text-xs text-neutral-300 transition hover:border-neutral-500 hover:text-white"
                    >
                      {goalDetailsOpen[goal.id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      Details
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditForm(goal)}
                      aria-label={`Edit ${goal.title}`}
                      className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2.5 text-xs text-neutral-300 transition hover:border-neutral-500 hover:text-white"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      onClick={() => toggleArchive(goal)}
                      aria-label={`${goal.archived_at ? 'Restore' : 'Archive'} ${goal.title}`}
                      className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2.5 text-xs text-neutral-300 transition hover:border-neutral-500 hover:text-white"
                    >
                      {goal.archived_at ? <ArchiveRestore size={14} /> : <Archive size={14} />}
                      {goal.archived_at ? 'Restore' : 'Archive'}
                    </button>

                    <button
                      onClick={() => deleteGoal(goal)}
                      aria-label={`Delete ${goal.title}`}
                      className="inline-flex items-center gap-2 border border-red-900/60 px-3 py-2.5 text-xs text-red-400 transition hover:bg-red-950/30"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>

                {goalDetailsOpen[goal.id] && (
                  <section className="mt-5 border-t border-neutral-800 pt-5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                      Goal Details & Activity
                    </h4>

                    <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <p className="text-neutral-600">Created</p>
                        <p className="mt-1 text-neutral-300">{formatGoalDate(goal.created_at)}</p>
                      </div>
                      <div>
                        <p className="text-neutral-600">Last updated</p>
                        <p className="mt-1 text-neutral-300">{formatGoalDate(goal.updated_at)}</p>
                      </div>
                      <div>
                        <p className="text-neutral-600">Completed</p>
                        <p className="mt-1 text-neutral-300">{formatGoalDate(goal.completed_at)}</p>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-neutral-800 pt-4">
                      <p className="text-xs font-medium text-neutral-400">Permanent activity history</p>
                      {goalActivityLoading[goal.id] ? (
                        <p className="mt-3 text-xs text-neutral-500">Loading activity...</p>
                      ) : (goalActivity[goal.id] ?? []).length === 0 ? (
                        <p className="mt-3 text-xs text-neutral-600">No activity recorded yet.</p>
                      ) : (
                        <ol className="mt-3 space-y-3">
                          {(goalActivity[goal.id] ?? []).map((entry) => (
                            <li key={entry.id} className="flex gap-3 text-xs">
                              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                              <div>
                                <p className="text-neutral-300">
                                  {({
                                    created: 'Goal created',
                                    updated: 'Goal details updated',
                                    completed: 'Goal completed',
                                    reopened: 'Goal reopened',
                                    status_changed: 'Goal status changed',
                                  })[entry.event_type] ?? entry.event_type}
                                </p>
                                <p className="mt-1 text-neutral-600">
                                  {formatGoalDate(entry.occurred_at)}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </section>
                )}

                {expandedGoals[goal.id] && (
                  <GoalTaskTree
                    goalId={goal.id}
                    archived={Boolean(goal.archived_at)}
                  />
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      {formOpen && (
        <GoalForm
          key={editingGoal?.id ?? 'new-goal'}
          initialValue={editingGoal}
          onSave={saveGoal}
          onClose={() => {
            setFormOpen(false)
            setEditingGoal(null)
          }}
          saving={saving}
        />
      )}
    </section>
  )
}
