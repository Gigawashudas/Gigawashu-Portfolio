import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

export default function AdminGuard() {
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let active = true

    async function verifyAdmin() {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        if (active) setStatus('unauthorized')
        return
      }

      const { data, error } = await supabase.rpc('is_admin')

      if (!active) return

      if (error || !data) {
        await supabase.auth.signOut()
        setStatus('unauthorized')
        return
      }

      setStatus('authorized')
    }

    verifyAdmin()

    return () => {
      active = false
    }
  }, [])

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090A0A] text-sm text-neutral-400">
        Verifying administrator access...
      </div>
    )
  }

  if (status === 'unauthorized') {
    return <Navigate to="/admin/login" replace />
  }

  return <Outlet />
}
