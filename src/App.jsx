import { useTheme } from './context/ThemeContext.jsx'

function App() {
  const { theme, toggleTheme } = useTheme()

  return (
    <main className="min-h-screen bg-background text-text-primary">
      <header className="flex items-center justify-between border-b border-border px-6 py-5 md:px-12">
        <a
          href="/"
          className="font-heading text-sm font-semibold tracking-[0.2em]"
        >
          GIGAWASHU DAS
        </a>

        <button
          type="button"
          onClick={toggleTheme}
          className="border border-border px-4 py-2 font-mono text-xs uppercase tracking-widest transition-colors hover:bg-surface-hover"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </header>

      <section className="mx-auto flex min-h-[75vh] max-w-7xl flex-col justify-center px-6 py-24 md:px-12">
        <p className="mb-8 font-mono text-xs uppercase tracking-[0.3em] text-text-muted">
          Design Foundation / 001
        </p>

        <h1 className="max-w-5xl font-display text-6xl font-normal leading-[0.95] tracking-tight sm:text-7xl md:text-8xl lg:text-9xl">
          A personal
          <br />
          <span className="text-text-secondary">digital archive.</span>
        </h1>

        <p className="mt-10 max-w-xl font-body text-sm leading-7 text-text-secondary md:text-base">
          A considered space for projects, research, ideas and the journey
          behind them.
        </p>

        <div className="mt-20 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ['Obsidian', '#090A0A'],
            ['Graphite', '#171919'],
            ['Charcoal', '#343837'],
            ['Platinum', '#B9B9B2'],
            ['Porcelain', '#F0EFEA'],
          ].map(([name, color]) => (
            <div key={name} className="space-y-3">
              <div
                className="h-16 border border-border"
                style={{ backgroundColor: color }}
              />
              <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                {name}
              </p>
              <p className="font-mono text-xs text-text-secondary">
                {color}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border px-6 py-6 font-mono text-[10px] uppercase tracking-widest text-text-muted md:px-12">
        NOIR Design System — Foundation Preview
      </footer>
    </main>
  )
}

export default App
