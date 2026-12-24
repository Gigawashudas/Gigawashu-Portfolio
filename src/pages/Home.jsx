import "../styles/hero-motion.css"

const name = "Gigawashu Das"

function Home() {
  return (
    <>
      {/* Hero */}
      <section className="hero-background relative isolate flex min-h-[calc(100svh-5rem)] flex-col items-center justify-between overflow-hidden px-6 py-8 text-center sm:px-10 sm:py-10 lg:px-16">
        <p className="hero-signature font-mono text-xs tracking-[0.2em] text-text-secondary">
          <span className="mr-2 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#E32636]" />
          A MIND IN MOTION
        </p>

        <div className="flex w-full flex-1 flex-col items-center justify-center gap-5">
          <h1
            aria-label={name}
            className="whitespace-nowrap font-black-ops text-[clamp(1.65rem,7.5vw,7rem)] leading-tight tracking-normal text-text-primary"
          >
            {Array.from(name).map((letter, index) => (
              <span
                key={index}
                aria-hidden="true"
                className="hero-letter inline-block"
                style={{ animationDelay: `${index * 45}ms` }}
              >
                {letter === " " ? "\u00A0" : letter}
              </span>
            ))}
          </h1>

          <div className="space-y-4">
            <p className="hero-tagline text-lg font-medium text-[#E32636] sm:text-xl lg:text-2xl">
              Curiosity, translated into creation.
            </p>

            <p className="hero-intro mx-auto max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
              A living archive of ideas explored, problems solved, things built, and questions worth pursuing.
            </p>
          </div>
        </div>

        <div className="hero-footer flex w-full flex-wrap items-center justify-between gap-4">
          <p className="font-mono text-[10px] tracking-widest text-text-secondary sm:text-xs">
            THOUGHTS <span className="text-[#E32636]">·</span>{" "}
            EXPERIENCES <span className="text-[#E32636]">·</span>{" "}
            LEARNING <span className="text-[#E32636]">·</span>{" "}
            CREATIVITY
          </p>

          <p className="flex items-center gap-2 font-mono text-xs tracking-widest text-text-secondary">
            <span className="hero-scroll-arrow text-[#E32636]">↓</span>
            SCROLL TO EXPLORE
          </p>
        </div>
      </section>

      {/* Education and side link areas */}
      <section
        aria-labelledby="education-heading"
        className="px-5 py-20 sm:px-10 lg:px-16 lg:py-28"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] lg:gap-10">

          {/* Left Aside */}
          <aside
            aria-label="Left sidebar links"
            className="order-2 border-t border-border pt-5 lg:order-1 lg:border-t-0 lg:border-r lg:pr-6 lg:pt-0"
          >
            <p className="font-mono text-[10px] tracking-[0.2em] text-text-secondary">
              LEFT ASIDE
            </p>
            <div className="mt-4 space-y-3">
              <p className="text-sm text-text-secondary">
                Links can be added here later.
              </p>
            </div>
          </aside>

          {/* Main Education Content */}
          <div className="order-1 min-w-0 lg:order-2">
            <div className="mb-8">
              <p className="mb-3 font-mono text-xs tracking-[0.2em] text-[#E32636]">
                EDUCATION
              </p>
              <h2
                id="education-heading"
                className="text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl"
              >
                Academic Journey
              </h2>
            </div>

            <article className="border-t border-border py-7">
              <div className="flex items-start justify-between gap-5">
                <div className="min-w-0">
                  <p className="mb-3 font-mono text-[10px] tracking-[0.16em] text-text-secondary">
                    UNDERGRADUATE EDUCATION
                  </p>

                  <h3 className="text-xl font-semibold leading-snug text-text-primary sm:text-2xl">
                    Bachelor of Science
                  </h3>

                  <p className="mt-2 text-base leading-relaxed text-text-secondary sm:text-lg">
                    Computer Science & Engineering
                  </p>

                  <p className="mt-3 text-sm font-medium text-text-secondary">
                    North South University
                  </p>
                </div>

                <div className="shrink-0 text-[#E32636]">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    className="h-8 w-8 sm:h-10 sm:w-10"
                  >
                    <path d="m2 10 10-5 10 5-10 5-10-5Z" />
                    <path d="M6 12v5c3.5 3 8.5 3 12 0v-5M22 10v6" />
                  </svg>
                </div>
              </div>
            </article>

            <p className="max-w-xl text-sm leading-relaxed text-text-secondary">
              A foundation in computing, technology and problem-solving.
            </p>
          </div>

          {/* Right Aside */}
          <aside
            aria-label="Right sidebar links"
            className="order-3 border-t border-border pt-5 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0"
          >
            <p className="font-mono text-[10px] tracking-[0.2em] text-text-secondary">
              RIGHT ASIDE
            </p>
            <div className="mt-4 space-y-3">
              <p className="text-sm text-text-secondary">
                Links can be added here later.
              </p>
            </div>
          </aside>

        </div>
      </section>
    </>
  )
}

export default Home
