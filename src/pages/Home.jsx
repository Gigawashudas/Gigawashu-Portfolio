import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

function Home() {
  return (
    <section className="relative flex min-h-[calc(100svh-5rem)] items-center overflow-hidden">
      <div className="page-container grid w-full grid-cols-1 items-center gap-16 py-20 lg:grid-cols-12 lg:gap-10 lg:py-24">

        {/* Main introduction */}
        <div className="lg:col-span-8">
          <div className="motion-fade-in">
            <div className="mb-10 flex items-center gap-4">
              <span className="h-px w-10 bg-accent" />
              <p className="mono-font text-[10px] uppercase tracking-[0.28em] text-text-muted">
                MSc Computer Science & Engineering
              </p>
            </div>

            <h1 className="max-w-5xl font-display text-[clamp(3.8rem,9vw,8.5rem)] font-normal leading-[0.91] tracking-[-0.055em]">
              Thinking
              <br />
              deeply.
              <br />
              <span className="text-accent">Building</span>
              <br />
              intelligently.
            </h1>

            <p className="mt-10 max-w-xl font-body text-base leading-8 text-text-secondary md:text-lg md:leading-9">
              I’m Gigawashu Das, a Computer Science and Engineering
              postgraduate student exploring intelligent systems,
              computational thinking, and the possibilities of technology.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-7">
              <Link
                to="/about"
                className="group inline-flex items-center gap-3 border-b border-text-primary pb-2 font-heading text-xs font-semibold tracking-[0.12em] transition-colors hover:border-accent hover:text-accent"
              >
                MORE ABOUT ME
                <ArrowUpRight
                  size={15}
                  className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                />
              </Link>

              <Link
                to="/projects"
                className="group inline-flex items-center gap-3 font-heading text-xs font-semibold tracking-[0.12em] text-text-muted transition-colors hover:text-text-primary"
              >
                EXPLORE PROJECTS
                <ArrowUpRight
                  size={15}
                  className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                />
              </Link>
            </div>
          </div>
        </div>

        {/* Academic information */}
        <aside className="motion-fade-in lg:col-span-4 lg:mt-32">
          <div className="border-l border-border pl-7 md:pl-9">
            <p className="mono-font text-[10px] uppercase tracking-[0.25em] text-text-muted">
              A little introduction
            </p>

            <h2 className="mt-6 font-heading text-xl font-medium tracking-tight">
              Curiosity drives the process.
            </h2>

            <p className="mt-4 text-sm leading-7 text-text-secondary">
              Interested in understanding how intelligent technologies
              work, how ideas become meaningful solutions, and how research
              can contribute to better systems.
            </p>

            <div className="mt-12 space-y-7">
              <div>
                <p className="mono-font text-[10px] uppercase tracking-[0.2em] text-text-muted">
                  Currently
                </p>
                <p className="mt-2 font-heading text-sm text-text-primary">
                  MSc in Computer Science & Engineering
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  United International University
                </p>
              </div>

              <div>
                <p className="mono-font text-[10px] uppercase tracking-[0.2em] text-text-muted">
                  Academic focus
                </p>
                <p className="mt-2 font-heading text-sm text-text-primary">
                  Intelligent Computing
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Bottom section indicator */}
        <div className="col-span-full mt-4 flex items-center justify-between border-t border-border pt-6">
          <p className="mono-font text-[9px] uppercase tracking-[0.2em] text-text-muted">
            Personal portfolio · 2026
          </p>

          <a
            href="#main-content"
            aria-label="Back to main content"
            className="inline-flex items-center gap-2 text-text-muted transition-colors hover:text-text-primary"
          >
            <span className="mono-font text-[9px] uppercase tracking-[0.18em]">
              Explore
            </span>
            <ArrowDownRight size={16} />
          </a>
        </div>

      </div>
    </section>
  )
}

export default Home
