import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, CalendarDays, CheckCircle2, Circle,
  ExternalLink, Code2, RefreshCw, FolderKanban,
  ChevronDown, ChevronRight, Pencil, Save, X,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'
import { DEFAULT_PROJECT_PROFILE, ProjectProfileEditor, ProjectProfileDisplay } from '../components/ProjectProfile.jsx'
import ProjectOverviewEditor from '../components/ProjectOverviewEditor.jsx'
import ProjectCover from '../components/ProjectCover.jsx'

const statusLabels = {
  planned: 'Planned',
  ongoing: 'Ongoing',
  completed: 'Completed',
}

function formatDate(value) {
  if (!value) return 'Not recorded'

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-BD', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function TaskNode({ task, depth = 0, deliverablesByTask = {} }) {
  const [expanded, setExpanded] = useState(depth < 2)
  const completed = task.status === 'completed'
  const hasChildren = Boolean(task.children?.length)

  return (
    <div className="relative">
      <div
        className={`group flex items-start gap-3 border bg-[#111313] p-3 transition-colors sm:p-4 ${
          completed
            ? 'border-emerald-900/40 hover:border-emerald-700/60'
            : 'border-neutral-800 hover:border-neutral-600'
        }`}
      >
        <button
          type="button"
          onClick={() => hasChildren && setExpanded((value) => !value)}
          disabled={!hasChildren}
          aria-expanded={hasChildren ? expanded : undefined}
          aria-label={`${expanded ? 'Collapse' : 'Expand'} ${task.title}`}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center ${
            hasChildren
              ? 'text-neutral-400 transition hover:text-white'
              : 'cursor-default text-neutral-700'
          }`}
        >
          {hasChildren ? (
            expanded
              ? <ChevronDown size={16} />
              : <ChevronRight size={16} />
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-neutral-600" />
          )}
        </button>

        <div className="mt-0.5 shrink-0">
          {completed
            ? <CheckCircle2 size={17} className="text-emerald-400" />
            : <Circle size={17} className="text-neutral-500" />}
        </div>

        <div className="min-w-0 flex-1">
          <p className={`text-sm font-medium ${
            completed ? 'text-neutral-400' : 'text-neutral-200'
          }`}>
            {task.title}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className={`text-[10px] uppercase tracking-wider ${
              completed ? 'text-emerald-400' : 'text-neutral-500'
            }`}>
              {task.status?.replaceAll('_', ' ') ?? 'Unknown'}
            </span>
            {hasChildren && (
              <span className="text-[10px] text-neutral-600">
                {task.children.length} {task.children.length === 1 ? 'child' : 'children'}
              </span>
            )}
          </div>

          {(deliverablesByTask[task.id] ?? []).map((deliverable) => (
            <DeliverablePreview key={deliverable.id} deliverable={deliverable} />
          ))}
        </div>

        <Link
          to={`/admin/tasks/${task.id}`}
          className="mt-0.5 shrink-0 text-xs text-red-400 transition hover:text-red-300"
        >
          Details
        </Link>
      </div>

      {hasChildren && expanded && (
        <div className="ml-4 border-l border-neutral-700 pl-3 pt-2 sm:ml-6 sm:pl-4">
          <div className="space-y-2">
            {task.children.map((child) => (
              <TaskNode key={child.id} task={child} depth={depth + 1} deliverablesByTask={deliverablesByTask} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function collectLeafStats(tasks) {
  let total = 0
  let completed = 0

  function visit(task) {
    if (!task.children?.length) {
      total += 1
      if (task.status === 'completed') completed += 1
      return
    }

    task.children.forEach(visit)
  }

  tasks.forEach(visit)
  return { total, completed }
}

function InfoItem({ label, children }) {
  return (
    <div className="border-b border-neutral-800 py-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
        {label}
      </p>
      <div className="mt-2 text-sm text-neutral-200">{children || 'Not provided'}</div>
    </div>
  )
}


function DeliverablePreview({ deliverable }) {
  if (!deliverable) return null

  const blocks = Array.isArray(deliverable.content)
    ? deliverable.content
    : []

  return (
    <article className="mt-3 border border-neutral-800 bg-[#0b0d0d] p-4">
      <h4 className="text-sm font-semibold text-neutral-200">
        {deliverable.title}
      </h4>

      {deliverable.description && (
        <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-neutral-400">
          {deliverable.description}
        </p>
      )}

      <div className="mt-3 space-y-3">
        {blocks.map((block, index) => (
          <div key={block.id ?? index}>
            {block.type === 'heading' && (
              <h5 className="text-sm font-semibold text-neutral-200">
                {block.content}
              </h5>
            )}

            {block.type === 'paragraph' && (
              <p className="whitespace-pre-wrap text-xs leading-6 text-neutral-400">
                {block.content}
              </p>
            )}

            {block.type === 'code' && (
              <pre className="overflow-x-auto border border-neutral-800 bg-black p-3 text-xs text-emerald-300">
                <code>{block.content}</code>
              </pre>
            )}

            {block.type === 'table' && (
              <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-neutral-400">
                {block.content}
              </pre>
            )}

            {block.type === 'image' && block.content && (
              <a href={block.content} target="_blank" rel="noreferrer">
                <img
                  src={block.content}
                  alt={deliverable.title}
                  className="max-h-64 max-w-full object-contain"
                />
              </a>
            )}

            {(block.type === 'file' || block.type === 'link') && block.content && (
              <a
                href={block.content}
                target="_blank"
                rel="noreferrer"
                className="break-all text-xs text-emerald-400 hover:text-emerald-300"
              >
                {block.content}
              </a>
            )}
          </div>
        ))}
      </div>
    </article>
  )
}

export default function AdminProjectDetails() {
  const { projectId } = useParams()
  const { showToast } = useToast()

  const [project, setProject] = useState(null)
  const [events, setEvents] = useState([])
  const [availableEvents, setAvailableEvents] = useState([])
  const [selectedEventIds, setSelectedEventIds] = useState([])
  const [editingEvents, setEditingEvents] = useState(false)
  const [savingEvents, setSavingEvents] = useState(false)
  const [taskTree, setTaskTree] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingDescription, setEditingDescription] = useState(false)
  const [descriptionDraft, setDescriptionDraft] = useState('')
  const [savingDescription, setSavingDescription] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [editingProfile, setEditingProfile] = useState(false)
  const [savingOverview, setSavingOverview] = useState(false)
  const [availableDeliverables, setAvailableDeliverables] = useState([])

  const loadProject = useCallback(async () => {
    setLoading(true)

    const { data: projectData, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .maybeSingle()

    if (projectError) {
      showToast('error', projectError.message)
      setProject(null)
      setLoading(false)
      return
    }

    if (!projectData) {
      setProject(null)
      setLoading(false)
      return
    }

    setProject(projectData)

    const [
      { data: eventLinks, error: eventLinkError },
      { data: allEventData, error: allEventsError },
      { data: rootTasks, error: taskError },
    ] = await Promise.all([
      supabase
        .from('event_projects')
        .select('event_id')
        .eq('project_id', projectId),
      supabase
        .from('academic_events')
        .select('id, title, event_date, visibility')
        .order('event_date', { ascending: false }),
      supabase
        .from('tasks')
        .select('id, title, status, parent_task_id, sort_order')
        .eq('project_id', projectId)
        .is('parent_task_id', null)
        .order('sort_order', { ascending: true }),
    ])

    if (eventLinkError) showToast('error', eventLinkError.message)
    if (allEventsError) showToast('error', allEventsError.message)
    if (taskError) showToast('error', taskError.message)

    const linkedEventIds = (eventLinks ?? []).map((item) => item.event_id)
    setAvailableEvents(allEventData ?? [])
    setSelectedEventIds(linkedEventIds)
    setEvents(
      (allEventData ?? []).filter((event) => linkedEventIds.includes(event.id))
    )

    // Load descendants level-by-level in batches instead of
    // issuing a separate database query for every parent task.
    const allTasks = [...(rootTasks ?? [])]
    const loadedIds = new Set(allTasks.map((task) => task.id))
    let parentIds = allTasks.map((task) => task.id)

    while (parentIds.length) {
      const { data: children, error: childrenError } = await supabase
        .from('tasks')
        .select('id, title, status, parent_task_id, sort_order')
        .in('parent_task_id', parentIds)
        .order('sort_order', { ascending: true })

      if (childrenError) {
        showToast('error', childrenError.message)
        break
      }

      const newChildren = (children ?? []).filter(
        (task) => !loadedIds.has(task.id)
      )

      newChildren.forEach((task) => {
        loadedIds.add(task.id)
        allTasks.push(task)
      })

      parentIds = newChildren.map((task) => task.id)
    }

    const taskMap = new Map(
      allTasks.map((task) => [task.id, { ...task, children: [] }])
    )
    const tree = []

    for (const task of allTasks) {
      const node = taskMap.get(task.id)

      if (task.parent_task_id && taskMap.has(task.parent_task_id)) {
        taskMap.get(task.parent_task_id).children.push(node)
      } else {
        tree.push(node)
      }
    }

    setTaskTree(tree)

    const taskIds = allTasks.map((task) => task.id)

    if (taskIds.length) {
      const { data: deliverableData, error: deliverableError } = await supabase
        .from('task_deliverables')
        .select('id, task_id, title, description, content, sort_order, created_at')
        .in('task_id', taskIds)
        .order('sort_order', { ascending: true })

      if (deliverableError) {
        showToast('error', deliverableError.message)
      } else {
        setAvailableDeliverables(deliverableData ?? [])
      }
    } else {
      setAvailableDeliverables([])
    }

    setLoading(false)
  }, [projectId, showToast])

  async function saveEventAssociations() {
    setSavingEvents(true)

    const currentIds = events.map((event) => event.id)
    const nextIds = [...new Set(selectedEventIds)]
    const additions = nextIds.filter((id) => !currentIds.includes(id))
    const removals = currentIds.filter((id) => !nextIds.includes(id))

    if (additions.length) {
      const { error } = await supabase
        .from('event_projects')
        .insert(additions.map((eventId) => ({
          project_id: projectId,
          event_id: eventId,
        })))

      if (error) {
        showToast('error', `New event links could not be saved: ${error.message}`)
        setSavingEvents(false)
        return
      }
    }

    if (removals.length) {
      const { error } = await supabase
        .from('event_projects')
        .delete()
        .eq('project_id', projectId)
        .in('event_id', removals)

      if (error) {
        showToast('error', `Some event links could not be removed: ${error.message}`)
        await loadProject()
        setSavingEvents(false)
        return
      }
    }

    const updatedEvents = availableEvents.filter(
      (event) => nextIds.includes(event.id)
    )

    setEvents(updatedEvents)
    setSelectedEventIds(nextIds)
    setEditingEvents(false)
    setSavingEvents(false)
    showToast('success', 'Related academic events updated.')
  }

  async function saveDescription() {
    setSavingDescription(true)

    const { data, error } = await supabase
      .from('projects')
      .update({ description: descriptionDraft.trim() || null })
      .eq('id', projectId)
      .select('description')
      .single()

    if (error) {
      showToast('error', error.message)
      setSavingDescription(false)
      return
    }

    setProject((current) => ({ ...current, description: data.description }))
    setEditingDescription(false)
    setSavingDescription(false)
    showToast('success', 'Project description updated.')
  }


  async function saveProjectOverview(payload) {
    setSavingOverview(true)
    const { data, error } = await supabase
      .from('projects')
      .update(payload)
      .eq('id', projectId)
      .select('*')
      .single()

    if (error) {
      showToast('error', error.message)
      setSavingOverview(false)
      return false
    }

    setProject(data)
    showToast('success', 'Project overview updated.')
    setSavingOverview(false)
    return true
  }

  async function saveProfile(profileData) {
    setSavingProfile(true)

    const { data, error } = await supabase
      .from('projects')
      .update({ profile_data: profileData })
      .eq('id', projectId)
      .select('profile_data')
      .single()

    if (error) {
      showToast('error', error.message)
      setSavingProfile(false)
      return false
    }

    setProject((current) => ({ ...current, profile_data: data.profile_data }))
    setSavingProfile(false)
    showToast('success', 'Project profile updated.')
    return true
  }

  useEffect(() => {
    loadProject()
  }, [loadProject])

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-neutral-500">
        <RefreshCw size={16} className="animate-spin" />
        Loading Project details...
      </div>
    )
  }

  if (!project) {
    return (
      <section className="space-y-5">
        <Link to="/admin/projects" className="inline-flex items-center gap-2 text-sm text-neutral-400 hover:text-white">
          <ArrowLeft size={16} /> Back to Projects
        </Link>
        <div className="border border-neutral-800 p-8 text-sm text-neutral-400">
          Project not found or you do not have permission to view it.
        </div>
      </section>
    )
  }

  // Hide the overall Learning Phase and show only its project-related tasks.
  const projectTasks = taskTree.flatMap((task) => task.children ?? [])
  const deliverablesByTask = availableDeliverables.reduce((grouped, deliverable) => {
    if (!grouped[deliverable.task_id]) grouped[deliverable.task_id] = []
    grouped[deliverable.task_id].push(deliverable)
    return grouped
  }, {})

  const rootDeliverables = taskTree.flatMap((task) =>
    (deliverablesByTask[task.id] ?? []).map((deliverable) => ({
      ...deliverable,
      rootTaskTitle: task.title,
    })),
  )
  const stats = collectLeafStats(projectTasks)
  const progress = stats.total
    ? Math.round((stats.completed / stats.total) * 100)
    : 0

  return (
    <section className="mx-auto w-full max-w-[1440px] space-y-6 pb-12">
      <Link
        to="/admin/projects"
        className="inline-flex items-center gap-2 text-sm text-neutral-400 transition hover:text-white"
      >
        <ArrowLeft size={16} /> Back to Projects
      </Link>

      <header className="relative overflow-hidden border border-neutral-800 bg-[#111313] p-5 sm:p-8 lg:p-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`border px-2 py-1 text-[10px] uppercase tracking-wider ${
            project.visibility === 'published'
              ? 'border-emerald-500/30 text-emerald-400'
              : 'border-neutral-700 text-neutral-400'
          }`}>
            {project.visibility}
          </span>
          <span className="border border-neutral-700 px-2 py-1 text-[10px] uppercase tracking-wider text-neutral-400">
            {statusLabels[project.status] ?? project.status}
          </span>
        </div>

        <h1 className="mt-5 text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
          {project.title}
        </h1>

        {project.summary && (
          <p className="mt-4 max-w-3xl text-sm leading-7 text-neutral-400 sm:text-base">
            {project.summary}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/admin/projects"
            className="border border-neutral-700 px-4 py-2.5 text-xs text-neutral-300 transition hover:border-[#E32636] hover:text-white"
          >
            Projects list
          </Link>
          <a
            href={`/projects/${project.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-[#E32636] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            Public page <ExternalLink size={14} />
          </a>
        </div>
      </header>

      <nav className="sticky top-0 z-30 -mx-1 border-y border-neutral-800 bg-[#090A0A]/95 px-1 py-2 backdrop-blur-md" aria-label="Project sections"><div className="flex gap-1 overflow-x-auto">
        {[
          ['overview', 'Overview'],
          ['profile-editor', 'Portfolio Profile'],
          ['profile-preview', 'Saved Preview'],
          ['tasks-section', 'Tasks & Deliverables'],
          ['events-section', 'Academic Events'],
        ].map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="shrink-0 border border-transparent px-3 py-2.5 text-xs text-neutral-400 transition hover:border-neutral-700 hover:bg-neutral-900 hover:text-white"
          >
            {label}
          </a>
        ))}
      </div></nav>

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(280px,420px)]">
        <ProjectOverviewEditor
          project={project}
          onSave={saveProjectOverview}
          saving={savingOverview}
        />

        <div className="xl:sticky xl:top-24">
          <ProjectCover project={project} />
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-7">
          <section id="profile-editor" className="scroll-mt-24 border border-neutral-800 bg-[#111313] p-5 sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">Portfolio Project Profile</h2>
                <p className="mt-2 text-xs leading-6 text-neutral-500">
                  Manage the highlights, features, benchmark results, engineering quality and resource links displayed on the public project page.
                </p>
              </div>

              {editingProfile ? (
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2 text-xs text-neutral-300 transition hover:border-neutral-500 hover:text-white disabled:opacity-50"
                >
                  <X size={13} /> Cancel
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="inline-flex items-center gap-2 border border-[#E32636] px-3 py-2 text-xs text-white transition hover:bg-[#E32636]"
                >
                  <Pencil size={13} /> Edit Profile
                </button>
              )}
            </div>

            {editingProfile ? (
              <ProjectProfileEditor
                initialData={
                  project.profile_data && Object.keys(project.profile_data).length
                    ? project.profile_data
                    : (
                      project.repository_url === 'https://github.com/Gigawashudas/High-Performance-Data-Processing-Framework'
                      || project.title === 'High-Performance Data Processing Framework'
                    )
                      ? DEFAULT_PROJECT_PROFILE
                      : {}
                }
                onSave={async (profileData) => {
                  const saved = await saveProfile(profileData)
                  if (saved) setEditingProfile(false)
                  return saved
                }}
                saving={savingProfile}
              />
            ) : (
              <div id="profile-preview" className="scroll-mt-24">
                {project.profile_data && Object.keys(project.profile_data).length ? (
                  <ProjectProfileDisplay profile={project.profile_data} />
                ) : (
                  <p className="border border-dashed border-neutral-700 p-6 text-center text-sm text-neutral-500">
                    No saved profile yet. Select Edit Profile to create one.
                  </p>
                )}
              </div>
            )}
          </section>

          <section id="tasks-section" className="scroll-mt-24 border border-neutral-800 bg-[#111313] p-5 sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E32636]">Execution</p>
                <h2 className="mt-2 text-lg font-semibold text-white">Tasks & Deliverables</h2>
                <p className="mt-2 text-xs leading-6 text-neutral-500">
                  Review the project task hierarchy and open a task to manage its details and deliverable versions.
                </p>
              </div>
              <span className="border border-neutral-700 px-3 py-2 text-xs text-neutral-400">
                {stats.total} tasks · {availableDeliverables.length} deliverables
              </span>
            </div>

            {projectTasks.length ? (
              <div className="space-y-3">
                {projectTasks.map((task) => (
                  <TaskNode
                    key={task.id}
                    task={task}
                    deliverablesByTask={deliverablesByTask}
                  />
                ))}
              </div>
            ) : (
              <p className="border border-dashed border-neutral-700 p-6 text-center text-sm text-neutral-500">
                No project tasks found.
              </p>
            )}
          </section>

          <section id="events-section" className="scroll-mt-24 border border-neutral-800 bg-[#111313] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">Related Academic Events</h2>
                <p className="mt-2 text-xs text-neutral-500">
                  Link or unlink academic events associated with this project.
                </p>
              </div>

              {!editingEvents && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEventIds(events.map((event) => event.id))
                    setEditingEvents(true)
                  }}
                  className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2 text-xs text-neutral-300 transition hover:border-red-500 hover:text-white"
                >
                  <Pencil size={13} /> Edit Events
                </button>
              )}
            </div>

            {editingEvents ? (
              <div className="mt-5 space-y-4">
                {availableEvents.length ? (
                  <div className="max-h-80 space-y-1 overflow-y-auto border border-neutral-800 p-3">
                    {availableEvents.map((event) => (
                      <label
                        key={event.id}
                        className="flex cursor-pointer items-center gap-3 border-b border-neutral-800/70 py-3 last:border-0"
                      >
                        <input
                          type="checkbox"
                          checked={selectedEventIds.includes(event.id)}
                          onChange={(change) => {
                            setSelectedEventIds((current) =>
                              change.target.checked
                                ? [...current, event.id]
                                : current.filter((id) => id !== event.id)
                            )
                          }}
                          className="h-4 w-4 accent-red-600"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm text-neutral-200">
                            {event.title}
                          </span>
                          <span className="mt-1 block text-xs text-neutral-500">
                            {formatDate(event.event_date)} · {event.visibility}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="border border-neutral-800 p-4 text-sm text-neutral-500">
                    No academic events available. Create an event first.
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={saveEventAssociations}
                    disabled={savingEvents}
                    className="inline-flex items-center gap-2 bg-red-600 px-5 py-3 text-xs font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
                  >
                    <Save size={14} />
                    {savingEvents ? 'Saving...' : 'Save Events'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEventIds(events.map((event) => event.id))
                      setEditingEvents(false)
                    }}
                    disabled={savingEvents}
                    className="inline-flex items-center gap-2 border border-neutral-700 px-4 py-3 text-xs text-neutral-300 hover:text-white disabled:opacity-50"
                  >
                    <X size={14} /> Cancel
                  </button>
                </div>
              </div>
            ) : events.length ? (
              <div className="mt-4 divide-y divide-neutral-800">
                {events.map((event) => (
                  <div key={event.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div>
                      <p className="text-sm text-neutral-200">{event.title}</p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {formatDate(event.event_date)}
                      </p>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-500">
                      {event.visibility}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-neutral-500">No related events.</p>
            )}
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20">
          <section className="border border-neutral-800 bg-[#111313] p-5">
            <h2 className="text-lg font-semibold text-white">Project Information</h2>

            <InfoItem label="Project slug">{project.slug}</InfoItem>
            <InfoItem label="Status">{statusLabels[project.status] ?? project.status}</InfoItem>
            <InfoItem label="Visibility">{project.visibility}</InfoItem>
            <InfoItem label="Start date">
              <span className="inline-flex items-center gap-2">
                <CalendarDays size={14} /> {formatDate(project.started_on)}
              </span>
            </InfoItem>
            <InfoItem label="Completion date">{formatDate(project.completed_on)}</InfoItem>
            <InfoItem label="Sort order">{project.sort_order ?? 0}</InfoItem>
          </section>

          <section className="border border-neutral-800 bg-[#111313] p-5">
            <h2 className="text-lg font-semibold text-white">Technologies</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {(project.technologies ?? []).length ? (
                project.technologies.map((technology) => (
                  <span key={technology} className="border border-neutral-700 px-3 py-2 text-xs text-neutral-300">
                    {technology}
                  </span>
                ))
              ) : (
                <p className="text-sm text-neutral-500">No technologies listed.</p>
              )}
            </div>
          </section>


          <section className="border border-neutral-800 bg-[#111313] p-5">
            <h2 className="text-lg font-semibold text-white">Project Links</h2>
            <div className="mt-4 space-y-4">
              {project.repository_url && (
                <a href={project.repository_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 break-all text-sm text-neutral-400 hover:text-white">
                  <Code2 size={15} /> Repository <ExternalLink size={13} />
                </a>
              )}
              {project.live_url && (
                <a href={project.live_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 break-all text-sm text-neutral-400 hover:text-white">
                  <FolderKanban size={15} /> Live project <ExternalLink size={13} />
                </a>
              )}
              {!project.repository_url && !project.live_url && (
                <p className="text-sm text-neutral-500">No external links added.</p>
              )}
            </div>
          </section>
        </aside>
      </div>
    </section>
  )
}
