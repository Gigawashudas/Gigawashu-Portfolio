import { Link } from 'react-router-dom'
import { ArrowUpRight, ArrowUp } from 'lucide-react'

const navigation = [
  { label: 'Home', to: '/' },
  { label: 'Journey', to: '/journey' },
  { label: 'Projects', to: '/projects' },
  { label: 'Academic Events', to: '/academic-events' },
  { label: 'About', to: '/about' },
]

function Footer() {
  return (
    <footer className="relative border-t border-[#A8AAA6]/25">
      <div className="page-container py-12 sm:py-14 lg:py-16">
        <div className="grid gap-8 sm:grid-cols-[1.2fr_1fr] sm:gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
          {/* Brand */}
          <div className="max-w-md">
            <Link
              to="/"
              className="inline-flex items-baseline font-heading text-2xl font-extrabold tracking-[0.13em] text-text-primary transition-colors hover:text-[#A8AAA6]"
            >
              GIGAWASHU<span className="text-[#E32636]">.</span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-7 text-text-secondary">
              A record of ideas explored, knowledge pursued, work created, and
              the journey of continuous growth.
            </p>

            <Link
              to="/contact"
              className="mt-7 inline-flex items-center gap-2 border-b border-[#E32636]/60 pb-1.5 text-sm font-medium text-text-primary transition-colors hover:border-[#E32636] hover:text-[#E32636]"
            >
              Start a conversation
              <ArrowUpRight size={15} />
            </Link>
          </div>

          {/* Navigation */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-[auto_auto] sm:gap-12 sm:justify-self-start lg:justify-self-center">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#A8AAA6]">
                EXPLORE
              </p>

              <nav className="mt-5 flex flex-col items-start gap-3">
                {navigation.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="text-sm text-text-secondary transition-colors hover:text-[#E32636]"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#A8AAA6]">
                CONNECT
              </p>

              <Link
                to="/contact"
                className="mt-5 inline-flex items-center gap-2 text-sm text-text-secondary transition-colors hover:text-[#E32636]"
              >
                Contact <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-9 flex flex-col gap-4 border-t border-[#A8AAA6]/20 pt-5 sm:mt-14 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[10px] tracking-wider text-text-muted">
            © {new Date().getFullYear()} GIGAWASHU DAS
          </p>

          <p className="text-xs text-text-muted">
            Designed with intention.
          </p>

          <a
            href="#top"
            className="group inline-flex items-center gap-2 self-start font-mono text-[10px] tracking-[0.15em] text-text-secondary transition-colors hover:text-[#E32636] sm:self-auto"
          >
            BACK TO TOP
            <span className="transition-transform group-hover:-translate-y-1">
              <ArrowUp size={13} />
            </span>
          </a>
        </div>
      </div>
    </footer>
  )
}

export default Footer
