function PagePlaceholder({ number, eyebrow, title, description }) {
  return (
    <section className="page-container flex min-h-[70vh] flex-col justify-center py-24">
      <p className="mb-8 font-mono text-xs uppercase tracking-[0.25em] text-text-muted">
        {number} / {eyebrow}
      </p>

      <h1 className="max-w-5xl font-display text-6xl font-normal leading-[0.95] tracking-tight text-balance sm:text-7xl md:text-8xl">
        {title}
      </h1>

      <p className="mt-8 max-w-xl text-sm leading-7 text-text-secondary md:text-base">
        {description}
      </p>

      <div className="mt-16 h-px w-full bg-border" />

      <p className="mt-5 font-mono text-[10px] uppercase tracking-widest text-text-muted">
        Detailed experience coming in the next development phase.
      </p>
    </section>
  )
}

export default PagePlaceholder
