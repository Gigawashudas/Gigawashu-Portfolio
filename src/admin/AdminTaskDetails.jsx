import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  RefreshCw,
  Plus,
  Save,
  Trash2,
  ChevronUp,
  ChevronDown,
  Pencil,
  X,
  History,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useToast } from './ToastContext.jsx'

function formatDate(value) {
  if (!value) return 'Not recorded'
  return new Intl.DateTimeFormat('en-BD', {
    timeZone: 'Asia/Dhaka',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

const eventLabels = {
  created: 'Task created',
  updated: 'Task details updated',
  completed: 'Task completed',
  reopened: 'Task reopened',
  status_changed: 'Task status changed',
  summary_updated: 'Completion Summary updated',
  deliverable_created: 'Deliverable created',
  deliverable_updated: 'Deliverable updated',
  deliverable_deleted: 'Deliverable deleted',
  deliverable_reordered: 'Deliverables reordered',
}


function normalizeContentBlocks(blocks) {
  return (Array.isArray(blocks) ? blocks : []).map((block) => ({
    ...block,
    id: block.id || crypto.randomUUID(),
    type: block.type || 'paragraph',
    content: block.content ?? '',
  }))
}

function isSafeExternalUrl(value) {
  if (!value?.trim()) return false
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function parseTableContent(value) {
  const lines = (value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  const rows = lines.map((line) => {
    const separator = line.includes('|') ? '|' : '\t'
    return line
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split(separator)
      .map((cell) => cell.trim())
  })

  return rows.filter((row) =>
    !row.every((cell) => /^:?-{3,}:?$/.test(cell))
  )
}

function DeliverableContentPreview({ blocks = [] }) {
  if (!blocks.length) {
    return <p className="text-xs text-neutral-600">No content blocks.</p>
  }

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        const content = block.content ?? ''

        if (block.type === 'heading') {
          return (
            <h4 key={block.id ?? index} className="text-base font-semibold text-neutral-200">
              {content}
            </h4>
          )
        }

        if (block.type === 'code') {
          return (
            <pre key={block.id ?? index} className="overflow-x-auto border border-neutral-800 bg-[#090A0A] p-3 text-xs text-neutral-300">
              <code>{content}</code>
            </pre>
          )
        }

        if (block.type === 'table') {
          const rows = parseTableContent(content)
          if (!rows.length) {
            return <p key={block.id ?? index} className="whitespace-pre-wrap text-sm text-neutral-400">{content || 'Empty table'}</p>
          }

          return (
            <div key={block.id ?? index} className="overflow-x-auto border border-neutral-800">
              <table className="w-full border-collapse text-left text-xs">
                {rows.length > 0 && (
                  <thead className="bg-neutral-900 text-neutral-200">
                    <tr>
                      {rows[0].map((cell, cellIndex) => (
                        <th key={cellIndex} className="border-b border-neutral-800 px-3 py-2 font-semibold">
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {rows.slice(1).map((row, rowIndex) => (
                    <tr key={rowIndex} className="text-neutral-400">
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex} className="border-b border-neutral-800 px-3 py-2">
                          {cell}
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
          return (
            <figure key={block.id ?? index} className="space-y-2">
              {isSafeExternalUrl(content) ? (
                <a href={content} target="_blank" rel="noreferrer">
                  <img
                    src={content}
                    alt={block.alt || block.caption || 'Deliverable image'}
                    loading="lazy"
                    className="max-h-[520px] max-w-full border border-neutral-800 object-contain"
                  />
                </a>
              ) : (
                <p className="text-xs text-neutral-500">A valid HTTP(S) image URL is required.</p>
              )}
              {block.caption && (
                <figcaption className="text-xs text-neutral-500">{block.caption}</figcaption>
              )}
            </figure>
          )
        }

        if (block.type === 'file' || block.type === 'link') {
          return (
            <div key={block.id ?? index}>
              {isSafeExternalUrl(content) ? (
                <a
                  href={content}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all text-sm text-red-400 underline hover:text-red-300"
                >
                  {block.label || content}
                </a>
              ) : (
                <p className="break-all text-sm text-neutral-500">{block.label || content || 'No URL provided'}</p>
              )}
            </div>
          )
        }

        return (
          <p key={block.id ?? index} className="whitespace-pre-wrap text-sm leading-7 text-neutral-300">
            {content}
          </p>
        )
      })}
    </div>
  )
}

function ContentBlockEditor({ blocks, onChange }) {
  const updateBlock = (index, changes) => {
    onChange(blocks.map((block, blockIndex) =>
      blockIndex === index ? { ...block, ...changes } : block
    ))
  }

  const moveBlock = (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= blocks.length) return

    const next = [...blocks]
    ;[next[index], next[targetIndex]] = [next[targetIndex], next[index]]
    onChange(next)
  }

  const addBlock = (type = 'paragraph') => {
    onChange([
      ...blocks,
      {
        id: crypto.randomUUID(),
        type,
        content: '',
        ...(type === 'image' ? { alt: '', caption: '' } : {}),
        ...(type === 'file' || type === 'link' ? { label: '' } : {}),
      },
    ])
  }

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => (
        <div key={block.id ?? index} className="space-y-3 border-l-2 border-neutral-800 pl-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={block.type || 'paragraph'}
              onChange={(event) => updateBlock(index, { type: event.target.value })}
              className="border border-neutral-800 bg-[#090A0A] px-2 py-2 text-xs text-neutral-300"
            >
              <option value="heading">Heading</option>
              <option value="paragraph">Paragraph</option>
              <option value="code">Code</option>
              <option value="table">Table</option>
              <option value="image">Image</option>
              <option value="file">File</option>
              <option value="link">Link</option>
            </select>

            <div className="flex items-center gap-3">
              <button type="button" disabled={index === 0} onClick={() => moveBlock(index, -1)} className="text-xs text-neutral-500 hover:text-white disabled:opacity-20">
                Move up
              </button>
              <button type="button" disabled={index === blocks.length - 1} onClick={() => moveBlock(index, 1)} className="text-xs text-neutral-500 hover:text-white disabled:opacity-20">
                Move down
              </button>
              <button type="button" onClick={() => onChange(blocks.filter((_, blockIndex) => blockIndex !== index))} className="text-xs text-red-400 hover:text-red-300">
                Remove
              </button>
            </div>
          </div>

          {block.type === 'image' ? (
            <div className="space-y-2">
              <input
                value={block.content ?? ''}
                onChange={(event) => updateBlock(index, { content: event.target.value })}
                placeholder="Image URL (https://...)"
                className="w-full border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
              />
              <input
                value={block.alt ?? ''}
                onChange={(event) => updateBlock(index, { alt: event.target.value })}
                placeholder="Alternative text (accessibility)"
                className="w-full border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
              />
              <input
                value={block.caption ?? ''}
                onChange={(event) => updateBlock(index, { caption: event.target.value })}
                placeholder="Optional image caption"
                className="w-full border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
              />
            </div>
          ) : block.type === 'file' || block.type === 'link' ? (
            <div className="space-y-2">
              <input
                value={block.content ?? ''}
                onChange={(event) => updateBlock(index, { content: event.target.value })}
                placeholder="URL (https://...)"
                className="w-full border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
              />
              <input
                value={block.label ?? ''}
                onChange={(event) => updateBlock(index, { label: event.target.value })}
                placeholder={block.type === 'file' ? 'File name / display label' : 'Link text'}
                className="w-full border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
              />
            </div>
          ) : (
            <textarea
              rows={block.type === 'code' || block.type === 'table' ? 6 : 3}
              value={block.content ?? ''}
              onChange={(event) => updateBlock(index, { content: event.target.value })}
              placeholder={
                block.type === 'table'
                  ? 'Header 1 | Header 2\nValue 1 | Value 2\nValue 3 | Value 4'
                  : `${block.type || 'paragraph'} content...`
              }
              className="w-full resize-y border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
            />
          )}

          {block.type === 'table' && (
            <p className="text-[10px] text-neutral-600">
              First line is the header. Separate columns with | or tabs. Each following line is a row.
            </p>
          )}
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <select
          id="new-deliverable-block-type"
          defaultValue="paragraph"
          className="border border-neutral-800 bg-[#090A0A] px-2 py-2 text-xs text-neutral-300"
        >
          <option value="heading">Heading</option>
          <option value="paragraph">Paragraph</option>
          <option value="code">Code</option>
          <option value="table">Table</option>
          <option value="image">Image</option>
          <option value="file">File</option>
          <option value="link">Link</option>
        </select>
        <button
          type="button"
          onClick={() => {
            const selector = document.getElementById('new-deliverable-block-type')
            addBlock(selector?.value || 'paragraph')
          }}
          className="text-xs text-red-400 hover:text-red-300"
        >
          + Add content block
        </button>
      </div>
    </div>
  )
}

function SummaryCard({ summary, versions, onSaved, showToast }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(summary.summary ?? '')
  const [saving, setSaving] = useState(false)
  const [showVersions, setShowVersions] = useState(false)

  useEffect(() => {
    setDraft(summary.summary ?? '')
  }, [summary.summary])

  async function save() {
    if (!draft.trim() || saving) return
    setSaving(true)

    const nextVersion = (versions[0]?.version_number ?? 0) + 1

    const { error: versionError } = await supabase
      .from('task_completion_summary_versions')
      .insert({
        summary_id: summary.id,
        version_number: nextVersion,
        summary: summary.summary,
      })

    if (versionError) {
      showToast('error', versionError.message)
      setSaving(false)
      return
    }

    const { error } = await supabase
      .from('task_completion_summaries')
      .update({
        summary: draft.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', summary.id)

    if (error) {
      showToast('error', error.message)
      setSaving(false)
      return
    }

    await supabase.from('task_activity_entries').insert({
      task_id: summary.task_id,
      event_type: 'summary_updated',
      details: { summary_id: summary.id, version_number: nextVersion },
    })

    showToast('success', 'Completion Summary updated.')
    setEditing(false)
    setSaving(false)
    onSaved()
  }

  return (
    <article className="border border-neutral-800 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-neutral-500">
            Completion · {summary.completion_date || 'Date not recorded'}
          </p>
          <p className="mt-1 text-[10px] text-neutral-600">
            Last updated: {formatDate(summary.updated_at)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing((value) => !value)}
          className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-white"
        >
          {editing ? <X size={14} /> : <Pencil size={14} />}
          {editing ? 'Cancel' : 'Edit'}
        </button>
      </div>

      {editing ? (
        <div className="mt-4 space-y-3">
          <textarea
            rows={5}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            className="w-full resize-y border border-neutral-800 bg-[#090A0A] px-3 py-3 text-sm text-white outline-none focus:border-red-500"
          />
          <button
            type="button"
            disabled={saving || !draft.trim()}
            onClick={save}
            className="inline-flex items-center gap-2 bg-red-600 px-4 py-2 text-xs text-white disabled:opacity-40"
          >
            <Save size={14} /> {saving ? 'Saving...' : 'Save Summary'}
          </button>
        </div>
      ) : (
        <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-neutral-300">
          {summary.summary}
        </p>
      )}

      <button
        type="button"
        onClick={() => setShowVersions((value) => !value)}
        className="mt-4 inline-flex items-center gap-2 text-xs text-neutral-500 hover:text-white"
      >
        <History size={14} /> {showVersions ? 'Hide' : 'View'} version history ({versions.length})
      </button>

      {showVersions && (
        <div className="mt-3 space-y-3 border-t border-neutral-800 pt-3">
          {versions.length === 0 ? (
            <p className="text-xs text-neutral-600">No previous versions.</p>
          ) : versions.map((version) => (
            <div key={version.id} className="border-l border-neutral-700 pl-3">
              <p className="text-xs text-neutral-500">
                Version {version.version_number} · {formatDate(version.changed_at)}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-400">
                {version.summary}
              </p>
            </div>
          ))}
        </div>
      )}
    </article>
  )
}

function DeliverableCard({
  deliverable,
  versions,
  index,
  total,
  onSaved,
  onDelete,
  onMove,
  showToast,
}) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(deliverable.title ?? '')
  const [description, setDescription] = useState(deliverable.description ?? '')
  const [blocks, setBlocks] = useState(() => normalizeContentBlocks(deliverable.content))
  const [saving, setSaving] = useState(false)
  const [showVersions, setShowVersions] = useState(false)

  useEffect(() => {
    setTitle(deliverable.title ?? '')
    setDescription(deliverable.description ?? '')
    setBlocks(normalizeContentBlocks(deliverable.content))
  }, [deliverable])

  async function save() {
    if (!title.trim() || saving) return
    setSaving(true)

    const nextVersion = (versions[0]?.version_number ?? 0) + 1
    const cleanBlocks = blocks.map((block) => ({
      ...block,
      id: block.id || crypto.randomUUID(),
      type: block.type || 'paragraph',
      content: block.content ?? '',
    }))

    const { error: versionError } = await supabase
      .from('task_deliverable_versions')
      .insert({
        deliverable_id: deliverable.id,
        version_number: nextVersion,
        title: deliverable.title,
        description: deliverable.description,
        content: deliverable.content,
      })

    if (versionError) {
      showToast('error', versionError.message)
      setSaving(false)
      return
    }

    const { error } = await supabase
      .from('task_deliverables')
      .update({
        title: title.trim(),
        description: description.trim(),
        content: cleanBlocks,
        updated_at: new Date().toISOString(),
      })
      .eq('id', deliverable.id)

    if (error) {
      showToast('error', error.message)
      setSaving(false)
      return
    }

    await supabase.from('task_activity_entries').insert({
      task_id: deliverable.task_id,
      event_type: 'deliverable_updated',
      details: {
        deliverable_id: deliverable.id,
        title: title.trim(),
        version_number: nextVersion,
      },
    })

    showToast('success', 'Deliverable updated.')
    setEditing(false)
    setSaving(false)
    onSaved()
  }

  return (
    <article className="border border-neutral-800 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <div className="flex flex-col gap-1 pt-1">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMove(index, -1)}
              aria-label="Move up"
              className="text-neutral-500 hover:text-white disabled:opacity-20"
            >
              <ChevronUp size={15} />
            </button>
            <button
              type="button"
              disabled={index === total - 1}
              onClick={() => onMove(index, 1)}
              aria-label="Move down"
              className="text-neutral-500 hover:text-white disabled:opacity-20"
            >
              <ChevronDown size={15} />
            </button>
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-neutral-200">{deliverable.title}</h3>
            <p className="mt-1 text-[10px] text-neutral-600">
              Updated {formatDate(deliverable.updated_at)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEditing((value) => !value)}
            className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-white"
          >
            {editing ? <X size={14} /> : <Pencil size={14} />}
            {editing ? 'Cancel' : 'Edit'}
          </button>
          <button
            type="button"
            onClick={() => onDelete(deliverable)}
            className="inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      {editing ? (
        <div className="mt-4 space-y-3">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Deliverable title"
            className="w-full border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
          />
          <textarea
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional description"
            className="w-full border border-neutral-800 bg-[#090A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
          />
          <ContentBlockEditor blocks={blocks} onChange={setBlocks} />
          <button
            type="button"
            disabled={saving || !title.trim()}
            onClick={save}
            className="inline-flex items-center gap-2 bg-red-600 px-4 py-2 text-xs text-white disabled:opacity-40"
          >
            <Save size={14} /> {saving ? 'Saving...' : 'Save Deliverable'}
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {deliverable.description && (
            <p className="whitespace-pre-wrap text-sm text-neutral-400">
              {deliverable.description}
            </p>
          )}
          <DeliverableContentPreview blocks={deliverable.content ?? []} />
        </div>
      )}

      <button
        type="button"
        onClick={() => setShowVersions((value) => !value)}
        className="mt-4 inline-flex items-center gap-2 text-xs text-neutral-500 hover:text-white"
      >
        <History size={14} /> {showVersions ? 'Hide' : 'View'} version history ({versions.length})
      </button>

      {showVersions && (
        <div className="mt-3 space-y-3 border-t border-neutral-800 pt-3">
          {versions.length === 0 ? (
            <p className="text-xs text-neutral-600">No previous versions.</p>
          ) : versions.map((version) => (
            <div key={version.id} className="border-l border-neutral-700 pl-3">
              <p className="text-xs text-neutral-500">
                Version {version.version_number} · {formatDate(version.changed_at)}
              </p>
              <p className="mt-1 text-sm text-neutral-300">{version.title}</p>
              {version.description && (
                <p className="mt-1 text-xs text-neutral-500">{version.description}</p>
              )}
              <div className="mt-3">
                <DeliverableContentPreview blocks={normalizeContentBlocks(version.content)} />
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  )
}

export default function AdminTaskDetails() {
  const { goalId, taskId } = useParams()
  const { showToast } = useToast()
  const [task, setTask] = useState(null)
  const [goal, setGoal] = useState(null)
  const [activity, setActivity] = useState([])
  const [children, setChildren] = useState([])
  const [summaries, setSummaries] = useState([])
  const [summaryVersions, setSummaryVersions] = useState({})
  const [deliverables, setDeliverables] = useState([])
  const [deliverableVersions, setDeliverableVersions] = useState({})
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)

    const [
      { data: taskData, error: taskError },
      { data: activityData, error: activityError },
      { data: goalData, error: goalError },
      { data: summaryData, error: summaryError },
      { data: deliverableData, error: deliverableError },
      { data: childData, error: childError },
    ] = await Promise.all([
      supabase.from('tasks').select('*').eq('id', taskId).maybeSingle(),
      supabase
        .from('task_activity_entries')
        .select('id, event_type, details, occurred_at')
        .eq('task_id', taskId)
        .order('occurred_at', { ascending: false }),
      goalId
        ? supabase.from('goals').select('id, title').eq('id', goalId).maybeSingle()
        : supabase.from('task_goals').select('goal_id').eq('task_id', taskId).limit(1).maybeSingle(),
      supabase
        .from('task_completion_summaries')
        .select('*')
        .eq('task_id', taskId)
        .order('created_at', { ascending: false }),
      supabase
        .from('task_deliverables')
        .select('*')
        .eq('task_id', taskId)
        .order('sort_order', { ascending: true }),
      supabase
        .from('tasks')
        .select('id, title, status')
        .eq('parent_task_id', taskId)
        .order('sort_order', { ascending: true }),
    ])

    if (taskError) showToast('error', taskError.message)
    else setTask(taskData)

    if (activityError) showToast('error', activityError.message)
    else setActivity(activityData ?? [])

    if (summaryError) showToast('error', summaryError.message)
    else setSummaries(summaryData ?? [])

    if (deliverableError) showToast('error', deliverableError.message)
    else setDeliverables(deliverableData ?? [])

    if (goalError) showToast('error', goalError.message)
    else if (goalId) setGoal(goalData)
    else if (goalData?.goal_id) {
      const { data: linkedGoal, error: linkedGoalError } = await supabase
        .from('goals')
        .select('id, title')
        .eq('id', goalData.goal_id)
        .maybeSingle()
      if (linkedGoalError) showToast('error', linkedGoalError.message)
      setGoal(linkedGoal)
    } else {
      setGoal(null)
    }

    if (childError) showToast('error', childError.message)
    else setChildren(childData ?? [])

    // Fetch all summary and deliverable versions in two batch queries.
    const summaryIds = (summaryData ?? []).map((item) => item.id)
    const deliverableIds = (deliverableData ?? []).map((item) => item.id)

    const summaryVersionMap = {}
    const deliverableVersionMap = {}

    for (const id of summaryIds) summaryVersionMap[id] = []
    for (const id of deliverableIds) deliverableVersionMap[id] = []

    const versionQueries = await Promise.all([
      summaryIds.length
        ? supabase
            .from('task_completion_summary_versions')
            .select('*')
            .in('summary_id', summaryIds)
            .order('version_number', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      deliverableIds.length
        ? supabase
            .from('task_deliverable_versions')
            .select('*')
            .in('deliverable_id', deliverableIds)
            .order('version_number', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
    ])

    const [summaryVersionsResult, deliverableVersionsResult] = versionQueries

    if (summaryVersionsResult.error) {
      showToast('error', summaryVersionsResult.error.message)
    } else {
      for (const version of summaryVersionsResult.data ?? []) {
        if (!summaryVersionMap[version.summary_id]) {
          summaryVersionMap[version.summary_id] = []
        }
        summaryVersionMap[version.summary_id].push(version)
      }
    }

    if (deliverableVersionsResult.error) {
      showToast('error', deliverableVersionsResult.error.message)
    } else {
      for (const version of deliverableVersionsResult.data ?? []) {
        if (!deliverableVersionMap[version.deliverable_id]) {
          deliverableVersionMap[version.deliverable_id] = []
        }
        deliverableVersionMap[version.deliverable_id].push(version)
      }
    }

    setSummaryVersions(summaryVersionMap)
    setDeliverableVersions(deliverableVersionMap)

    setLoading(false)
  }, [goalId, taskId, showToast])

  useEffect(() => {
    load()
  }, [load])

  async function addDeliverable() {
    const { data, error } = await supabase
      .from('task_deliverables')
      .insert({
        task_id: taskId,
        title: 'New Deliverable',
        description: '',
        content: [{
          id: crypto.randomUUID(),
          type: 'paragraph',
          content: '',
        }],
        sort_order: deliverables.length,
      })
      .select('id')
      .single()

    if (error) {
      showToast('error', error.message)
      return
    }

    await supabase.from('task_deliverable_versions').insert({
      deliverable_id: data.id,
      version_number: 1,
      title: 'New Deliverable',
      description: '',
      content: [{
        id: crypto.randomUUID(),
        type: 'paragraph',
        content: '',
      }],
    })

    await supabase.from('task_activity_entries').insert({
      task_id: taskId,
      event_type: 'deliverable_created',
      details: { deliverable_id: data.id },
    })

    showToast('success', 'Deliverable added.')
    load()
  }

  async function deleteDeliverable(item) {
    if (!window.confirm(`Delete "${item.title}"? Its version history will also be deleted.`)) return

    const { error } = await supabase
      .from('task_deliverables')
      .delete()
      .eq('id', item.id)

    if (error) {
      showToast('error', error.message)
      return
    }

    await supabase.from('task_activity_entries').insert({
      task_id: taskId,
      event_type: 'deliverable_deleted',
      details: { deliverable_id: item.id, title: item.title },
    })

    showToast('success', 'Deliverable deleted.')
    load()
  }

  async function moveDeliverable(index, direction) {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= deliverables.length) return

    const first = deliverables[index]
    const second = deliverables[targetIndex]

    const { error: firstError } = await supabase
      .from('task_deliverables')
      .update({ sort_order: second.sort_order })
      .eq('id', first.id)

    const { error: secondError } = await supabase
      .from('task_deliverables')
      .update({ sort_order: first.sort_order })
      .eq('id', second.id)

    if (firstError || secondError) {
      showToast('error', firstError?.message || secondError?.message)
      load()
      return
    }

    await supabase.from('task_activity_entries').insert({
      task_id: taskId,
      event_type: 'deliverable_reordered',
      details: { deliverable_id: first.id },
    })

    load()
  }

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-neutral-500">
        <RefreshCw size={16} className="animate-spin" /> Loading Task details...
      </div>
    )
  }

  if (!task) {
    return <div className="p-6 text-sm text-neutral-400">Task not found.</div>
  }

  const completionCount = activity.filter((item) => item.event_type === 'completed').length
  const reopenCount = activity.filter((item) => item.event_type === 'reopened').length

  return (
    <section className="space-y-6">
      <Link
        to={goal ? `/admin/goals/${goal.id}` : '/admin/projects'}
        className="inline-flex items-center gap-2 text-sm text-neutral-400 transition hover:text-white"
      >
        <ArrowLeft size={16} /> {goal ? `Back to ${goal.title}` : 'Back to Projects'}
      </Link>

      <header className="border border-neutral-800 bg-[#111313] p-6 md:p-8">
        <p className="text-xs uppercase tracking-[0.2em] text-red-400">Task Details</p>
        <h1 className="mt-4 text-2xl font-semibold text-white md:text-3xl">{task.title}</h1>
        {task.description && (
          <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-neutral-400">
            {task.description}
          </p>
        )}
        <div className="mt-5 flex items-center gap-2 text-xs">
          {task.status === 'completed' ? (
            <CheckCircle2 size={16} className="text-red-400" />
          ) : (
            <Circle size={16} className="text-neutral-500" />
          )}
          <span className="capitalize text-neutral-300">{task.status}</span>
          {children.length > 0 && (
            <span className="ml-2 text-neutral-500">
              Parent task · {children.length} direct subtasks
            </span>
          )}
        </div>
      </header>

      <section className="border border-neutral-800 bg-[#111313] p-6">
        <h2 className="text-sm font-semibold text-neutral-200">Task Timeline</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {[
            ['Created', task.created_at],
            ['Last updated', task.updated_at],
            ['Current completion', task.completed_at],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-neutral-600">{label}</p>
              <p className="mt-1 text-sm text-neutral-300">{formatDate(value)}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="border border-neutral-800 p-4">
            <p className="text-xs text-neutral-500">Total completions</p>
            <p className="mt-2 text-2xl font-semibold text-neutral-200">{completionCount}</p>
          </div>
          <div className="border border-neutral-800 p-4">
            <p className="text-xs text-neutral-500">Total reopens</p>
            <p className="mt-2 text-2xl font-semibold text-neutral-200">{reopenCount}</p>
          </div>
        </div>
      </section>

      <section className="space-y-4 border border-neutral-800 bg-[#111313] p-6">
        <div>
          <h2 className="text-sm font-semibold text-neutral-200">Completion Summaries</h2>
          <p className="mt-1 text-xs text-neutral-600">
            Each completion has its own editable summary and version history.
          </p>
        </div>
        {summaries.length === 0 ? (
          <p className="text-sm text-neutral-600">No Completion Summary records.</p>
        ) : summaries.map((summary) => (
          <SummaryCard
            key={summary.id}
            summary={summary}
            versions={summaryVersions[summary.id] ?? []}
            onSaved={load}
            showToast={showToast}
          />
        ))}
      </section>

      <section className="space-y-4 border border-neutral-800 bg-[#111313] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-neutral-200">Task Deliverables</h2>
            <p className="mt-1 text-xs text-neutral-600">
              Manage outputs independently. Content changes are versioned.
            </p>
          </div>
          <button
            type="button"
            onClick={addDeliverable}
            className="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2 text-xs text-neutral-300 hover:border-neutral-500 hover:text-white"
          >
            <Plus size={14} /> Add Deliverable
          </button>
        </div>

        {deliverables.length === 0 ? (
          <p className="text-sm text-neutral-600">No Deliverables added yet.</p>
        ) : deliverables.map((item, index) => (
          <DeliverableCard
            key={item.id}
            deliverable={item}
            versions={deliverableVersions[item.id] ?? []}
            index={index}
            total={deliverables.length}
            onSaved={load}
            onDelete={deleteDeliverable}
            onMove={moveDeliverable}
            showToast={showToast}
          />
        ))}
      </section>

      {children.length > 0 && (
        <section className="border border-neutral-800 bg-[#111313] p-6">
          <h2 className="text-sm font-semibold text-neutral-200">Direct Subtasks</h2>
          <ul className="mt-4 space-y-3">
            {children.map((child) => (
              <li key={child.id} className="flex items-center justify-between gap-3 border-b border-neutral-800 pb-3">
                <Link
                  to={goal ? `/admin/goals/${goal.id}/tasks/${child.id}` : `/admin/tasks/${child.id}`}
                  className="text-sm text-neutral-300 transition hover:text-red-400"
                >
                  {child.title}
                </Link>
                <span className="text-xs capitalize text-neutral-500">{child.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="border border-neutral-800 bg-[#111313] p-6">
        <h2 className="text-sm font-semibold text-neutral-200">Permanent Activity History</h2>
        {activity.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-600">No activity recorded yet.</p>
        ) : (
          <ol className="mt-5 space-y-4">
            {activity.map((entry) => (
              <li key={entry.id} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-neutral-300">
                    {eventLabels[entry.event_type] ?? entry.event_type}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600">{formatDate(entry.occurred_at)}</p>

                  {entry.event_type === 'completed' && entry.details && (
                    <div className="mt-3 space-y-3 border-l border-red-900/60 pl-4">
                      {entry.details.outcome_summary && (
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                            Completion Summary
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-neutral-300">
                            {entry.details.outcome_summary}
                          </p>
                        </div>
                      )}
                      {entry.details.deliverables && (
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                            Legacy Deliverables
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-neutral-400">
                            {entry.details.deliverables}
                          </p>
                        </div>
                      )}
                      {entry.details.evidence && (
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                            Evidence / Links
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-400">
                            {entry.details.evidence.split(/(https?:\/\/[^\s]+)/g).map((part, index) =>
                              /^https?:\/\//.test(part) ? (
                                <a
                                  key={index}
                                  href={part}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-red-400 underline hover:text-red-300"
                                >
                                  {part}
                                </a>
                              ) : part
                            )}
                          </p>
                        </div>
                      )}
                      {entry.details.completion_date && (
                        <p className="text-xs text-neutral-500">
                          Completion date: {entry.details.completion_date}
                        </p>
                      )}
                    </div>
                  )}

                  {entry.event_type === 'reopened' && (
                    <p className="mt-2 text-xs text-neutral-500">
                      Previous completion records have been preserved.
                    </p>
                  )}

                  {entry.details?.title && (
                    <p className="mt-1 text-xs text-neutral-500">{entry.details.title}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  )
}
