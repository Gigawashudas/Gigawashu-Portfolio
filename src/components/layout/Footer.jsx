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

const initialForm = {
  name: '',
  email: '',
  message: '',
}

const fieldClass =
  'w-full border-b border-[#A8AAA6]/30 bg-transparent px-0 py-2.5 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-[#E32636]'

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
      <div className="page-container py-8 sm:py-10">

        {/* Intro */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link
              to="/"
              className="inline-flex items-baseline text-2xl font-extrabold tracking-[0.13em] text-[#A8AAA6] transition-colors hover:text-text-primary"
            >
              GIGAWASHU<span className="text-[#E32636]">.</span>
            </Link>

            <h2 className="mt-4 text-2xl font-semibold leading-tight text-text-primary sm:text-3xl">
              A space for ideas,
              <br />
              <span className="text-[#E32636]">work & progress.</span>
            </h2>

            <p className="mt-3 max-w-lg text-sm leading-6 text-text-secondary">
              Documenting the process of learning, building, exploring and
              moving forward.
            </p>
          </div>

          <span className="self-start border border-[#A8AAA6]/25 px-3 py-2 font-mono text-[10px] tracking-[0.16em] text-text-muted">
            PERSONAL PORTFOLIO
          </span>
        </div>

        {/* Main Footer Content */}
        <div className="mt-8 grid gap-9 border-t border-[#A8AAA6]/20 pt-7 sm:grid-cols-2 lg:grid-cols-[0.9fr_0.75fr_1.35fr] lg:gap-12">

          {/* Navigation */}
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#A8AAA6]">
              01 / EXPLORE
            </p>

            <nav className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4">
              {navigation.map((item, index) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex items-center justify-between gap-2 text-sm text-text-secondary transition-colors hover:text-[#E32636]"
                >
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-[#E32636]/75">
                      0{index + 1}
                    </span>
                    {item.label}
                  </span>
                  <ArrowUpRight
                    size={13}
                    className="shrink-0 opacity-0 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                  />
                </Link>
              ))}
            </nav>
          </div>

          {/* Connect */}
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#A8AAA6]">
              02 / CONNECT
            </p>

            <h3 className="mt-5 text-lg font-semibold text-text-primary">
              Find a way to connect.
            </h3>

            <p className="mt-2 text-sm leading-6 text-text-secondary">
              Have a question, an opportunity or something worth discussing?
            </p>

            <Link
              to="/contact"
              className="group mt-5 inline-flex items-center gap-2 border-b border-[#E32636]/50 pb-1.5 text-sm font-medium text-text-primary transition-colors hover:text-[#E32636]"
            >
              Contact page
              <ArrowUpRight
                size={14}
                className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          </div>

          {/* Contact Form */}
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#A8AAA6]">
              03 / MESSAGE
            </p>

            <h3 className="mt-5 text-lg font-semibold text-text-primary">
              Let's talk.
            </h3>

            <p className="mt-2 text-sm text-text-secondary">
              Send a message directly through this form.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div className="grid gap-4 sm:grid-cols-2">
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
                  rows={2}
                  maxLength={5000}
                  required
                  className={`${fieldClass} resize-y`}
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 bg-[#E32636] px-4 py-2.5 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-[#c91f30] disabled:cursor-not-allowed disabled:opacity-60"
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
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 flex flex-col gap-3 border-t border-[#A8AAA6]/20 pt-5 sm:flex-row sm:items-center sm:justify-between">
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
