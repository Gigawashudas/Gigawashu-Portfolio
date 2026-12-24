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

const socialLinks = []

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
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#A8AAA6]">
              01 / LINKS
            </p>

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
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#A8AAA6]">
              02 / INSPIRATION
            </p>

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
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#A8AAA6]">
              03 / MESSAGE
            </p>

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
        <div className="border-t border-[#A8AAA6]/20 py-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#A8AAA6]">
                SOCIAL LINKS
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Find me online.
              </p>
            </div>

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-x-8 gap-y-4">
                {socialLinks.map((item) => (
                  <a
                    key={item.label}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2 text-sm text-text-secondary transition-colors hover:text-[#E32636]"
                  >
                    {item.label}
                    <ArrowUpRight
                      size={13}
                      className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </a>
                ))}
              </div>
            )}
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
