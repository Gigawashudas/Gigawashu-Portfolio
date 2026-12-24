import "../styles/hero-motion.css"

const name = "Gigawashu Das"

const profileDetails = [
  {
    title: "Education",
    items: [
      "BSc in Computer Science & Engineering — North South University",
    ],
  },
  {
    title: "Research Interests",
    items: [
      "Machine Learning",
      "Intelligent Systems",
      "Computer Architecture",
    ],
  },
]

function Home() {
  return (
    <>
      <section className="hero-background relative isolate flex h-[calc(100svh-5rem)] max-h-[calc(100svh-5rem)] flex-col justify-between overflow-hidden px-6 py-8 sm:px-10 sm:py-10 lg:px-16">
        <p className="hero-signature font-mono text-xs tracking-[0.2em] text-text-secondary">
          <span className="mr-2 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#E32636]" />
          A MIND IN MOTION
        </p>

        <div className="flex w-full max-w-7xl flex-col items-start gap-5">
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

            <p className="hero-intro max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
              A living archive of ideas explored, problems solved, things built, and questions worth pursuing.
            </p>
          </div>
        </div>

        <div className="hero-footer flex flex-wrap items-center justify-between gap-4">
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


    </>
  )
}

export default Home
