import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

const interests = [
  {
    number: '01',
    title: 'Technology',
    description: 'Exploring technology, computing and the possibilities they create.',
  },
  {
    number: '02',
    title: 'Problem Solving',
    description: 'Understanding problems, exploring ideas and finding thoughtful solutions.',
  },
  {
    number: '03',
    title: 'Creativity',
    description: 'Turning curiosity and ideas into meaningful work and experiences.',
  },
  {
    number: '04',
    title: 'Continuous Learning',
    description: 'Learning through exploration, experimentation and real-world experiences.',
  },
]

export default function About() {
  return (
    <main className="page-container py-20 sm:py-28">

      {/* Introduction */}
      <header className="border-b border-border pb-16 sm:pb-20">
        <h1 className="font-display text-6xl font-normal leading-[0.95] tracking-tight text-text-primary sm:text-7xl md:text-8xl">
          The person<br />
          <span className="text-[#E32636]">behind the work.</span>
        </h1>

        <div className="mt-12 grid gap-8 md:grid-cols-[1fr_2fr] md:gap-16">
          <p className="font-mono text-xs uppercase tracking-widest text-text-muted">
            A LITTLE ABOUT ME
          </p>

          <div className="max-w-2xl space-y-5">
            <p className="text-xl leading-relaxed text-text-primary sm:text-2xl">
              I'm Gigawashu Das, with an academic background in Computer Science
              & Engineering from North South University.
            </p>

            <p className="text-sm leading-8 text-text-secondary sm:text-base">
              I'm interested in technology, problem-solving, creativity and
              the process of learning something new. I enjoy exploring ideas,
              understanding how things work and turning what I learn into
              meaningful projects and experiences.
            </p>

            <p className="text-sm leading-8 text-text-secondary sm:text-base">
              This website is a reflection of that process — a place to
              document what I build, what I experience, what I learn and
              how my professional journey evolves over time.
            </p>
          </div>
        </div>
      </header>

      {/* Areas of Interest */}
      <section className="border-b border-border py-16 sm:py-20">
        <div className="grid gap-10 md:grid-cols-[1fr_2fr] md:gap-16">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-text-muted">
              WHAT INTERESTS ME
            </p>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl">
              Areas of interest.
            </h2>
          </div>

          <div className="divide-y divide-border border-y border-border">
            {interests.map((item) => (
              <article
                key={item.number}
                className="grid gap-3 py-6 sm:grid-cols-[55px_1fr] sm:gap-5"
              >
                <span className="font-mono text-xs text-[#E32636]">
                  {item.number}
                </span>

                <div>
                  <h3 className="text-lg font-semibold text-text-primary">
                    {item.title}
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-7 text-text-secondary">
                    {item.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Education */}
      <section className="border-b border-border py-16 sm:py-20">
        <div className="grid gap-10 md:grid-cols-[1fr_2fr] md:gap-16">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-text-muted">
              ACADEMIC BACKGROUND
            </p>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl">
              Education.
            </h2>
          </div>

          <article className="border-t border-border pt-7">
            <p className="font-mono text-[10px] uppercase tracking-widest text-text-muted">
              UNDERGRADUATE EDUCATION
            </p>

            <h3 className="mt-5 text-2xl font-semibold text-text-primary sm:text-3xl">
              Bachelor of Science
            </h3>

            <p className="mt-2 text-lg text-text-secondary">
              Computer Science & Engineering
            </p>

            <p className="mt-4 text-sm text-text-muted">
              North South University
            </p>
          </article>
        </div>
      </section>

      {/* Explore */}
      <section className="pt-16 sm:pt-20">
        <p className="font-mono text-xs uppercase tracking-widest text-text-muted">
          EXPLORE THIS SPACE
        </p>

        <h2 className="mt-5 max-w-2xl text-3xl font-semibold tracking-tight text-text-primary sm:text-5xl">
          A record of ideas, work and experiences.
        </h2>

        <div className="mt-10 grid gap-0 border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-border">
          {[
            { title: 'Projects', description: 'Things I have built.', to: '/projects' },
            { title: 'Events', description: 'Experiences and milestones.', to: '/events' },
            { title: 'Journey', description: 'Progress along the way.', to: '/journey' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex items-center justify-between gap-4 border-b border-border py-6 transition-colors hover:text-[#E32636] sm:border-b-0 sm:px-6 first:sm:pl-0 last:sm:pr-0"
            >
              <div>
                <h3 className="text-lg font-semibold text-text-primary transition-colors group-hover:text-[#E32636]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-text-muted">
                  {item.description}
                </p>
              </div>

              <ArrowUpRight
                size={19}
                className="shrink-0 text-text-muted transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[#E32636]"
              />
            </Link>
          ))}
        </div>
      </section>

    </main>
  )
}
