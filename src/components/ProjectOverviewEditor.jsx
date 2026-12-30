import { useEffect, useState } from 'react'
import { Pencil, Save, X } from 'lucide-react'

const fields = [
  ['product_name', 'Product Name'],
  ['title', 'Project title'],
  ['slug', 'URL slug'],
  ['summary', 'Short summary'],
  ['description', 'Full description'],
  ['status', 'Project status'],
  ['visibility', 'Visibility'],
  ['started_on', 'Start date'],
  ['completed_on', 'Completion date'],
  ['cover_image_url', 'Cover image URL'],
  ['repository_url', 'Repository URL'],
  ['live_url', 'Live project URL'],
  ['technologies', 'Technologies'],
  ['sort_order', 'Sort order'],
]

function toDraft(project) {
  return {
    product_name: project.product_name ?? '',
    title: project.title ?? '',
    slug: project.slug ?? '',
    summary: project.summary ?? '',
    description: project.description ?? '',
    status: project.status ?? 'planned',
    visibility: project.visibility ?? 'draft',
    started_on: project.started_on ?? '',
    completed_on: project.completed_on ?? '',
    cover_image_url: project.cover_image_url ?? '',
    cover_jsx: project.cover_jsx ?? '',
    repository_url: project.repository_url ?? '',
    live_url: project.live_url ?? '',
    technologies: (project.technologies ?? []).join(', '),
    sort_order: String(project.sort_order ?? 0),
  }
}

const inputClass =
  'w-full border border-neutral-800 bg-[#090A0A] px-4 py-3 text-sm text-neutral-200 outline-none transition focus:border-red-500'

const labelClass = 'mb-2 block text-xs font-medium text-neutral-400'

export default function ProjectOverviewEditor({ project, onSave, saving }) {
  const [editing, setEditing] = useState(false)
  const [showCoverEditor, setShowCoverEditor] = useState(false)
  const [draft, setDraft] = useState(() => toDraft(project))

  useEffect(() => {
    setDraft(toDraft(project))
    setShowCoverEditor(false)
  }, [project])

  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  async function submit(event) {
    event.preventDefault()

    if (!draft.title.trim() || !draft.slug.trim()) return

    const slug = draft.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

    const payload = {
      product_name: draft.product_name.trim(),
      title: draft.title.trim(),
      slug,
      summary: draft.summary.trim(),
      description: draft.description.trim(),
      status: draft.status,
      visibility: draft.visibility,
      started_on: draft.started_on || null,
      completed_on: draft.completed_on || null,
      cover_image_url: draft.cover_image_url.trim(),
      cover_jsx: draft.cover_jsx,
      repository_url: draft.repository_url.trim(),
      live_url: draft.live_url.trim(),
      technologies: [...new Set(
        draft.technologies.split(',').map((item) => item.trim()).filter(Boolean)
      )],
      sort_order: Number(draft.sort_order) || 0,
    }

    const saved = await onSave(payload)
    if (saved) {
      setEditing(false)
      setShowCoverEditor(false)
    }
  }

  function cancel() {
    setDraft(toDraft(project))
    setShowCoverEditor(false)
    setEditing(false)
  }

  return (
    <section
      id="overview"
      className="scroll-mt-24 border border-neutral-800 bg-[#111313] p-5 sm:p-7"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Project Overview</h2>
          <p className="mt-2 text-xs leading-6 text-neutral-500">
            Manage all primary project information from this section.
          </p>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2 text-xs text-neutral-300 transition hover:border-red-500 hover:text-white"
          >
            <Pencil size={13} /> Edit Overview
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            {fields.map(([field, label]) => {
              const fullWidth = ['summary', 'description', 'technologies'].includes(field)
              const isTextArea = ['summary', 'description'].includes(field)

              return (
                <div key={field} className={fullWidth ? 'sm:col-span-2' : ''}>
                  <label className={labelClass} htmlFor={`overview-${field}`}>
                    {label}
                  </label>

                  {isTextArea ? (
                    <textarea
                      id={`overview-${field}`}
                      rows={field === 'description' ? 8 : 3}
                      spellCheck
                      value={draft[field]}
                      onChange={(event) => update(field, event.target.value)}
                      className={inputClass}
                    />
                  ) : field === 'status' || field === 'visibility' ? (
                    <select
                      id={`overview-${field}`}
                      value={draft[field]}
                      onChange={(event) => update(field, event.target.value)}
                      className={inputClass}
                    >
                      {(field === 'status'
                        ? [['planned', 'Planned'], ['ongoing', 'Ongoing'], ['completed', 'Completed']]
                        : [['draft', 'Draft'], ['published', 'Published']]
                      ).map(([value, labelText]) => (
                        <option key={value} value={value}>{labelText}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`overview-${field}`}
                      type={
                        ['started_on', 'completed_on'].includes(field)
                          ? 'date'
                          : field === 'sort_order'
                            ? 'number'
                            : ['cover_image_url', 'repository_url', 'live_url'].includes(field)
                              ? 'url'
                              : 'text'
                      }
                      required={['title', 'slug'].includes(field)}
                      value={draft[field]}
                      onChange={(event) => update(field, event.target.value)}
                      className={inputClass}
                      placeholder={
                        field === 'technologies'
                          ? 'Python, Pandas, PyArrow, Pytest'
                          : ''
                      }
                    />
                  )}
                </div>
              )
            })}
          </div>

          <div className="border border-neutral-800">
            <button
              type="button"
              onClick={() => setShowCoverEditor((current) => !current)}
              aria-expanded={showCoverEditor}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs text-neutral-300 transition hover:bg-neutral-900 hover:text-white"
            >
              <span className="font-medium">Custom Project Cover</span>
              <span className="text-neutral-500">
                {showCoverEditor ? '− Hide JSX Editor' : '+ Edit JSX'}
              </span>
            </button>

            {showCoverEditor && (
              <div className="border-t border-neutral-800 p-4">
                <label className={labelClass} htmlFor="overview-cover-jsx">
                  Custom Cover JSX
                </label>
                <p className="mb-3 text-xs leading-5 text-neutral-500">
                  Edit the React JSX source used to render the public project cover.
                </p>
                <textarea
                  id="overview-cover-jsx"
                  rows={18}
                  spellCheck={false}
                  style={{ fontFamily: 'monospace', fontSize: '12px' }}
                  placeholder="export default function Cover() { return <div>...</div> }"
                  value={draft.cover_jsx}
                  onChange={(event) => update('cover_jsx', event.target.value)}
                  className={inputClass}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-neutral-800 pt-5">
            <button
              type="submit"
              disabled={saving || !draft.title.trim() || !draft.slug.trim()}
              className="inline-flex items-center gap-2 bg-red-600 px-5 py-3 text-xs font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save Overview'}
            </button>

            <button
              type="button"
              onClick={cancel}
              disabled={saving}
              className="inline-flex items-center gap-2 border border-neutral-700 px-4 py-3 text-xs text-neutral-300 hover:text-white disabled:opacity-50"
            >
              <X size={14} /> Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {fields.map(([field, label]) => (
            <div
              key={field}
              className={['summary', 'description', 'technologies'].includes(field)
                ? 'sm:col-span-2'
                : ''}
            >
              <p className={labelClass}>{label}</p>
              <p className="break-words whitespace-pre-wrap text-sm leading-6 text-neutral-200">
                {field === 'technologies'
                  ? (project.technologies ?? []).join(', ') || 'Not provided'
                  : field === 'started_on' || field === 'completed_on'
                    ? project[field] || 'Not recorded'
                    : project[field] ?? 'Not provided'}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
