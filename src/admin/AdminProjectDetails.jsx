import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, CalendarDays, CheckCircle2, Circle,
  ExternalLink, Code2, RefreshCw, FolderKanban,
  ChevronDown, ChevronRight, Pencil, Save, X,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'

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
  const [taskTree, setTaskTree] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingDescription, setEditingDescription] = useState(false)
  const [descriptionDraft, setDescriptionDraft] = useState('')
  const [savingDescription, setSavingDescription] = useState(false)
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
      { data: rootTasks, error: taskError },
    ] = await Promise.all([
      supabase
        .from('event_projects')
        .select('event_id')
        .eq('project_id', projectId),
      supabase
        .from('tasks')
        .select('id, title, status, parent_task_id, sort_order')
        .eq('project_id', projectId)
        .is('parent_task_id', null)
        .order('sort_order', { ascending: true }),
    ])

    if (eventLinkError) showToast('error', eventLinkError.message)
    if (taskError) showToast('error', taskError.message)

    if (eventLinks?.length) {
      const eventIds = eventLinks.map((item) => item.event_id)
      const { data: eventData, error: eventsError } = await supabase
        .from('academic_events')
        .select('id, title, event_date, visibility')
        .in('id', eventIds)
        .order('event_date', { ascending: false })

      if (eventsError) showToast('error', eventsError.message)
      setEvents(eventData ?? [])
    } else {
      setEvents([])
    }

    async function loadChildren(parentId) {
      const { data, error } = await supabase
        .from('tasks')
        .select('id, title, status, parent_task_id, sort_order')
        .eq('parent_task_id', parentId)
        .order('sort_order', { ascending: true })

      if (error) {
        showToast('error', error.message)
        return []
      }

      return Promise.all(
        (data ?? []).map(async (child) => ({
          ...child,
          children: await loadChildren(child.id),
        }))
      )
    }

    const tree = await Promise.all(
      (rootTasks ?? []).map(async (task) => ({
        ...task,
        children: await loadChildren(task.id),
      }))
    )

    setTaskTree(tree)

    const taskIds = []
    function collectTaskIds(items) {
      for (const item of items) {
        taskIds.push(item.id)
        collectTaskIds(item.children ?? [])
      }
    }
    collectTaskIds(tree)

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

  const taskTitleById = {}
  function collectTaskTitles(items) {
    for (const task of items) {
      taskTitleById[task.id] = task.title
      collectTaskTitles(task.children ?? [])
    }
  }
  collectTaskTitles(taskTree)

  const allProjectDeliverables = availableDeliverables.map((deliverable) => ({
    ...deliverable,
    taskTitle: taskTitleById[deliverable.task_id] ?? 'Unknown Task',
  }))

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
    <section className="space-y-7">
      <Link
        to="/admin/projects"
        className="inline-flex items-center gap-2 text-sm text-neutral-400 transition hover:text-white"
      >
        <ArrowLeft size={16} /> Back to Projects
      </Link>

      <header className="border-b border-neutral-800 pb-7">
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

        <h1 className="mt-5 text-3xl font-semibold leading-tight text-white sm:text-4xl">
          {project.title}
        </h1>

        {project.summary && (
          <p className="mt-4 max-w-3xl text-sm leading-7 text-neutral-400">
            {project.summary}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/admin/projects"
            className="border border-neutral-700 px-4 py-2.5 text-xs text-neutral-300 transition hover:border-neutral-500 hover:text-white"
          >
            Projects list
          </Link>
          <a
            href={`/projects/${project.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 border border-neutral-700 px-4 py-2.5 text-xs text-neutral-300 transition hover:border-neutral-500 hover:text-white"
          >
            Public page <ExternalLink size={14} />
          </a>
        </div>
      </header>

      {project.cover_image_url && (
        <div className="overflow-hidden border border-neutral-800 bg-[#111313]">
          <img
            src={project.cover_image_url}
            alt={`${project.title} cover`}
            className="max-h-[420px] w-full object-cover"
          />
        </div>
      )}

      <div className="grid gap-7 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-7">
          <section className="border border-neutral-800 bg-[#111313] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-white">Project Description</h2>

              {!editingDescription && (
                <button
                  type="button"
                  onClick={() => {
                    setDescriptionDraft(project.description ?? '')
                    setEditingDescription(true)
                  }}
                  className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2 text-xs text-neutral-300 transition hover:border-neutral-500 hover:text-white"
                >
                  <Pencil size={13} /> Edit Description
                </button>
              )}
            </div>

            {editingDescription ? (
              <div className="mt-4 space-y-3">
                <textarea
                  value={descriptionDraft}
                  onChange={(event) => setDescriptionDraft(event.target.value)}
                  rows={9}
                  placeholder="Write the project description..."
                  className="w-full resize-y border border-neutral-700 bg-[#0b0d0d] p-4 text-sm leading-7 text-neutral-200 outline-none transition placeholder:text-neutral-600 focus:border-neutral-500"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={saveDescription}
                    disabled={savingDescription}
                    className="inline-flex items-center gap-2 bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Save size={14} />
                    {savingDescription ? 'Saving...' : 'Save Description'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingDescription(false)
                      setDescriptionDraft(project.description ?? '')
                    }}
                    disabled={savingDescription}
                    className="inline-flex items-center gap-2 border border-neutral-700 px-4 py-2.5 text-xs text-neutral-300 transition hover:border-neutral-500 hover:text-white disabled:opacity-50"
                  >
                    <X size={14} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-neutral-400">
                {project.description || 'No full description has been added yet.'}
              </div>
            )}
          </section>

          <section className="border border-neutral-800 bg-[#111313] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-white">Methodology & Tasks</h2>
              <span className="text-xs text-neutral-500">
                {stats.completed}/{stats.total} completed
              </span>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex justify-between text-xs text-neutral-400">
                <span>Leaf task progress</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 overflow-hidden bg-neutral-800">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {rootDeliverables.length > 0 && (
              <div className="mt-6 space-y-3">
                {rootDeliverables.map((deliverable) => (
                  <div key={deliverable.id}>
                    <p className="mb-2 text-[10px] uppercase tracking-wider text-neutral-500">
                      {deliverable.rootTaskTitle} · Project-level Deliverable
                    </p>
                    <DeliverablePreview deliverable={deliverable} />
                  </div>
                ))}
              </div>
            )}

            {projectTasks.length ? (
              <div className="mt-6 space-y-7">
                {projectTasks.map((section, index) => (
                  <div key={section.id}>
                    <div className="mb-3 flex items-start gap-3 border-b border-neutral-800 pb-3">
                      <span className="pt-0.5 text-xs font-semibold tracking-wider text-emerald-500">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-neutral-200">
                        {section.title}
                      </h3>
                    </div>

                    <div className="space-y-3 pl-3 sm:pl-5">
                      {section.children?.length ? (
                        section.children.map((task) => (
                          <TaskNode key={task.id} task={task} deliverablesByTask={deliverablesByTask} />
                        ))
                      ) : (
                        <TaskNode task={section} />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-5 border border-neutral-800 p-4 text-sm text-neutral-500">
                No main task is linked to this project yet.
              </p>
            )}
          </section>

          <section className="border border-neutral-800 bg-[#111313] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-white">
                All Project Deliverables
              </h2>
              <span className="text-xs text-neutral-500">
                {allProjectDeliverables.length} total
              </span>
            </div>

            {allProjectDeliverables.length ? (
              <div className="mt-5 space-y-5">
                {allProjectDeliverables.map((deliverable) => (
                  <div
                    key={deliverable.id}
                    className="border-t border-neutral-800 pt-4"
                  >
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-emerald-500">
                      Task: {deliverable.taskTitle}
                    </p>
                    <DeliverablePreview deliverable={deliverable} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 border border-neutral-800 p-4 text-sm text-neutral-500">
                No Deliverables have been added to this Project yet.
              </p>
            )}
          </section>

          <section className="border border-neutral-800 bg-[#111313] p-5 sm:p-7">
            <h2 className="text-lg font-semibold text-white">Related Academic Events</h2>

            {events.length ? (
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

        <aside className="space-y-6">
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

            <div className="mt-4 space-y-3">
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
