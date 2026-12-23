import { useCallback, useEffect, useState } from 'react'
import {
  Plus, Search, Pencil, Trash2, X, RefreshCw,
  CalendarDays, Upload, FileText, Image as ImageIcon,
  ExternalLink, Link2, Unlink, Eye, EyeOff,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'

const BUCKET = 'academic-event-media'

const emptyForm = {
  title: '',
  slug: '',
  event_date: new Date().toISOString().slice(0, 10),
  category: '',
  summary: '',
  description: '',
  notes: '',
  visibility: 'draft',
  projectIds: [],
  files: [],
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function formatDate(value) {
  if (!value) return 'Date not recorded'
  return new Intl.DateTimeFormat('en-BD', {
    timeZone: 'Asia/Dhaka',
    dateStyle: 'long',
  }).format(new Date(`${value}T00:00:00`))
}

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm text-neutral-300">{label}</label>
      {children}
    </div>
  )
}

const inputClass =
  'w-full border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm text-white outline-none focus:border-red-500'

function EventForm({ initialValue, projects, onSave, onClose, saving }) {
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    ...initialValue,
    projectIds: initialValue?.projectIds ?? [],
    files: [],
  }))

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function toggleProject(projectId) {
    setForm((current) => ({
      ...current,
      projectIds: current.projectIds.includes(projectId)
        ? current.projectIds.filter((id) => id !== projectId)
        : [...current.projectIds, projectId],
    }))
  }

  function submit(event) {
    event.preventDefault()
    onSave({
      ...form,
      title: form.title.trim(),
      slug: form.slug.trim() || slugify(form.title),
      category: form.category.trim(),
      summary: form.summary.trim(),
      description: form.description.trim(),
      notes: form.notes.trim(),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm md:p-6">
      <form
        onSubmit={submit}
        className="my-auto w-full max-w-3xl border border-neutral-800 bg-[#111313] p-5 shadow-2xl md:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-red-500">
              Academic archive
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              {initialValue?.id ? 'Edit Academic Event' : 'Create Academic Event'}
            </h2>
            <p className="mt-2 text-sm text-neutral-500">
              Record an academic milestone, activity or achievement.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={20} className="text-neutral-500 hover:text-white" />
          </button>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <Field label="Event title">
              <input
                required
                maxLength={200}
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                placeholder="e.g. Research presentation"
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Event date">
            <input
              required
              type="date"
              value={form.event_date}
              onChange={(e) => update('event_date', e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Category">
            <input
              required
              maxLength={100}
              value={form.category}
              onChange={(e) => update('category', e.target.value)}
              placeholder="e.g. Research, Conference, Workshop"
              className={inputClass}
            />
          </Field>

          <div className="md:col-span-2">
            <Field label="URL slug (optional)">
              <input
                value={form.slug}
                onChange={(e) => update('slug', e.target.value)}
                placeholder="Generated automatically from the title"
                className={inputClass}
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Short summary">
              <textarea
                rows={2}
                value={form.summary}
                onChange={(e) => update('summary', e.target.value)}
                placeholder="A short introduction for the Academic Events listing."
                className={`${inputClass} resize-y`}
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Full description">
              <textarea
                rows={6}
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                placeholder="Describe the event, your participation and its academic significance..."
                className={`${inputClass} resize-y`}
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Additional notes (optional)">
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => update('notes', e.target.value)}
                placeholder="Additional context or personal career reflection..."
                className={`${inputClass} resize-y`}
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Visibility">
              <select
                value={form.visibility}
                onChange={(e) => update('visibility', e.target.value)}
                className={inputClass}
              >
                <option value="draft">Draft — hidden from public</option>
                <option value="published">Published — visible publicly</option>
              </select>
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Related projects">
              <div className="max-h-48 space-y-2 overflow-y-auto border border-neutral-800 bg-[#090A0A] p-3">
                {projects.length === 0 ? (
                  <p className="text-sm text-neutral-500">No projects available yet.</p>
                ) : projects.map((project) => (
                  <label
                    key={project.id}
                    className="flex cursor-pointer items-center gap-3 py-1 text-sm text-neutral-300"
                  >
                    <input
                      type="checkbox"
                      checked={form.projectIds.includes(project.id)}
                      onChange={() => toggleProject(project.id)}
                      className="h-4 w-4 accent-red-600"
                    />
                    <span>{project.title}</span>
                    <span className="text-xs text-neutral-600">{project.visibility}</span>
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-neutral-600">
                Select any projects connected to this academic event.
              </p>
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Images and documents (maximum 20 MB per file)">
              <label className="flex cursor-pointer items-center gap-3 border border-dashed border-neutral-700 bg-[#090A0A] p-4 transition hover:border-red-500">
                <Upload size={19} className="text-red-400" />
                <span className="text-sm text-neutral-300">Choose files to upload</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                  className="sr-only"
                  onChange={(e) => update('files', [
                    ...form.files,
                    ...Array.from(e.target.files ?? []),
                  ])}
                />
              </label>

              {form.files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {form.files.map((file, index) => (
                    <div key={`${file.name}-${index}`} className="flex items-center justify-between gap-3 text-xs text-neutral-400">
                      <span className="truncate">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => update('files', form.files.filter((_, i) => i !== index))}
                        className="shrink-0 text-red-400 hover:text-red-300"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Field>
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-3 border-t border-neutral-800 pt-5">
          <button
            type="button"
            onClick={onClose}
            className="border border-neutral-700 px-4 py-3 text-sm text-neutral-300 hover:bg-neutral-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || !form.title.trim() || !form.category.trim()}
            className="bg-red-600 px-5 py-3 text-sm font-semibold hover:bg-red-500 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Event'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function AdminAcademicEvents() {
  const { showToast } = useToast()
  const [events, setEvents] = useState([])
  const [projects, setProjects] = useState([])
  const [links, setLinks] = useState([])
  const [media, setMedia] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [expanded, setExpanded] = useState({})

  const loadData = useCallback(async () => {
    setLoading(true)

    const [eventResult, projectResult, linkResult, mediaResult] = await Promise.all([
      supabase.from('academic_events').select('*').order('event_date', { ascending: false }),
      supabase.from('projects').select('id, title, visibility').order('title'),
      supabase.from('event_projects').select('event_id, project_id'),
      supabase.from('academic_event_media').select('*').order('sort_order'),
    ])

    const failed = [eventResult, projectResult, linkResult, mediaResult]
      .find((result) => result.error)

    if (failed) {
      showToast('error', failed.error.message)
    } else {
      setEvents(eventResult.data ?? [])
      setProjects(projectResult.data ?? [])
      setLinks(linkResult.data ?? [])
      setMedia(mediaResult.data ?? [])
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

  function openEdit(event) {
    setEditing({
      ...event,
      projectIds: links
        .filter((link) => link.event_id === event.id)
        .map((link) => link.project_id),
    })
    setFormOpen(true)
  }

  async function uploadFiles(eventId, files) {
    for (const file of files) {
      if (file.size > 20 * 1024 * 1024) {
        throw new Error(`${file.name} exceeds the 20 MB file limit.`)
      }

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-')
      const path = `${eventId}/${crypto.randomUUID()}-${safeName}`

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { upsert: false })

      if (uploadError) throw uploadError

      const { data: publicData } = supabase.storage.from(BUCKET).getPublicUrl(path)

      const { error: insertError } = await supabase
        .from('academic_event_media')
        .insert({
          event_id: eventId,
          media_type: file.type.startsWith('image/') ? 'image' : 'document',
          file_name: file.name,
          storage_path: path,
          mime_type: file.type,
        })

      if (insertError) {
        await supabase.storage.from(BUCKET).remove([path])
        throw insertError
      }
    }
  }

  async function saveEvent(form) {
    setSaving(true)

    const { projectIds, files, ...eventData } = form
    const payload = {
      title: eventData.title,
      slug: eventData.slug || slugify(eventData.title) || `event-${Date.now()}`,
      event_date: eventData.event_date,
      category: eventData.category,
      summary: eventData.summary,
      description: eventData.description,
      notes: eventData.notes,
      visibility: eventData.visibility,
    }

    const result = editing?.id
      ? await supabase.from('academic_events').update(payload).eq('id', editing.id).select('id').single()
      : await supabase.from('academic_events').insert(payload).select('id').single()

    if (result.error) {
      showToast('error', result.error.message)
      setSaving(false)
      return
    }

    const eventId = result.data.id

    const { error: clearLinksError } = await supabase
      .from('event_projects')
      .delete()
      .eq('event_id', eventId)

    if (clearLinksError) {
      showToast('error', clearLinksError.message)
      setSaving(false)
      return
    }

    if (projectIds.length) {
      const { error: linkError } = await supabase
        .from('event_projects')
        .insert(projectIds.map((projectId) => ({
          event_id: eventId,
          project_id: projectId,
        })))

      if (linkError) {
        showToast('error', linkError.message)
        setSaving(false)
        return
      }
    }

    try {
      await uploadFiles(eventId, files)
    } catch (error) {
      showToast('error', `Event saved, but an attachment failed: ${error.message}`)
      setSaving(false)
      await loadData()
      setFormOpen(false)
      return
    }

    showToast('success', editing ? 'Academic event updated.' : 'Academic event created.')
    setFormOpen(false)
    setEditing(null)
    setSaving(false)
    await loadData()
  }

  async function deleteMedia(item) {
    if (!window.confirm(`Remove "${item.file_name}"?`)) return

    const { error: storageError } = await supabase.storage
      .from(BUCKET)
      .remove([item.storage_path])

    if (storageError) {
      showToast('error', storageError.message)
      return
    }

    const { error } = await supabase
      .from('academic_event_media')
      .delete()
      .eq('id', item.id)

    if (error) showToast('error', error.message)
    else {
      showToast('success', 'Attachment removed.')
      await loadData()
    }
  }

  async function deleteEvent(event) {
    if (!window.confirm(`Permanently delete "${event.title}" and its attachments? This cannot be undone.`)) {
      return
    }

    const eventMedia = media.filter((item) => item.event_id === event.id)
    if (eventMedia.length) {
      const { error: storageError } = await supabase.storage
        .from(BUCKET)
        .remove(eventMedia.map((item) => item.storage_path))

      if (storageError) {
        showToast('error', storageError.message)
        return
      }
    }

    const { error } = await supabase
      .from('academic_events')
      .delete()
      .eq('id', event.id)

    if (error) showToast('error', error.message)
    else {
      showToast('success', 'Academic event deleted.')
      await loadData()
    }
  }

  const visibleEvents = events.filter((event) => {
    const matchesSearch = `${event.title} ${event.category} ${event.summary}`
      .toLowerCase().includes(search.toLowerCase())

    const matchesFilter =
      filter === 'all' || event.visibility === filter

    return matchesSearch && matchesFilter
  })

  return (
    <section className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-red-500">
            Academic archive
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">Academic Events</h2>
          <p className="mt-2 text-sm text-neutral-500">
            Manage academic milestones, participation and achievements.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-red-600 px-4 py-3 text-sm font-semibold hover:bg-red-500"
        >
          <Plus size={17} />
          Add Academic Event
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="border border-neutral-800 bg-[#111313] p-5">
          <p className="text-sm text-neutral-500">Total events</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums">{events.length}</p>
        </div>
        <div className="border border-neutral-800 bg-[#111313] p-5">
          <p className="text-sm text-neutral-500">Published</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums">
            {events.filter((event) => event.visibility === 'published').length}
          </p>
        </div>
        <div className="border border-neutral-800 bg-[#111313] p-5">
          <p className="text-sm text-neutral-500">Drafts</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums">
            {events.filter((event) => event.visibility === 'draft').length}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search academic events..."
            className={`${inputClass} pl-11`}
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className={`${inputClass} sm:w-44`}
        >
          <option value="all">All events</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </select>

        <button
          onClick={loadData}
          aria-label="Refresh events"
          className="flex items-center justify-center border border-neutral-800 px-4 py-3 text-neutral-400 hover:text-white"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="mt-6 space-y-3">
        {loading ? (
          <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-neutral-400">
            <RefreshCw size={16} className="animate-spin" />
            Loading academic events...
          </div>
        ) : visibleEvents.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center border border-dashed border-neutral-800 px-5 text-center">
            <CalendarDays size={26} className="text-neutral-600" />
            <p className="mt-4 text-sm text-neutral-400">No academic events found.</p>
            <p className="mt-1 text-xs text-neutral-600">
              Create an event to start building your academic archive.
            </p>
          </div>
        ) : visibleEvents.map((event) => {
          const eventMedia = media.filter((item) => item.event_id === event.id)
          const eventProjects = links
            .filter((link) => link.event_id === event.id)
            .map((link) => projects.find((project) => project.id === link.project_id))
            .filter(Boolean)

          return (
            <article key={event.id} className="border border-neutral-800 bg-[#111313] p-5 md:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-neutral-700 px-2 py-1 text-[10px] uppercase tracking-wider text-neutral-400">
                      {event.category}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-xs ${
                      event.visibility === 'published' ? 'text-emerald-400' : 'text-neutral-500'
                    }`}>
                      {event.visibility === 'published' ? <Eye size={13} /> : <EyeOff size={13} />}
                      {event.visibility}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-semibold">{event.title}</h3>
                  <p className="mt-2 flex items-center gap-2 text-xs text-neutral-500">
                    <CalendarDays size={14} />
                    {formatDate(event.event_date)}
                  </p>

                  {event.summary && (
                    <p className="mt-3 max-w-3xl text-sm leading-6 text-neutral-400">
                      {event.summary}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => setExpanded((current) => ({
                      ...current,
                      [event.id]: !current[event.id],
                    }))}
                    className="mt-4 text-xs text-red-400 hover:text-red-300"
                  >
                    {expanded[event.id] ? 'Hide details' : 'View management details'}
                  </button>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    onClick={() => openEdit(event)}
                    className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2.5 text-xs text-neutral-300 hover:border-neutral-500 hover:text-white"
                  >
                    <Pencil size={14} /> Edit
                  </button>
                  <button
                    onClick={() => deleteEvent(event)}
                    className="inline-flex items-center gap-2 border border-red-900/60 px-3 py-2.5 text-xs text-red-400 hover:bg-red-950/30"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>

              {expanded[event.id] && (
                <div className="mt-5 space-y-5 border-t border-neutral-800 pt-5">
                  {event.description && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Full description</p>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-neutral-300">{event.description}</p>
                    </div>
                  )}

                  {event.notes && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Notes</p>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-400">{event.notes}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Related projects</p>
                    {eventProjects.length ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {eventProjects.map((project) => (
                          <span key={project.id} className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2 text-xs text-neutral-300">
                            <Link2 size={13} /> {project.title}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-neutral-600">No projects linked.</p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Attachments</p>
                    {eventMedia.length ? (
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {eventMedia.map((item) => {
                          const { data } = supabase.storage.from(BUCKET).getPublicUrl(item.storage_path)
                          return (
                            <div key={item.id} className="flex items-center gap-3 border border-neutral-800 p-3">
                              {item.media_type === 'image'
                                ? <ImageIcon size={18} className="shrink-0 text-neutral-500" />
                                : <FileText size={18} className="shrink-0 text-neutral-500" />}
                              <a
                                href={data.publicUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="min-w-0 flex-1 truncate text-xs text-neutral-300 hover:text-red-400"
                              >
                                {item.file_name}
                              </a>
                              <button
                                onClick={() => deleteMedia(item)}
                                aria-label={`Remove ${item.file_name}`}
                                className="text-neutral-600 hover:text-red-400"
                              >
                                <Unlink size={15} />
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-neutral-600">No attachments.</p>
                    )}
                  </div>
                </div>
              )}
            </article>
          )
        })}
      </div>

      {formOpen && (
        <EventForm
          key={editing?.id ?? 'new-event'}
          initialValue={editing}
          projects={projects}
          onSave={saveEvent}
          onClose={() => {
            setFormOpen(false)
            setEditing(null)
          }}
          saving={saving}
        />
      )}
    </section>
  )
}
