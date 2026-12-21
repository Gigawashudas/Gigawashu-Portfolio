import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

function NotFound() {
  return (
    <section className="page-container flex min-h-[70vh] flex-col items-start justify-center py-24">
      <p className="font-mono text-xs uppercase tracking-widest text-text-muted">
        Error / 404
      </p>

      <h1 className="mt-6 font-display text-8xl text-text-primary md:text-9xl">
        Lost.
      </h1>

      <p className="mt-5 max-w-md text-sm leading-7 text-text-secondary">
        The page you are looking for does not exist or may have moved.
      </p>

      <Link
        to="/"
        className="mt-10 inline-flex items-center gap-3 border border-border px-5 py-3 text-xs uppercase tracking-widest transition-colors hover:bg-surface-hover"
      >
        <ArrowLeft size={15} /> Return home
      </Link>
    </section>
  )
}

export default NotFound
