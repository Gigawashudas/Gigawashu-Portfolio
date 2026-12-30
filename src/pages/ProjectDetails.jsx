import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
} from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { ProjectProfileDisplay } from '../components/ProjectProfile.jsx'
import ProjectCover from '../components/ProjectCover.jsx'

function isSafeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false

  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function ProjectDetails() {
  const { slug } = useParams()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadProject() {
      setLoading(true)
      setError('')
      setProject(null)

      const { data, error: fetchError } = await supabase
        .from('projects')
        .select('*')
        .eq('slug', slug)
        .eq('visibility', 'published')
        .maybeSingle()

      if (!active) return

      if (fetchError || !data) {
        setError(fetchError?.message || 'This project could not be found.')
      } else {
        setProject(data)
      }

      setLoading(false)
    }

    loadProject()

    return () => {
      active = false
    }
  }, [slug])

  if (loading) {
    return (
      <main className="page-container min-h-[70vh] py-24 text-sm text-text-muted">
        Loading product...
      </main>
    )
  }

  if (error || !project) {
    return (
      <main className="page-container min-h-[70vh] py-24">
        <p className="text-sm text-[#E32636]">
          {error || 'This project could not be found.'}
        </p>
        <Link
          to="/projects"
          className="mt-8 inline-flex items-center gap-2 text-sm text-text-primary transition hover:text-[#E32636]"
        >
          <ArrowLeft size={16} />
          Back to Projects
        </Link>
      </main>
    )
  }

  const profile = project.profile_data ?? {}
  const repositoryUrl = project.repository_url
  const releaseUrl = profile.release_url

  return (
    <main className="min-h-screen pb-20">
      <article>
        {/* Product hero */}
        <header className="border-b border-border">
          <div className="page-container py-12 sm:py-20">

            <div className="grid items-center gap-12 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
              <div>

                <h1 className="font-display text-5xl font-normal leading-[0.98] tracking-tight text-text-primary sm:text-6xl lg:text-7xl">
                  {project.product_name || project.title}
                </h1>

                {project.product_name && project.title && (
                  <p className="mt-5 max-w-xl font-display text-xl leading-snug text-text-secondary sm:text-2xl">
                    {project.title}
                  </p>
                )}

                {project.summary && (
                  <p className="mt-7 max-w-xl text-sm leading-8 text-text-secondary sm:text-base">
                    {project.summary}
                  </p>
                )}

                <div className="mt-9 flex flex-wrap gap-3">
                  {isSafeUrl(repositoryUrl) && (
                    <a
                      href={repositoryUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-3 bg-[#E32636] px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-red-700"
                    >
                      <ExternalLink size={16} />
                      GitHub Repository
                      <ArrowUpRight size={15} />
                    </a>
                  )}

                  {isSafeUrl(releaseUrl) && (
                    <a
                      href={releaseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-3 border border-border px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-text-primary transition hover:border-[#E32636] hover:text-[#E32636]"
                    >
                      View Release
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>

              <div className="w-full max-w-[600px] justify-self-center lg:justify-self-end">
                <ProjectCover project={project} visualOnly />
              </div>
            </div>
          </div>
        </header>

        {/* Product description */}
        {project.description && (
          <section className="border-b border-border">
            <div className="page-container grid gap-6 py-14 sm:py-20 md:grid-cols-[0.65fr_1.35fr] md:gap-16">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E32636]">
                  Product Overview
                </p>
              </div>

              <p className="whitespace-pre-wrap text-sm leading-8 text-text-secondary sm:text-base">
                {project.description}
              </p>
            </div>
          </section>
        )}

        {/* Product profile */}
        <div className="page-container">
          <ProjectProfileDisplay profile={profile} />
        </div>

        {/* Final product CTA */}
        {(isSafeUrl(repositoryUrl) || isSafeUrl(releaseUrl)) && (
          <section className="page-container pt-16 sm:pt-24">
            <div className="relative overflow-hidden border border-border bg-[#090909] px-6 py-12 text-white sm:px-12 sm:py-16">
              <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-[#E32636]/20" />
              <div className="pointer-events-none absolute -right-8 -top-16 h-48 w-48 rounded-full border border-[#E32636]/20" />

              <div className="relative max-w-2xl">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E32636]">
                  Explore the project
                </p>

                <h2 className="mt-5 font-display text-3xl leading-tight sm:text-5xl">
                  Interested in the engineering behind it?
                </h2>

                <p className="mt-5 max-w-xl text-sm leading-7 text-neutral-400">
                  Explore the source code, review the documentation, or access the published release.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  {isSafeUrl(repositoryUrl) && (
                    <a
                      href={repositoryUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-3 bg-[#E32636] px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-red-700"
                    >
                      <ExternalLink size={16} />
                      Explore on GitHub
                      <ArrowUpRight size={15} />
                    </a>
                  )}

                  {isSafeUrl(releaseUrl) && (
                    <a
                      href={releaseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 border border-neutral-700 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-neutral-200 transition hover:border-[#E32636] hover:text-white"
                    >
                      Get Release
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </article>
    </main>
  )
}

export default ProjectDetails
