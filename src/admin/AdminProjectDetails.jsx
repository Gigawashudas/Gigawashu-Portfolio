import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, CalendarDays, CheckCircle2, Circle,
  ExternalLink, Code2, RefreshCw, FolderKanban,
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

function TaskNode({ task, depth = 0 }) {
  const completed = task.status === 'completed'

  return (
    <div className="space-y-2">
      <div
        className="flex items-start gap-3 border border-neutral-800 bg-[#111313] p-4"
        style={{ marginLeft: `${Math.min(depth, 5) * 16}px` }}
      >
        <div className="mt-0.5 text-neutral-500">
          {completed
            ? <CheckCircle2 size={17} className="text-emerald-400" />
            : <Circle size={17} />}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-neutral-200">{task.title}</p>
          <p className="mt-1 text-xs capitalize text-neutral-500">
            {task.status?.replaceAll('_', ' ') ?? 'Unknown'}
          </p>
        </div>
      </div>

      {task.children?.map((child) => (
        <TaskNode key={child.id} task={child} depth={depth + 1} />
      ))}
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

export default function AdminProjectDetails() {
  const { projectId } = useParams()
  const { showToast } = useToast()

  const [project, setProject] = useState(null)
  const [events, setEvents] = useState([])
  const [taskTree, setTaskTree] = useState([])
  const [loading, setLoading] = useState(true)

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
    setLoading(false)
  }, [projectId, showToast])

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

  const stats = collectLeafStats(taskTree)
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
            <h2 className="text-lg font-semibold text-white">Project Description</h2>
            <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-neutral-400">
              {project.description || 'No full description has been added yet.'}
            </div>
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

            {taskTree.length ? (
              <div className="mt-6 space-y-3">
                {taskTree.map((task) => (
                  <TaskNode key={task.id} task={task} />
                ))}
              </div>
            ) : (
              <p className="mt-5 border border-neutral-800 p-4 text-sm text-neutral-500">
                No main task is linked to this project yet.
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
