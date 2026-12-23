function Home() {
  return (
    <section className="flex min-h-[calc(100svh-5rem)] items-center px-6 sm:px-10 lg:px-16">
      <div className="w-full max-w-7xl space-y-5">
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
    </section>
  )
}

export default Home
