import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  ArrowUp,
  Send,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

const navigation = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Projects', to: '/projects' },
  { label: 'Events', to: '/events' },
  { label: 'Journey', to: '/journey' },
]

const socialLinks = [
  { label: 'GitHub', url: 'https://github.com/Gigawashudas', icon: 'github' },
  { label: 'LinkedIn', url: 'https://www.linkedin.com/in/gigawashudas/', icon: 'linkedin' },
  { label: 'Instagram', url: 'https://www.instagram.com/hreevu/', icon: 'instagram' },
  { label: 'Facebook', url: 'https://www.facebook.com/hreevud', icon: 'facebook' },
]

const initialForm = {
  name: '',
  email: '',
  message: '',
}

const fieldClass =
  'w-full border-b border-[#A8AAA6]/30 bg-transparent px-0 py-3 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-[#E32636]'

function Footer() {
  const [form, setForm] = useState(initialForm)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', message: '' })

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    if (feedback.message) setFeedback({ type: '', message: '' })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFeedback({ type: '', message: '' })

    const name = form.name.trim()
    const email = form.email.trim()
    const message = form.message.trim()

    if (!name || !email || !message) {
      setFeedback({ type: 'error', message: 'Please complete all fields.' })
      return
    }

    if (name.length > 100 || email.length > 254 || message.length > 5000) {
      setFeedback({
        type: 'error',
        message: 'One or more fields exceed the allowed length.',
      })
      return
    }

    setSubmitting(true)

    try {
      const { error } = await supabase
        .from('contact_messages')
        .insert([{ name, email, message }])

      if (error) throw error

      setForm(initialForm)
      setFeedback({
        type: 'success',
        message: 'Your message has been sent successfully.',
      })
    } catch (error) {
      console.error('Contact form submission failed:', error)
      setFeedback({
        type: 'error',
        message: 'Unable to send your message. Please try again later.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <footer className="relative border-t border-[#A8AAA6]/25">
      <div className="page-container">

        {/* Three-column footer */}
        <div className="grid gap-10 py-10 md:grid-cols-3 md:gap-8 lg:gap-14 lg:py-12">

          {/* Navigation */}
          <section>
            <h2 className="mt-5 text-xl font-semibold text-text-primary">
              Explore.
            </h2>

            <nav className="mt-6 space-y-4">
              {navigation.map((item, index) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex max-w-xs items-center justify-between border-b border-[#A8AAA6]/15 pb-3 text-sm text-text-secondary transition-colors hover:border-[#E32636]/60 hover:text-[#E32636]"
                >
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-[10px] text-[#E32636]/75">
                      0{index + 1}
                    </span>
                    {item.label}
                  </span>
                  <ArrowUpRight
                    size={14}
                    className="opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                  />
                </Link>
              ))}
            </nav>
          </section>

          {/* Inspiration */}
          <section>
            <h2 className="mt-5 text-xl font-semibold text-text-primary">
              Beat It.
            </h2>

            <div className="mt-6 space-y-4">
              <p className="text-sm italic leading-6 text-text-secondary">
                No one wants to be defeated
              </p>
              <p className="text-sm italic leading-6 text-text-secondary">
                Showing how funky and strong is your fight
              </p>
              <p className="text-sm italic leading-6 text-text-secondary">
                It doesn't matter who's wrong or right
              </p>
              <p className="text-lg font-semibold italic text-[#E32636]">
                Just beat it.
              </p>
            </div>

            <p className="mt-7 font-mono text-[10px] tracking-[0.16em] text-text-muted">
              MICHAEL JACKSON · BEAT IT
            </p>
          </section>

          {/* Message form */}
          <section>
            <h2 className="mt-5 text-xl font-semibold text-text-primary">
              Let's talk.
            </h2>

            <p className="mt-2 text-sm leading-6 text-text-secondary">
              Have something to discuss? Send me a message.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                <label className="block">
                  <span className="sr-only">Your name</span>
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Your name"
                    maxLength={100}
                    autoComplete="name"
                    required
                    className={fieldClass}
                  />
                </label>

                <label className="block">
                  <span className="sr-only">Your email</span>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Email address"
                    maxLength={254}
                    autoComplete="email"
                    required
                    className={fieldClass}
                  />
                </label>
              </div>

              <label className="block">
                <span className="sr-only">Your message</span>
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Write your message..."
                  rows={3}
                  maxLength={5000}
                  required
                  className={`${fieldClass} resize-y`}
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-3 bg-[#E32636] px-5 py-3 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-[#c91f30] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'SENDING...' : 'SEND MESSAGE'}
                  <Send size={13} />
                </button>

                {feedback.message && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={`flex items-center gap-2 text-xs ${
                      feedback.type === 'success'
                        ? 'text-green-500'
                        : 'text-[#E32636]'
                    }`}
                  >
                    {feedback.type === 'success'
                      ? <CheckCircle2 size={14} />
                      : <AlertCircle size={14} />}
                    {feedback.message}
                  </p>
                )}
              </div>
            </form>
          </section>
        </div>

        {/* Social links row */}
        <div className="border-t border-[#A8AAA6]/20 py-7">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5 sm:gap-x-12">
            {socialLinks.map((item) => (
              <a
                key={item.label}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit my ${item.label} profile`}
                title={item.label}
                className="group inline-flex items-center justify-center text-text-muted transition-all duration-200 hover:-translate-y-1 hover:text-[#E32636]"
              >
                {item.icon === 'github' && (
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                    <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.68-3.75-1.32-3.75-1.32-.5-1.3-1.23-1.65-1.23-1.65-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.6 1.21 3.23.93.1-.72.39-1.21.7-1.49-2.47-.28-5.07-1.24-5.07-5.5 0-1.21.43-2.2 1.15-2.97-.12-.28-.5-1.41.11-2.94 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.14 3.05-1.14.61 1.53.23 2.66.11 2.94.72.77 1.15 1.76 1.15 2.97 0 4.27-2.6 5.21-5.08 5.49.4.35.75 1.02.75 2.06v3.09c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/>
                  </svg>
                )}
                {item.icon === 'linkedin' && (
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                    <path d="M20.45 2H3.55C2.69 2 2 2.68 2 3.53v16.94c0 .85.69 1.53 1.55 1.53h16.9c.86 0 1.55-.68 1.55-1.53V3.53c0-.85-.69-1.53-1.55-1.53ZM7.93 18.34H4.96V9h2.97v9.34ZM6.45 7.72a1.72 1.72 0 1 1 0-3.44 1.72 1.72 0 0 1 0 3.44Zm12.03 10.62h-2.97v-4.54c0-1.08-.02-2.47-1.5-2.47-1.5 0-1.73 1.17-1.73 2.39v4.62H9.31V9h2.85v1.28h.04c.4-.74 1.37-1.52 2.82-1.52 3.01 0 3.56 1.98 3.56 4.56v5.02Z"/>
                  </svg>
                )}
                {item.icon === 'instagram' && (
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5"/>
                    <circle cx="12" cy="12" r="4"/>
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>
                  </svg>
                )}
                {item.icon === 'facebook' && (
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                    <path d="M13.4 21v-8.2h2.76l.41-3.2H13.4V7.56c0-.93.26-1.56 1.59-1.56h1.7V3.14A22.5 22.5 0 0 0 14.2 3c-2.47 0-4.16 1.5-4.16 4.27V9.6H7.25v3.2h2.79V21h3.36Z"/>
                  </svg>
                )}
                <span className="text-sm font-medium text-text-secondary transition-colors group-hover:text-text-primary">
                  {item.label}
                </span>
              </a>
            ))}
          </div>
        </div>

        {/* Copyright row */}
        <div className="flex flex-col gap-4 border-t border-[#A8AAA6]/20 py-5 sm:flex-row sm:items-center sm:justify-between">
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
            <ArrowUp
              size={13}
              className="transition-transform group-hover:-translate-y-1"
            />
          </a>
        </div>
      </div>
    </footer>
  )
}

export default Footer
