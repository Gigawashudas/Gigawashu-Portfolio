import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Plus, Search, Pencil, Trash2, X, BookOpen,
  RefreshCw, Eye, EyeOff,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'

const emptyForm = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  status: 'draft',
}

function makeSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function formatDate(value) {
  if (!value) return 'Not published'
  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

function JournalForm({ initialValue, onSave, onClose, saving }) {
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    ...initialValue,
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

  function submit(event) {
    event.preventDefault()
    onSave({
      title: form.title.trim(),
      slug: makeSlug(form.slug),
      excerpt: form.excerpt.trim(),
      content: form.content.trim(),
      status: form.status,
    })
  }

  const inputClass =
    'w-full border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm text-white outline-none transition focus:border-red-500'
  const labelClass = 'mb-2 block text-sm text-neutral-300'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
      <form
        onSubmit={submit}
        className="my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto border border-neutral-800 bg-[#111313] p-6 shadow-2xl md:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-500">
              Journal management
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              {initialValue?.id ? 'Edit entry' : 'New journal entry'}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close form">
            <X size={20} className="text-neutral-400 hover:text-white" />
          </button>
        </div>

        <div className="mt-7 space-y-5">
          <div>
            <label className={labelClass} htmlFor="journal-title">Title</label>
            <input
              id="journal-title"
              required
              maxLength={200}
              className={inputClass}
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="Give this entry a title"
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="journal-slug">URL slug</label>
            <input
              id="journal-slug"
              required
              className={inputClass}
              value={form.slug}
              onChange={(e) => {
                setSlugManuallyEdited(true)
                update('slug', e.target.value)
              }}
              placeholder="journal-entry-slug"
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="journal-excerpt">Excerpt</label>
            <textarea
              id="journal-excerpt"
              rows={3}
              maxLength={500}
              className={inputClass}
              value={form.excerpt}
              onChange={(e) => update('excerpt', e.target.value)}
              placeholder="A short introduction to this entry..."
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="journal-content">Content</label>
            <textarea
              id="journal-content"
              required
              rows={14}
              className={`${inputClass} resize-y leading-7`}
              value={form.content}
              onChange={(e) => update('content', e.target.value)}
              placeholder="Write your journal entry here..."
            />
            <p className="mt-2 text-xs text-neutral-500">
              Plain text content. Line breaks will be preserved on the public page.
            </p>
          </div>

          <div>
            <label className={labelClass} htmlFor="journal-status">Publication status</label>
            <select
              id="journal-status"
              className={inputClass}
              value={form.status}
              onChange={(e) => update('status', e.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>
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
            disabled={saving || !form.title.trim() || !form.slug.trim() || !form.content.trim()}
            className="bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save entry'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function AdminJournal() {
  const { showToast } = useToast()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [formOpen, setFormOpen] = useState(false)

  const loadEntries = useCallback(async () => {
    setLoading(true)

    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      showToast('error', error.message)
    } else {
      setEntries(data ?? [])
    }

    setLoading(false)
  }, [showToast])

  useEffect(() => {
    loadEntries()
  }, [loadEntries])

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase()

    return entries.filter((entry) => {
      const matchesFilter = filter === 'all' || entry.status === filter
      const matchesSearch =
        !query ||
        entry.title.toLowerCase().includes(query) ||
        entry.slug.toLowerCase().includes(query) ||
        entry.excerpt.toLowerCase().includes(query)

      return matchesFilter && matchesSearch
    })
  }, [entries, search, filter])

  const counts = useMemo(() => ({
    all: entries.length,
    published: entries.filter((entry) => entry.status === 'published').length,
    draft: entries.filter((entry) => entry.status === 'draft').length,
  }), [entries])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(entry) {
    setEditing(entry)
    setFormOpen(true)
  }

  async function saveEntry(form) {
    setSaving(true)

    const existingPublishedAt = editing?.published_at
    const payload = {
      ...form,
      published_at: form.status === 'published'
        ? existingPublishedAt || new Date().toISOString()
        : null,
    }

    const result = editing
      ? await supabase
          .from('journal_entries')
          .update(payload)
          .eq('id', editing.id)
          .select('*')
          .single()
      : await supabase
          .from('journal_entries')
          .insert(payload)
          .select('*')
          .single()

    if (result.error) {
      showToast('error', result.error.message)
      setSaving(false)
      return
    }

    showToast('success', editing ? 'Journal entry updated.' : 'Journal entry created.')
    setFormOpen(false)
    setEditing(null)
    setSaving(false)
    await loadEntries()
  }

  async function deleteEntry(entry) {
    const confirmed = window.confirm(
      `Delete "${entry.title}" permanently? This action cannot be undone.`
    )
    if (!confirmed) return

    const { error } = await supabase
      .from('journal_entries')
      .delete()
      .eq('id', entry.id)

    if (error) {
      showToast('error', error.message)
      return
    }

    showToast('success', 'Journal entry deleted.')
    await loadEntries()
  }

  async function toggleStatus(entry) {
    const nextStatus = entry.status === 'published' ? 'draft' : 'published'
    const payload = {
      status: nextStatus,
      published_at: nextStatus === 'published'
        ? entry.published_at || new Date().toISOString()
        : null,
    }

    const { error } = await supabase
      .from('journal_entries')
      .update(payload)
      .eq('id', entry.id)

    if (error) {
      showToast('error', error.message)
      return
    }

    showToast('success', nextStatus === 'published' ? 'Entry published.' : 'Entry moved to drafts.')
    await loadEntries()
  }

  return (
    <div className="min-h-screen bg-[#090A0A] px-5 py-8 text-white md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-5 border-b border-neutral-800 pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-red-500">
              Content workspace
            </p>
            <h1 className="mt-2 text-3xl font-semibold">Journal.</h1>
            <p className="mt-2 text-sm text-neutral-400">
              Write, manage and publish your journal entries.
            </p>
          </div>

          <button
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 bg-red-600 px-5 py-3 text-sm font-semibold transition hover:bg-red-500"
          >
            <Plus size={17} /> New entry
          </button>
        </div>

        <div className="grid grid-cols-3 border-b border-neutral-800 py-6">
          {[
            ['Total entries', counts.all],
            ['Published', counts.published],
            ['Drafts', counts.draft],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-2xl font-semibold tabular-nums">{value}</p>
              <p className="mt-1 text-xs text-neutral-500">{label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-4 border-b border-neutral-800 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {['all', 'published', 'draft'].map((value) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                className={`px-4 py-2 text-xs capitalize transition ${
                  filter === value
                    ? 'bg-white text-black'
                    : 'border border-neutral-800 text-neutral-400 hover:border-neutral-600 hover:text-white'
                }`}
              >
                {value} ({counts[value]})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 border border-neutral-800 px-3">
            <Search size={16} className="text-neutral-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search entries..."
              className="w-full bg-transparent py-2.5 text-sm outline-none sm:w-56"
            />
          </div>
        </div>

        <div>
          {loading ? (
            <div className="flex items-center gap-3 py-16 text-sm text-neutral-500">
              <RefreshCw size={16} className="animate-spin" /> Loading journal entries...
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="py-20 text-center">
              <BookOpen size={28} className="mx-auto text-neutral-600" />
              <p className="mt-4 text-sm text-neutral-400">No journal entries found.</p>
              <p className="mt-1 text-xs text-neutral-600">
                Create a new entry or change your search and filters.
              </p>
            </div>
          ) : (
            <div>
              {filteredEntries.map((entry) => (
                <article
                  key={entry.id}
                  className="flex flex-col gap-4 border-b border-neutral-800 py-6 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`text-[10px] font-semibold uppercase tracking-wider ${
                        entry.status === 'published' ? 'text-emerald-400' : 'text-amber-400'
                      }`}>
                        {entry.status}
                      </span>
                      <span className="text-xs text-neutral-600">
                        {formatDate(entry.published_at || entry.created_at)}
                      </span>
                    </div>
                    <h2 className="mt-2 truncate text-lg font-medium">{entry.title}</h2>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-neutral-500">
                      {entry.excerpt || entry.content}
                    </p>
                    <p className="mt-2 truncate text-xs text-neutral-600">/{entry.slug}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => toggleStatus(entry)}
                      title={entry.status === 'published' ? 'Move to draft' : 'Publish'}
                      className="border border-neutral-800 p-2.5 text-neutral-400 transition hover:border-neutral-600 hover:text-white"
                    >
                      {entry.status === 'published' ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button
                      onClick={() => openEdit(entry)}
                      title="Edit entry"
                      className="border border-neutral-800 p-2.5 text-neutral-400 transition hover:border-neutral-600 hover:text-white"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => deleteEntry(entry)}
                      title="Delete entry"
                      className="border border-neutral-800 p-2.5 text-neutral-400 transition hover:border-red-500 hover:text-red-400"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {formOpen && (
        <JournalForm
          initialValue={editing}
          onSave={saveEntry}
          onClose={() => {
            setFormOpen(false)
            setEditing(null)
          }}
          saving={saving}
        />
      )}
    </div>
  )
}
