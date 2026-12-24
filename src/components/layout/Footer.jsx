import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ArrowUp, Send, CheckCircle2, AlertCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const navigation = [
  { label: 'Home', to: '/' },
  { label: 'Journey', to: '/journey' },
  { label: 'Projects', to: '/projects' },
  { label: 'Academic Events', to: '/academic-events' },
  { label: 'About', to: '/about' },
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
      setFeedback({ type: 'error', message: 'One or more fields exceed the allowed length.' })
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
      <div className="page-container py-10 sm:py-12 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.25fr_0.7fr] lg:gap-12">

          {/* Brand */}
          <div className="max-w-sm">
            <Link
              to="/"
              className="inline-flex items-baseline font-heading text-2xl font-extrabold tracking-[0.13em] text-text-primary transition-colors hover:text-[#A8AAA6]"
            >
              GIGAWASHU<span className="text-[#E32636]">.</span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-7 text-text-secondary">
              A record of ideas explored, knowledge pursued, work created, and
              the journey of continuous growth.
            </p>

            <Link
              to="/contact"
              className="mt-6 inline-flex items-center gap-2 border-b border-[#E32636]/60 pb-1.5 text-sm font-medium text-text-primary transition-colors hover:text-[#E32636]"
            >
              Start a conversation <ArrowUpRight size={15} />
            </Link>
          </div>

          {/* Contact form */}
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#A8AAA6]">
              GET IN TOUCH
            </p>

            <h2 className="mt-3 text-xl font-semibold text-text-primary">
              Let's start a conversation.
            </h2>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
                  rows={3}
                  maxLength={5000}
                  required
                  className={`${fieldClass} resize-y`}
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 bg-[#E32636] px-5 py-3 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-[#c91f30] disabled:cursor-not-allowed disabled:opacity-60"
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

          {/* Navigation */}
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-1 lg:gap-7">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#A8AAA6]">
                EXPLORE
              </p>

              <nav className="mt-5 flex flex-col items-start gap-3">
                {navigation.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="text-sm text-text-secondary transition-colors hover:text-[#E32636]"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#A8AAA6]">
                CONNECT
              </p>

              <Link
                to="/contact"
                className="mt-5 inline-flex items-center gap-2 text-sm text-text-secondary transition-colors hover:text-[#E32636]"
              >
                Contact <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col gap-4 border-t border-[#A8AAA6]/20 pt-5 sm:flex-row sm:items-center sm:justify-between">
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
            <span className="transition-transform group-hover:-translate-y-1">
              <ArrowUp size={13} />
            </span>
          </a>
        </div>
      </div>
    </footer>
  )
}

export default Footer
