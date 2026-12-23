import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (loginError) throw loginError

      const { data: isAdmin, error: adminError } =
        await supabase.rpc('is_admin')

      if (adminError || !isAdmin) {
        await supabase.auth.signOut()
        throw new Error('You are not authorized to access this panel.')
      }

      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090A0A] px-6 text-white">
      <div className="w-full max-w-md">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-red-500">
          Private workspace
        </p>

        <h1 className="text-3xl font-semibold tracking-tight">
          Admin Sign In
        </h1>

        <p className="mt-3 text-sm text-neutral-400">
          Sign in to manage your career journal.
        </p>

        <form onSubmit={handleSubmit} className="mt-10 space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm text-neutral-300">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded border border-neutral-800 bg-[#141616] px-4 py-3 text-sm outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm text-neutral-300">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded border border-neutral-800 bg-[#141616] px-4 py-3 text-sm outline-none focus:border-red-500"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 px-4 py-3 text-sm font-semibold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-8 text-xs text-neutral-600">
          Restricted access · Authorized administrator only
        </p>
      </div>
    </main>
  )
}
