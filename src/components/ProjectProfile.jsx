import { useEffect, useState } from 'react'
import { ExternalLink, Save, Plus, Trash2 } from 'lucide-react'

export const DEFAULT_PROJECT_PROFILE = {
  version: '0.1.0',
  release_url: 'https://github.com/Gigawashudas/High-Performance-Data-Processing-Framework/releases/tag/v0.1.0',
  highlights: [
    'Modular and reusable data processing architecture',
    'Unified Dataset API for structured data workflows',
    'Memory-efficient streaming and batch processing',
    'Reproducible performance benchmarking',
  ],
  features: [
    'CSV, JSON and Parquet data loading',
    'Schema definition and data validation',
    'Data filtering, column selection, sorting and transformation',
    'Unified Dataset API',
    'Batch processing',
    'Memory-efficient streaming',
    'Composable streaming pipelines',
    'Structured logging',
    'Configurable framework settings',
    'Performance benchmarking',
  ],
  benchmarks: {
    rows: '1,000,000',
    full_load_seconds: '5.6488',
    streaming_seconds: '4.1183',
    full_load_memory_mb: '382.65',
    streaming_memory_mb: '4.62',
    note: 'Environment-specific benchmark. Python tracemalloc may not capture all internal NumPy, Pandas and PyArrow memory allocations.',
  },
  quality_checks: [
    '214 automated tests passed',
    'Ruff lint passed',
    'Ruff formatting passed',
    'Package build successful',
    'Wheel installation and import verified',
    'MIT license included',
    'GitHub release v0.1.0 published',
    'Wheel and source distribution included in release assets',
  ],
  resources: [
    {
      label: 'README',
      url: 'https://github.com/Gigawashudas/High-Performance-Data-Processing-Framework/blob/main/README.md',
    },
    {
      label: 'API Reference',
      url: 'https://github.com/Gigawashudas/High-Performance-Data-Processing-Framework/blob/main/docs/API_REFERENCE.md',
    },
    {
      label: 'Architecture Documentation',
      url: 'https://github.com/Gigawashudas/High-Performance-Data-Processing-Framework/blob/main/docs/ARCHITECTURE.md',
    },
    {
      label: 'User Guide',
      url: 'https://github.com/Gigawashudas/High-Performance-Data-Processing-Framework/blob/main/docs/USER_GUIDE.md',
    },
    {
      label: 'Changelog',
      url: 'https://github.com/Gigawashudas/High-Performance-Data-Processing-Framework/blob/main/CHANGELOG.md',
    },
  ],
}

function toLines(value) {
  return Array.isArray(value) ? value.join('\n') : ''
}

function toDraft(profile = {}) {
  const hasProfile = Object.keys(profile ?? {}).length > 0

  const data = hasProfile
    ? profile
    : {
        version: '',
        release_url: '',
        highlights: [],
        features: [],
        quality_checks: [],
        resources: [],
      }

  const benchmarks = hasProfile
    ? (profile.benchmarks ?? {})
    : {}

  return {
    version: data.version ?? '',
    release_url: data.release_url ?? '',
    highlights: toLines(data.highlights),
    features: toLines(data.features),
    quality_checks: toLines(data.quality_checks),
    rows: String(benchmarks.rows ?? ''),
    full_load_seconds: String(benchmarks.full_load_seconds ?? ''),
    streaming_seconds: String(benchmarks.streaming_seconds ?? ''),
    full_load_memory_mb: String(benchmarks.full_load_memory_mb ?? ''),
    streaming_memory_mb: String(benchmarks.streaming_memory_mb ?? ''),
    note: benchmarks.note ?? '',
    resources: (data.resources ?? [])
      .map((item) => `${item.label} | ${item.url}`)
      .join('\n'),
  }
}

function parseLines(value) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
}

function parseResources(value) {
  return parseLines(value).map((line) => {
    const separator = line.indexOf('|')
    if (separator < 0) return null

    const label = line.slice(0, separator).trim()
    const url = line.slice(separator + 1).trim()

    if (!label || !url) return null

    try {
      const parsed = new URL(url)
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    } catch {
      return null
    }

    return { label, url }
  }).filter(Boolean)
}

function Field({ label, value, onChange, multiline = false, rows = 4, placeholder = '' }) {
  const className = 'w-full border border-neutral-700 bg-[#0b0d0d] px-3 py-3 text-sm leading-6 text-neutral-200 outline-none placeholder:text-neutral-600 focus:border-[#E32636]'

  return (
    <label className="block space-y-2">
      <span className="text-xs font-medium text-neutral-400">{label}</span>
      {multiline ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={rows}
          placeholder={placeholder}
          className={`${className} resize-y`}
        />
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={className}
        />
      )}
    </label>
  )
}

export function ProjectProfileEditor({ initialData, onSave, saving = false }) {
  const [draft, setDraft] = useState(() => toDraft(initialData))

  useEffect(() => {
    setDraft(toDraft(initialData))
  }, [initialData])

  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  function submit(event) {
    event.preventDefault()

    const releaseUrl = draft.release_url.trim()

    if (releaseUrl && !parseResources(`Release | ${releaseUrl}`).length) {
      window.alert('Please enter a valid HTTP or HTTPS release URL.')
      return
    }

    const resources = parseResources(draft.resources)
    const resourceLines = parseLines(draft.resources)

    if (resources.length !== resourceLines.length) {
      window.alert('Check the Resources field. Use one "Label | URL" entry per line with a valid URL.')
      return
    }

    onSave({
      version: draft.version.trim(),
      release_url: releaseUrl,
      highlights: parseLines(draft.highlights),
      features: parseLines(draft.features),
      benchmarks: {
        rows: draft.rows.trim(),
        full_load_seconds: draft.full_load_seconds.trim(),
        streaming_seconds: draft.streaming_seconds.trim(),
        full_load_memory_mb: draft.full_load_memory_mb.trim(),
        streaming_memory_mb: draft.streaming_memory_mb.trim(),
        note: draft.note.trim(),
      },
      quality_checks: parseLines(draft.quality_checks),
      resources,
    })
  }

  const inputClass = 'w-full border border-neutral-700 bg-[#0b0d0d] px-3 py-3 text-sm text-neutral-200 outline-none focus:border-[#E32636]'

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Release version" value={draft.version} onChange={(value) => update('version', value)} placeholder="0.1.0" />
        <Field label="Release URL" value={draft.release_url} onChange={(value) => update('release_url', value)} placeholder="https://github.com/..." />
      </div>

      <Field label="Project highlights (one per line)" value={draft.highlights} onChange={(value) => update('highlights', value)} multiline rows={5} />
      <Field label="Key features (one per line)" value={draft.features} onChange={(value) => update('features', value)} multiline rows={8} />

      <div className="space-y-4 border-t border-neutral-800 pt-5">
        <h3 className="text-sm font-semibold text-white">Performance Benchmarks</h3>
        <Field label="Dataset size (rows)" value={draft.rows} onChange={(value) => update('rows', value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full CSV loading (seconds)" value={draft.full_load_seconds} onChange={(value) => update('full_load_seconds', value)} />
          <Field label="CSV streaming (seconds)" value={draft.streaming_seconds} onChange={(value) => update('streaming_seconds', value)} />
          <Field label="Full loading memory (MB)" value={draft.full_load_memory_mb} onChange={(value) => update('full_load_memory_mb', value)} />
          <Field label="Streaming memory (MB)" value={draft.streaming_memory_mb} onChange={(value) => update('streaming_memory_mb', value)} />
        </div>
        <Field label="Benchmark note" value={draft.note} onChange={(value) => update('note', value)} multiline rows={3} />
      </div>

      <Field label="Engineering quality (one per line)" value={draft.quality_checks} onChange={(value) => update('quality_checks', value)} multiline rows={7} />

      <Field
        label="Resources (one per line: Label | URL)"
        value={draft.resources}
        onChange={(value) => update('resources', value)}
        multiline
        rows={7}
        placeholder={'README | https://...\nAPI Reference | https://...'}
      />

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 bg-[#E32636] px-5 py-3 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Save size={14} />
        {saving ? 'Saving Profile...' : 'Save Project Profile'}
      </button>
    </form>
  )
}

export function ProjectProfileDisplay({ profile }) {
  if (!profile || typeof profile !== 'object') return null

  const highlights = Array.isArray(profile.highlights) ? profile.highlights : []
  const features = Array.isArray(profile.features) ? profile.features : []
  const checks = Array.isArray(profile.quality_checks) ? profile.quality_checks : []
  const resources = Array.isArray(profile.resources) ? profile.resources : []
  const benchmarks = profile.benchmarks ?? {}
  const hasBenchmarks = benchmarks.full_load_seconds || benchmarks.streaming_seconds

  if (
    !profile.version && !highlights.length && !features.length &&
    !checks.length && !resources.length && !hasBenchmarks
  ) return null

  return (
    <section className="space-y-14 border-b border-border py-14">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E32636]">
              Project Profile
            </p>
            <h2 className="mt-3 font-display text-3xl text-text-primary sm:text-4xl">
              Engineering Overview
            </h2>
          </div>
          {profile.version && (
            <span className="border border-border px-3 py-2 font-mono text-xs text-text-secondary">
              Version {profile.version}
            </span>
          )}
        </div>

        {highlights.length > 0 && (
          <div className="mt-8 grid gap-px border border-border bg-border sm:grid-cols-2">
            {highlights.map((item, index) => (
              <div key={`${item}-${index}`} className="bg-[var(--color-background)] p-5 text-sm leading-7 text-text-secondary">
                <span className="mb-3 block font-mono text-[10px] text-[#E32636]">
                  0{index + 1}
                </span>
                {item}
              </div>
            ))}
          </div>
        )}

        {profile.release_url && (
          <a
            href={profile.release_url}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-primary hover:text-[#E32636]"
          >
            View Release <ExternalLink size={14} />
          </a>
        )}
      </div>

      {features.length > 0 && (
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
            Key Features
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {features.map((feature, index) => (
              <div key={`${feature}-${index}`} className="flex gap-4 border-b border-border py-4">
                <span className="font-mono text-xs text-[#E32636]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <p className="text-sm leading-7 text-text-secondary">{feature}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {hasBenchmarks && (
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
            Performance Benchmarks
          </h2>
          {benchmarks.rows && (
            <p className="mt-3 text-sm text-text-secondary">
              Dataset size: {benchmarks.rows} rows
            </p>
          )}
          <div className="mt-6 overflow-x-auto border border-border">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[10px] uppercase tracking-wider text-text-muted">
                  <th className="p-4 font-medium">Metric</th>
                  <th className="p-4 font-medium">Full CSV Loading</th>
                  <th className="p-4 font-medium">CSV Streaming</th>
                </tr>
              </thead>
              <tbody className="text-text-secondary">
                <tr className="border-b border-border">
                  <td className="p-4">Processing time</td>
                  <td className="p-4 font-mono">{benchmarks.full_load_seconds || '—'} s</td>
                  <td className="p-4 font-mono">{benchmarks.streaming_seconds || '—'} s</td>
                </tr>
                <tr>
                  <td className="p-4">Peak traced memory</td>
                  <td className="p-4 font-mono">{benchmarks.full_load_memory_mb || '—'} MB</td>
                  <td className="p-4 font-mono">{benchmarks.streaming_memory_mb || '—'} MB</td>
                </tr>
              </tbody>
            </table>
          </div>
          {benchmarks.note && (
            <p className="mt-4 max-w-3xl text-xs leading-6 text-text-muted">
              {benchmarks.note}
            </p>
          )}
        </div>
      )}

      {checks.length > 0 && (
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
            Engineering Quality
          </h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {checks.map((item, index) => (
              <li key={`${item}-${index}`} className="flex gap-3 text-sm leading-6 text-text-secondary">
                <span className="text-[#E32636]">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {resources.length > 0 && (
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-text-muted">
            Project Resources
          </h2>
          <div className="mt-5 divide-y divide-border border-y border-border">
            {resources.map((resource, index) => (
              <a
                key={`${resource.url}-${index}`}
                href={resource.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-4 py-4 text-sm text-text-secondary transition hover:text-[#E32636]"
              >
                {resource.label}
                <ExternalLink size={14} />
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
