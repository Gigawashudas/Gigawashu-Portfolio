import { Link } from 'react-router-dom'
import { ArrowUpRight, ArrowUp } from 'lucide-react'

function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="page-container grid gap-12 py-14 md:grid-cols-2 md:py-20">
        <div>
          <Link
            to="/"
            className="font-heading text-lg font-extrabold tracking-[0.15em]"
          >
            GIGAWASHU<span className="text-text-muted">.</span>
          </Link>

          <p className="mt-5 max-w-sm text-sm leading-7 text-text-secondary">
            A personal space for projects, research, ideas and the journey
            behind them.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-8 md:items-end">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 text-sm text-text-primary transition-colors hover:text-text-muted"
          >
            Start a conversation <ArrowUpRight size={16} />
          </Link>

          <a
            href="#top"
            className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-text-muted hover:text-text-primary"
          >
            Back to top <ArrowUp size={13} />
          </a>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="page-container flex flex-col gap-3 py-5 font-mono text-[10px] uppercase tracking-wider text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Gigawashu Das</span>
          <span>Designed with intention.</span>
        </div>
      </div>
    </footer>
  )
}

export default Footer
