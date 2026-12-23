function Home() {
  return (
    <section className="flex min-h-[calc(100svh-5rem)] items-center px-6 sm:px-10 lg:px-16">
      <div className="flex w-full max-w-7xl flex-col items-start gap-6">

        <p className="font-mono text-xs tracking-[0.2em] text-text-secondary">
          A LITTLE SPACE ON THE INTERNET
        </p>

        <div className="space-y-5">
          <h1 className="font-black-ops whitespace-nowrap text-[clamp(1.65rem,7.5vw,7rem)] leading-tight tracking-normal text-text-primary">
            Gigawashu Das
          </h1>

          <p className="text-lg font-medium text-[#E32636] sm:text-xl lg:text-2xl">
            Notes from my side of the world.
          </p>

          <p className="max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
            An open window into a mind that never quite stops wandering.
          </p>
        </div>

        <p className="max-w-xl font-serif text-lg italic text-text-secondary sm:text-xl">
          “Collecting moments, questions, and everything in between.”
        </p>

        <div className="flex flex-wrap gap-x-3 gap-y-2 font-mono text-[10px] tracking-widest text-text-secondary sm:text-xs">
          <span>THOUGHTS</span>
          <span className="text-[#E32636]">·</span>
          <span>EXPERIENCES</span>
          <span className="text-[#E32636]">·</span>
          <span>LEARNING</span>
          <span className="text-[#E32636]">·</span>
          <span>CREATIVITY</span>
        </div>

        <div className="pt-8">
          <p className="flex items-center gap-2 font-mono text-xs tracking-widest text-text-secondary">
            <span className="text-[#E32636]">↓</span>
            SCROLL TO EXPLORE
          </p>
        </div>

      </div>
    </section>
  )
}

export default Home
