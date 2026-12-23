import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { CheckCircle2, AlertCircle, X } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timerRef = useRef(null)

  const dismissToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setToast(null)
  }, [])

  const showToast = useCallback((type, message) => {
    if (timerRef.current) clearTimeout(timerRef.current)

    setToast({ type, message, id: Date.now() })

    timerRef.current = setTimeout(() => {
      setToast(null)
      timerRef.current = null
    }, 3000)
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {toast && (
        <div
          key={toast.id}
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className="fixed right-4 top-5 z-[100] w-[calc(100%-2rem)] max-w-sm animate-in slide-in-from-top-3 fade-in duration-200"
        >
          <div className="flex items-center gap-3 border border-neutral-700 bg-[#151818] p-4 shadow-2xl shadow-black/40">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              toast.type === 'error' ? 'bg-red-950/70' : 'bg-emerald-950/70'
            }`}>
              {toast.type === 'error'
                ? <AlertCircle size={20} className="text-red-400" />
                : <CheckCircle2 size={20} className="text-emerald-400" />}
            </div>

            <p className="min-w-0 flex-1 text-sm font-medium text-neutral-100">
              {toast.message}
            </p>

            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="shrink-0 text-neutral-500 transition hover:text-white"
            >
              <X size={17} />
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useToast must be used inside ToastProvider.')
  }

  return context
}
