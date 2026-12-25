import { useCallback, useEffect, useState } from 'react'
import {
  Plus, Search, Pencil, Trash2, X, Eye, EyeOff,
  ExternalLink, Code2, FolderKanban, RefreshCw,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'

const emptyForm = {
  title: '',
  slug: '',
  summary: '',
  description: '',
  status: 'planned',
  visibility: 'draft',
  technologies: '',
  repository_url: '',
  live_url: '',
  cover_image_url: '',
  started_on: '',
  completed_on: '',
  sort_order: 0,
  event_ids: [],
}

const statusLabels = {
  planned: 'Planned',
  ongoing: 'Ongoing',
  completed: 'Completed',
}

function makeSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function ProjectForm({ initialValue, events, onSave, onClose, saving }) {
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    ...initialValue,
    technologies: (initialValue?.technologies ?? []).join(', '),
    event_ids: initialValue?.event_ids ?? [],
    started_on: initialValue?.started_on ?? '',
    completed_on: initialValue?.completed_on ?? '',
  }))
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(initialValue?.id))

  function update(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value }
      if (field === 'title' && !slugManuallyEdited) {
        next.slug = makeSlug(value)
      }
      return next
    })
  }

  function toggleEvent(eventId) {
    setForm((current) => ({
      ...current,
      event_ids: current.event_ids.includes(eventId)
        ? current.event_ids.filter((id) => id !== eventId)
        : [...current.event_ids, eventId],
    }))
  }

  function submit(event) {
    event.preventDefault()
    onSave({
      ...form,
      title: form.title.trim(),
      slug: makeSlug(form.slug),
      summary: form.summary.trim(),
      description: form.description.trim(),
      technologies: form.technologies
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      repository_url: form.repository_url.trim(),
      live_url: form.live_url.trim(),
      cover_image_url: form.cover_image_url.trim(),
      started_on: form.started_on || null,
      completed_on: form.completed_on || null,
      sort_order: Number(form.sort_order) || 0,
    })
  }

  const inputClass = 'w-full border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm outline-none focus:border-red-500'
  const labelClass = 'mb-2 block text-sm text-neutral-300'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
      <form onSubmit={submit} className="my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto border border-neutral-800 bg-[#111313] p-6 shadow-2xl md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-500">Project management</p>
            <h2 className="mt-2 text-2xl font-semibold">{initialValue?.id ? 'Edit Project' : 'Create Project'}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close form" className="text-neutral-500 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="project-title">Project title</label>
            <input id="project-title" required maxLength={200} className={inputClass} value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="Project title" />
          </div>
          <div>
            <label className={labelClass} htmlFor="project-slug">URL slug</label>
            <input id="project-slug" required className={inputClass} value={form.slug} onChange={(e) => { setSlugManuallyEdited(true); update('slug', e.target.value) }} placeholder="project-url-slug" />
          </div>

          <div className="md:col-span-2">
            <label className={labelClass} htmlFor="project-summary">Summary</label>
            <textarea id="project-summary" rows={2} className={inputClass} value={form.summary} onChange={(e) => update('summary', e.target.value)} placeholder="A short project overview" />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass} htmlFor="project-description">Full description</label>
            <textarea id="project-description" rows={7} className={inputClass} value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Describe the project, its purpose, implementation and outcomes..." />
          </div>

          <div>
            <label className={labelClass} htmlFor="project-status">Project status</label>
            <select id="project-status" className={inputClass} value={form.status} onChange={(e) => update('status', e.target.value)}>
              {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="project-visibility">Visibility</label>
            <select id="project-visibility" className={inputClass} value={form.visibility} onChange={(e) => update('visibility', e.target.value)}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className={labelClass} htmlFor="project-technologies">Technologies</label>
            <input id="project-technologies" className={inputClass} value={form.technologies} onChange={(e) => update('technologies', e.target.value)} placeholder="React, Django, PostgreSQL (comma separated)" />
          </div>

          <div>
            <label className={labelClass} htmlFor="project-repository">Repository URL</label>
            <input id="project-repository" type="url" className={inputClass} value={form.repository_url} onChange={(e) => update('repository_url', e.target.value)} placeholder="https://github.com/..." />
          </div>
          <div>
            <label className={labelClass} htmlFor="project-live">Live URL</label>
            <input id="project-live" type="url" className={inputClass} value={form.live_url} onChange={(e) => update('live_url', e.target.value)} placeholder="https://..." />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass} htmlFor="project-cover">Cover image URL</label>
            <input id="project-cover" type="url" className={inputClass} value={form.cover_image_url} onChange={(e) => update('cover_image_url', e.target.value)} placeholder="https://..." />
          </div>

          <div>
            <label className={labelClass} htmlFor="project-started">Start date</label>
            <input id="project-started" type="date" className={inputClass} value={form.started_on} onChange={(e) => update('started_on', e.target.value)} />
          </div>
          <div>
            <label className={labelClass} htmlFor="project-completed">Completion date</label>
            <input id="project-completed" type="date" className={inputClass} value={form.completed_on} onChange={(e) => update('completed_on', e.target.value)} />
          </div>
          <div>
            <label className={labelClass} htmlFor="project-order">Sort order</label>
            <input id="project-order" type="number" className={inputClass} value={form.sort_order} onChange={(e) => update('sort_order', e.target.value)} />
          </div>

          <div className="md:col-span-2">
            <div className="mb-3">
              <p className="text-sm font-medium">Related Events</p>
              <p className="mt-1 text-xs text-neutral-500">Select events related to this project. The relationship is shared with Events management.</p>
            </div>
            {events.length === 0 ? (
              <p className="border border-neutral-800 p-4 text-sm text-neutral-500">No events available yet.</p>
            ) : (
              <div className="max-h-52 space-y-2 overflow-y-auto border border-neutral-800 p-3">
                {events.map((item) => (
                  <label key={item.id} className="flex cursor-pointer items-center gap-3 py-1 text-sm text-neutral-300">
                    <input type="checkbox" checked={form.event_ids.includes(item.id)} onChange={() => toggleEvent(item.id)} className="h-4 w-4 accent-red-600" />
                    <span className="min-w-0 flex-1">{item.title}</span>
                    <span className={`text-xs ${item.visibility === 'published' ? 'text-emerald-400' : 'text-neutral-500'}`}>{item.visibility}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-7 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="border border-neutral-700 px-4 py-3 text-sm text-neutral-300 hover:bg-neutral-800">Cancel</button>
          <button type="submit" disabled={saving || !form.title.trim() || !form.slug.trim()} className="bg-red-600 px-5 py-3 text-sm font-semibold transition hover:bg-red-500 disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Project'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function AdminProjects() {
  const { showToast } = useToast()
  const [projects, setProjects] = useState([])
  const [events, setEvents] = useState([])
  const [links, setLinks] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    const [projectResult, eventResult, linkResult] = await Promise.all([
      supabase.from('projects').select('*').order('sort_order').order('created_at', { ascending: false }),
      supabase.from('academic_events').select('id, title, visibility').order('event_date', { ascending: false }),
      supabase.from('event_projects').select('event_id, project_id'),
    ])

    const failed = [projectResult, eventResult, linkResult].find((result) => result.error)
    if (failed) {
      showToast('error', failed.error.message)
    } else {
      setProjects(projectResult.data ?? [])
      setEvents(eventResult.data ?? [])
      setLinks(linkResult.data ?? [])
    }
    setLoading(false)
  }, [showToast])

  useEffect(() => {
    loadData()
  }, [loadData])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(project) {
    setEditing({
      ...project,
      event_ids: links.filter((link) => link.project_id === project.id).map((link) => link.event_id),
    })
    setFormOpen(true)
  }

  async function saveProject(form) {
    setSaving(true)
    const payload = {
      title: form.title,
      slug: form.slug,
      summary: form.summary,
      description: form.description,
      status: form.status,
      visibility: form.visibility,
      technologies: form.technologies,
      repository_url: form.repository_url,
      live_url: form.live_url,
      cover_image_url: form.cover_image_url,
      started_on: form.started_on,
      completed_on: form.completed_on,
      sort_order: form.sort_order,
    }

    const result = editing
      ? await supabase.from('projects').update(payload).eq('id', editing.id).select('id').single()
      : await supabase.from('projects').insert(payload).select('id').single()

    if (result.error) {
      showToast('error', result.error.message)
      setSaving(false)
      return
    }

    const projectId = editing?.id ?? result.data.id
    const clearResult = await supabase.from('event_projects').delete().eq('project_id', projectId)

    if (clearResult.error) {
      showToast('error', `Project saved, but event links could not be updated: ${clearResult.error.message}`)
      setSaving(false)
      await loadData()
      return
    }

    if (form.event_ids.length) {
      const insertResult = await supabase.from('event_projects').insert(
        form.event_ids.map((eventId) => ({ project_id: projectId, event_id: eventId }))
      )
      if (insertResult.error) {
        showToast('error', `Project saved, but some event links could not be saved: ${insertResult.error.message}`)
        setSaving(false)
        await loadData()
        return
      }
    }

    showToast('success', editing ? 'Project updated.' : 'Project created.')
    setFormOpen(false)
    setEditing(null)
    setSaving(false)
    await loadData()
  }

  async function deleteProject(project) {
    if (!window.confirm(`Delete "${project.title}"? This will also remove its Event links.`)) return

    const { error } = await supabase.from('projects').delete().eq('id', project.id)
    if (error) {
      showToast('error', error.message)
      return
    }
    showToast('success', 'Project deleted.')
    await loadData()
  }

  const filteredProjects = projects.filter((project) => {
    const matchesSearch = `${project.title} ${project.summary ?? ''}`.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || (filter === 'published' ? project.visibility === 'published' : project.visibility === filter)
    return matchesSearch && matchesFilter
  })

  return (
    <section>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-500">Portfolio content</p>
          <h1 className="mt-2 text-3xl font-semibold">Projects</h1>
          <p className="mt-2 text-sm text-neutral-500">Create and manage projects, publication status and related events.</p>
        </div>
        <button onClick={openCreate} className="flex items-center justify-center gap-2 bg-red-600 px-4 py-3 text-sm font-semibold transition hover:bg-red-500">
          <Plus size={17} /> Add Project
        </button>
      </div>

      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects..." className="w-full border border-neutral-800 bg-[#111313] py-3 pl-10 pr-4 text-sm outline-none focus:border-red-500" />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="border border-neutral-800 bg-[#111313] px-4 py-3 text-sm outline-none focus:border-red-500">
          <option value="all">All projects</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <button onClick={loadData} className="flex items-center justify-center gap-2 border border-neutral-800 px-4 py-3 text-sm text-neutral-400 hover:bg-neutral-800 hover:text-white">
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="mt-5 flex flex-wrap gap-4 text-xs text-neutral-500">
        <span>{projects.length} total projects</span>
        <span>{projects.filter((item) => item.visibility === 'published').length} published</span>
        <span>{projects.filter((item) => item.visibility === 'draft').length} drafts</span>
      </div>

      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="border border-neutral-800 p-10 text-center text-sm text-neutral-500">Loading projects...</div>
        ) : filteredProjects.length === 0 ? (
          <div className="border border-neutral-800 p-10 text-center">
            <FolderKanban size={28} className="mx-auto text-neutral-600" />
            <p className="mt-3 text-sm text-neutral-400">No projects found.</p>
            <p className="mt-1 text-xs text-neutral-600">Create a project or adjust your search.</p>
          </div>
        ) : filteredProjects.map((project) => {
          const relatedCount = links.filter((link) => link.project_id === project.id).length
          return (
            <article key={project.id} className="border border-neutral-800 bg-[#111313] p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold">{project.title}</h2>
                    <span className={`border px-2 py-1 text-[10px] uppercase tracking-wider ${project.visibility === 'published' ? 'border-emerald-500/30 text-emerald-400' : 'border-neutral-700 text-neutral-500'}`}>
                      {project.visibility === 'published' ? <><Eye size={11} className="mr-1 inline" /> Published</> : <><EyeOff size={11} className="mr-1 inline" /> Draft</>}
                    </span>
                    <span className="border border-neutral-700 px-2 py-1 text-[10px] uppercase tracking-wider text-neutral-400">{statusLabels[project.status] ?? project.status}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-neutral-500">{project.summary || 'No summary added.'}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-neutral-500">
                    {(project.technologies ?? []).map((technology) => <span key={technology} className="border border-neutral-800 px-2 py-1">{technology}</span>)}
                  </div>
                  <p className="mt-3 text-xs text-neutral-600">{relatedCount} related event{relatedCount === 1 ? '' : 's'} · /projects/{project.slug}</p>
                </div>
                <div className="flex shrink-0 items-start gap-2">
                  <Link
                    to={`/admin/projects/${project.id}`}
                    className="inline-flex items-center gap-2 border border-neutral-800 px-3 py-2.5 text-xs font-medium text-neutral-300 transition hover:border-red-500/50 hover:text-white"
                  >
                    <Eye size={15} />
                    Details
                  </Link>
                  {project.repository_url && <a href={project.repository_url} target="_blank" rel="noreferrer" aria-label="Open repository" className="border border-neutral-800 p-2.5 text-neutral-400 hover:text-white"><Code2 size={16} /></a>}
                  {project.live_url && <a href={project.live_url} target="_blank" rel="noreferrer" aria-label="Open live project" className="border border-neutral-800 p-2.5 text-neutral-400 hover:text-white"><ExternalLink size={16} /></a>}
                  <button onClick={() => openEdit(project)} aria-label="Edit project" className="border border-neutral-800 p-2.5 text-neutral-400 hover:text-white"><Pencil size={16} /></button>
                  <button onClick={() => deleteProject(project)} aria-label="Delete project" className="border border-neutral-800 p-2.5 text-neutral-500 hover:border-red-500/40 hover:text-red-400"><Trash2 size={16} /></button>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {formOpen && <ProjectForm initialValue={editing} events={events} onSave={saveProject} onClose={() => { if (!saving) { setFormOpen(false); setEditing(null) } }} saving={saving} />}
    </section>
  )
}
