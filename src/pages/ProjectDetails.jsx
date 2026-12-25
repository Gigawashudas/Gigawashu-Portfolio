import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  CalendarDays,
  Check,
  Circle,
  ChevronDown,
  ChevronRight,
  History,
  ListChecks,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'

const statusLabels = {
  planned: 'Planned',
  ongoing: 'Ongoing',
  completed: 'Completed',
}

function formatDate(value) {
  if (!value) return null

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function formatActivityDate(value) {
  if (!value) return 'Date not recorded'

  return new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Dhaka',
  }).format(new Date(value))
}

function buildTaskTree(tasks) {
  const nodes = new Map(
    tasks.map((task) => [task.id, { ...task, children: [] }]),
  )
  const roots = []

  nodes.forEach((node) => {
    const parent = node.parent_task_id ? nodes.get(node.parent_task_id) : null
    if (parent) parent.children.push(node)
    else roots.push(node)
  })

  function sortNodes(items) {
    items.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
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

function collectActivities(tasks, activityByTask) {
  const result = []

  function visit(task) {
    for (const entry of activityByTask[task.id] ?? []) {
      result.push({
        ...entry,
        task_title: task.title,
      })
    }

    task.children.forEach(visit)
  }

  tasks.forEach(visit)
  return result.sort(
    (a, b) => new Date(b.occurred_at) - new Date(a.occurred_at),
  )
}


function isSafeExternalUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false

  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function parseTableContent(content) {
  if (typeof content !== 'string' || !content.trim()) return []

  const lines = content.trim().split(/\r?\n/).filter(Boolean)
  const rows = lines.map((line) => {
    const separator = line.includes('\t') ? '\t' : '|'

    return line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split(separator)
      .map((cell) => cell.trim())
  })

  return rows.filter((row) =>
    !row.every((cell) => /^:?-{3,}:?$/.test(cell)),
  )
}

function DeliverableContent({ deliverable }) {
  if (!deliverable) return null

  const blocks = Array.isArray(deliverable.content)
    ? deliverable.content
    : []

  return (
    <article className="mt-5 border border-border p-5">
      <h3 className="text-sm font-semibold text-text-primary">
        {deliverable.title}
      </h3>

      {deliverable.description && (
        <p className="mt-2 whitespace-pre-wrap text-xs leading-7 text-text-secondary">
          {deliverable.description}
        </p>
      )}

      <div className="mt-4 space-y-5">
        {blocks.map((block, index) => {
          const key = block.id ?? `${block.type ?? 'block'}-${index}`
          const content = typeof block.content === 'string'
            ? block.content
            : ''

          if (block.type === 'heading') {
            return (
              <h4 key={key} className="text-base font-semibold text-text-primary">
                {content}
              </h4>
            )
          }

          if (block.type === 'code') {
            return (
              <pre
                key={key}
                className="overflow-x-auto border border-border bg-black/30 p-4 text-xs leading-6 text-text-secondary"
              >
                <code>{content}</code>
              </pre>
            )
          }

          if (block.type === 'table') {
            const rows = parseTableContent(content)

            if (!rows.length) return null

            return (
              <div key={key} className="overflow-x-auto border border-border">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-black/10">
                      {rows[0].map((cell, cellIndex) => (
                        <th
                          key={cellIndex}
                          className="border-r border-border px-3 py-3 font-semibold text-text-primary last:border-r-0"
                        >
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(1).map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-b border-border last:border-b-0">
                        {rows[0].map((_, cellIndex) => (
                          <td
                            key={cellIndex}
                            className="border-r border-border px-3 py-3 leading-6 text-text-secondary last:border-r-0"
                          >
                            {row[cellIndex] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }

          if (block.type === 'image') {
            if (!isSafeExternalUrl(content)) return null

            return (
              <figure key={key} className="space-y-2">
                <a href={content} target="_blank" rel="noreferrer">
                  <img
                    src={content}
                    alt={block.alt || block.caption || deliverable.title || 'Project deliverable image'}
                    loading="lazy"
                    className="max-h-[520px] max-w-full object-contain"
                  />
                </a>
                {block.caption && (
                  <figcaption className="text-xs leading-6 text-text-muted">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            )
          }

          if (block.type === 'file' || block.type === 'link') {
            if (!content) return null

            const safeUrl = isSafeExternalUrl(content)
            const label = block.label || content

            return (
              <div key={key}>
                {safeUrl ? (
                  <a
                    href={content}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 break-all text-xs text-[#E32636] hover:underline"
                  >
                    {label} <ExternalLink size={12} />
                  </a>
                ) : (
                  <span className="break-all text-xs text-text-secondary">
                    {label}
                  </span>
                )}
              </div>
            )
          }

          return (
            <p
              key={key}
              className="whitespace-pre-wrap break-words text-sm leading-7 text-text-secondary"
            >
              {content}
            </p>
          )
        })}
      </div>
    </article>
  )
}
function TaskMethodologyBranch({
  task,
  depth = 0,
  deliverableLinks = [],
}) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = task.children.length > 0
  const completed = task.status === 'completed'

  return (
    <div className="relative">
      <div
        className="flex items-start gap-3 border-b border-border py-4"
        style={{ marginLeft: `${Math.min(depth, 5) * 16}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-label={expanded ? 'Collapse task' : 'Expand task'}
            className="mt-0.5 text-text-muted hover:text-text-primary"
          >
            {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
        ) : (
          <span className="mt-0.5 w-4 shrink-0">
            {completed
              ? <Check size={15} className="text-[#E32636]" />
              : <Circle size={13} className="text-text-muted" />}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className={`text-sm ${completed ? 'text-text-muted' : 'text-text-primary'}`}>
              {task.title}
            </h3>
            <span className="font-mono text-[9px] uppercase tracking-widest text-text-muted">
              {completed ? 'Completed' : 'Pending'}
            </span>
          </div>

          {task.description && (
            <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-text-secondary">
              {task.description}
            </p>
          )}

          {deliverableLinks
            .filter((item) => item.section_task_id === task.id)
            .map((item) => (
              <DeliverableContent
                key={item.id}
                deliverable={item.deliverable}
              />
            ))}
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="border-l border-border pl-2">
          {task.children.map((child) => (
            <TaskMethodologyBranch
              key={child.id}
              task={child}
              depth={depth + 1}
              deliverableLinks={deliverableLinks}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function ActivityDetails({ details }) {
  if (!details || typeof details !== 'object') return null

  const fields = [
    ['outcome_summary', 'Completion Summary'],
    ['deliverables', 'Deliverables'],
    ['evidence', 'Evidence / Links'],
  ]

  const available = fields.filter(([key]) => details[key])

  if (!available.length) return null

  return (
    <div className="mt-4 space-y-3">
      {available.map(([key, label]) => (
        <div key={key}>
          <p className="mb-1 font-mono text-[9px] uppercase tracking-widest text-text-muted">
            {label}
          </p>
          <p className="whitespace-pre-wrap break-words text-xs leading-6 text-text-secondary">
            {details[key]}
          </p>
        </div>
      ))}
      {details.completion_date && (
        <p className="text-[10px] text-text-muted">
          Completion date: {formatDate(details.completion_date)}
        </p>
      )}
    </div>
  )
}

function ProjectDetails() {
  const { slug } = useParams()
  const [project, setProject] = useState(null)
  const [events, setEvents] = useState([])
  const [taskTree, setTaskTree] = useState([])
  const [activityByTask, setActivityByTask] = useState({})
  const [projectDeliverableLinks, setProjectDeliverableLinks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [taskError, setTaskError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProject() {
      setLoading(true)
      setError('')
      setTaskError('')
      setProject(null)
      setEvents([])
      setTaskTree([])
      setActivityByTask({})
      setProjectDeliverableLinks([])

      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .select('*')
        .eq('slug', slug)
        .eq('visibility', 'published')
        .maybeSingle()

      if (!active) return

      if (projectError || !projectData) {
        setError(projectError?.message || 'This project could not be found.')
        setLoading(false)
        return
      }

      setProject(projectData)

      // Load linked Project Description and Methodology Deliverables.
      const { data: deliverableLinks, error: deliverableLinksError } =
        await supabase
          .from('project_deliverable_links')
          .select(`
            id,
            deliverable_id,
            section_task_id,
            section_title,
            is_project_description,
            sort_order,
            deliverable:task_deliverables (
              id,
              task_id,
              title,
              description,
              content,
              sort_order
            )
          `)
          .eq('project_id', projectData.id)
          .order('sort_order', { ascending: true })

      if (!active) return

      if (deliverableLinksError) {
        setTaskError(deliverableLinksError.message)
      } else {
        setProjectDeliverableLinks(deliverableLinks ?? [])
      }

      // Load related academic events.
      const { data: linksData, error: linksError } = await supabase
        .from('event_projects')
        .select('event_id')
        .eq('project_id', projectData.id)

      if (!active) return

      if (linksError) {
        setError(linksError.message)
      } else {
        const eventIds = (linksData || []).map((item) => item.event_id)

        if (eventIds.length) {
          const { data: eventData, error: eventError } = await supabase
            .from('academic_events')
            .select('id, title, slug, event_date, category, summary')
            .in('id', eventIds)
            .eq('visibility', 'published')
            .order('event_date', { ascending: false })

          if (!active) return

          if (eventError) setError(eventError.message)
          else setEvents(eventData || [])
        }
      }

      // Load the single main task associated with this project.
      const { data: rootTasks, error: rootError } = await supabase
        .from('tasks')
        .select('id, title, description, parent_task_id, project_id, status, sort_order, completed_at, created_at')
        .eq('project_id', projectData.id)
        .is('parent_task_id', null)
        .order('sort_order', { ascending: true })

      if (!active) return

      if (rootError) {
        setTaskError(rootError.message)
        setLoading(false)
        return
      }

      const allTasks = [...(rootTasks ?? [])]
      const loadedIds = new Set(allTasks.map((task) => task.id))
      let parentIds = allTasks.map((task) => task.id)

      // Recursively load every descendant.
      while (parentIds.length) {
        const { data: children, error: childrenError } = await supabase
          .from('tasks')
          .select('id, title, description, parent_task_id, project_id, status, sort_order, completed_at, created_at')
          .in('parent_task_id', parentIds)
          .order('sort_order', { ascending: true })

        if (!active) return

        if (childrenError) {
          setTaskError(childrenError.message)
          break
        }

        const newChildren = (children ?? []).filter(
          (task) => !loadedIds.has(task.id),
        )

        newChildren.forEach((task) => {
          loadedIds.add(task.id)
          allTasks.push(task)
        })

        parentIds = newChildren.map((task) => task.id)
      }

      if (allTasks.length) {
        const { data: activityData, error: activityError } = await supabase
          .from('task_activity_entries')
          .select('id, task_id, event_type, details, occurred_at')
          .in('task_id', allTasks.map((task) => task.id))
          .order('occurred_at', { ascending: false })

        if (!active) return

        if (activityError) {
          setTaskError((current) => current || activityError.message)
        } else {
          const grouped = {}
          for (const entry of activityData ?? []) {
            if (!grouped[entry.task_id]) grouped[entry.task_id] = []
            grouped[entry.task_id].push(entry)
          }
          setActivityByTask(grouped)
        }
      }

      setTaskTree(buildTaskTree(allTasks))
      setLoading(false)
    }

    loadProject()
    return () => { active = false }
  }, [slug])

  const stats = useMemo(() => getLeafStats(taskTree), [taskTree])
  const progress = stats.total
    ? Math.round((stats.completed / stats.total) * 100)
    : 0

  const activityHistory = useMemo(
    () => collectActivities(taskTree, activityByTask),
    [taskTree, activityByTask],
  )

  if (loading) {
    return (
      <main className="page-container min-h-[70vh] py-24 text-sm text-text-muted">
        Loading project...
      </main>
    )
  }

  if (error && !project) {
    return (
      <main className="page-container min-h-[70vh] py-24">
        <p className="text-sm text-[#E32636]">{error}</p>
        <Link to="/projects" className="mt-8 inline-flex items-center gap-2 text-sm text-text-primary">
          <ArrowLeft size={16} /> Back to Projects
        </Link>
      </main>
    )
  }

  if (!project) return null

  return (
    <main className="page-container min-h-[70vh] py-16 sm:py-24">
      <Link
        to="/projects"
        className="mb-16 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-muted transition-colors hover:text-[#E32636]"
      >
        <ArrowLeft size={15} /> All Projects
      </Link>

      <article>
        <header className="max-w-4xl border-b border-border pb-12">
          <div className="mb-6 flex flex-wrap items-center gap-5 font-mono text-[10px] uppercase tracking-widest">
            <span className="text-[#E32636]">
              {statusLabels[project.status] || project.status}
            </span>

            {project.started_on && (
              <span className="flex items-center gap-2 text-text-muted">
                <CalendarDays size={13} />
                {formatDate(project.started_on)}
              </span>
            )}
          </div>

          <h1 className="font-display text-5xl font-normal leading-[1.02] tracking-tight text-text-primary sm:text-6xl md:text-7xl">
            {project.title}
          </h1>

          {project.summary && (
            <p className="mt-8 max-w-2xl text-base leading-8 text-text-secondary">
              {project.summary}
            </p>
          )}

          <div className="mt-8 flex flex-wrap gap-6">
            {project.repository_url && (
              <a
                href={project.repository_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary hover:text-[#E32636]"
              >
                Source Repository <ExternalLink size={14} />
              </a>
            )}

            {project.live_url && (
              <a
                href={project.live_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary hover:text-[#E32636]"
              >
                Live Project <ArrowUpRight size={15} />
              </a>
            )}
          </div>
        </header>

        {project.cover_image_url && (
          <div className="py-12">
            <img
              src={project.cover_image_url}
              alt={project.title}
              className="max-h-[620px] w-full object-cover"
            />
          </div>
        )}

        <div className="grid gap-14 border-b border-border py-14 md:grid-cols-[1fr_260px] md:gap-20">
          <section className="max-w-3xl">
            <h2 className="mb-6 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
              About this project
            </h2>

            {projectDeliverableLinks
              .filter((item) => item.is_project_description)
              .map((item) => (
                <DeliverableContent
                  key={item.id}
                  deliverable={item.deliverable}
                />
              ))}

            {!projectDeliverableLinks.some(
              (item) => item.is_project_description,
            ) && (
              <div className="whitespace-pre-wrap text-sm leading-8 text-text-secondary sm:text-base">
                {project.description || project.summary || 'No detailed description has been added yet.'}
              </div>
            )}
          </section>

          <aside className="space-y-8">
            {project.technologies?.length > 0 && (
              <div>
                <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
                  Technologies
                </h2>
                <div className="flex flex-wrap gap-2">
                  {project.technologies.map((technology) => (
                    <span
                      key={technology}
                      className="border border-border px-3 py-2 font-mono text-[10px] text-text-secondary"
                    >
                      {technology}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(project.started_on || project.completed_on) && (
              <div>
                <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
                  Timeline
                </h2>

                {project.started_on && (
                  <p className="text-sm text-text-secondary">
                    Started: {formatDate(project.started_on)}
                  </p>
                )}

                {project.completed_on && (
                  <p className="mt-2 text-sm text-text-secondary">
                    Completed: {formatDate(project.completed_on)}
                  </p>
                )}
              </div>
            )}
          </aside>
        </div>

        {/* Project methodology and progress */}
        <section className="border-b border-border py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
                Project Methodology
              </h2>
              <p className="mt-3 text-sm text-text-secondary">
                Main task and its nested implementation tasks.
              </p>
            </div>

            {taskTree.length > 0 && (
              <p className="font-mono text-xs text-text-muted">
                {stats.completed}/{stats.total} completed · {progress}%
              </p>
            )}
          </div>

          {taskError && (
            <p className="mt-5 border border-[#E32636]/30 p-4 text-xs leading-6 text-[#E32636]">
              Task information could not be fully loaded: {taskError}
            </p>
          )}

          {taskTree.length > 0 ? (
            <>
              <div
                className="mt-6 h-1.5 overflow-hidden bg-border"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Project task completion"
              >
                <div
                  className="h-full bg-[#E32636] transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="mt-6">
                {taskTree.map((task) => (
                  <TaskMethodologyBranch
                    key={task.id}
                    task={task}
                    deliverableLinks={projectDeliverableLinks}
                  />
                ))}
              </div>
            </>
          ) : !taskError ? (
            <p className="mt-6 text-sm text-text-muted">
              No methodology has been linked to this project yet.
            </p>
          ) : null}
        </section>

        {/* Complete task activity history */}
        <section className="border-b border-border py-14">
          <div className="flex items-center gap-3">
            <History size={17} className="text-[#E32636]" />
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
              Task Activity History
            </h2>
          </div>

          {activityHistory.length ? (
            <div className="mt-8 space-y-0">
              {activityHistory.map((entry) => {
                const completed = entry.event_type === 'completed'

                return (
                  <article key={entry.id} className="border-l border-border py-5 pl-5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`font-mono text-[10px] uppercase tracking-widest ${
                        completed ? 'text-[#E32636]' : 'text-text-muted'
                      }`}>
                        {completed ? 'Task completed' : entry.event_type}
                      </span>
                      <span className="text-[10px] text-text-muted">
                        {formatActivityDate(entry.occurred_at)}
                      </span>
                    </div>

                    <h3 className="mt-2 text-sm font-medium text-text-primary">
                      {entry.task_title}
                    </h3>

                    {entry.event_type === 'reopened' && (
                      <p className="mt-2 text-xs text-text-secondary">
                        This task was reopened. Previous completion records remain preserved.
                      </p>
                    )}

                    <ActivityDetails details={entry.details} />
                  </article>
                )
              })}
            </div>
          ) : (
            <p className="mt-6 text-sm text-text-muted">
              <ListChecks size={15} className="mr-2 inline" />
              No task activity has been recorded yet.
            </p>
          )}
        </section>

        <section className="py-14">
          <h2 className="mb-8 font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
            Related Events
          </h2>

          {events.length ? (
            <div className="divide-y divide-border border-y border-border">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="flex flex-col justify-between gap-5 py-7 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="mb-3 flex flex-wrap items-center gap-4 font-mono text-[10px] uppercase tracking-widest text-text-muted">
                      <span>{formatDate(event.event_date)}</span>
                      {event.category && <span className="text-[#E32636]">{event.category}</span>}
                    </div>

                    <h3 className="font-display text-2xl text-text-primary">
                      {event.title}
                    </h3>

                    {event.summary && (
                      <p className="mt-2 max-w-2xl text-sm text-text-secondary">
                        {event.summary}
                      </p>
                    )}
                  </div>

                  <Link
                    to={`/events/${event.slug}`}
                    className="inline-flex shrink-0 items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary hover:text-[#E32636]"
                  >
                    View Event Details <ArrowUpRight size={15} />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">
              No events have been linked to this project.
            </p>
          )}
        </section>
      </article>
    </main>
  )
}

export default ProjectDetails
