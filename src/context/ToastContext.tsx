import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { CheckCircle2, X, XCircle } from 'lucide-react'
import { getMotionDuration } from '../hooks/useTransitionPresence'

type ToastType = 'success' | 'error'

interface Toast {
  id: number
  message: string
  type: ToastType
  closing: boolean
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined)

function ToastItem({
  dismiss,
  toast,
}: {
  dismiss: (id: number) => void
  toast: Toast
}) {
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setEntered(true), 20)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div
      className={`toast t-toast toast-${toast.type} ${entered && !toast.closing ? 'is-open' : ''}`}
    >
      {toast.type === 'success' ? (
        <CheckCircle2 size={20} />
      ) : (
        <XCircle size={20} />
      )}
      <span>{toast.message}</span>
      <button
        aria-label="Fechar aviso"
        onClick={() => dismiss(toast.id)}
        type="button"
      >
        <X size={17} />
      </button>
    </div>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const closingIds = useRef(new Set<number>())

  const dismissToast = useCallback((id: number) => {
    if (closingIds.current.has(id)) return

    closingIds.current.add(id)
    setToasts((current) => current.map((toast) => (
      toast.id === id ? { ...toast, closing: true } : toast
    )))
    window.setTimeout(() => {
      closingIds.current.delete(id)
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, getMotionDuration('--toast-close', 250))
  }, [])

  const showToast = useCallback(
    (message: string, type: ToastType = 'success') => {
      const id = Date.now()
      setToasts((current) => [...current, { closing: false, id, message, type }])
      window.setTimeout(() => dismissToast(id), 6000)
    },
    [dismissToast],
  )

  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" aria-live="polite">
        {toasts.map((toast) => (
          <ToastItem dismiss={dismissToast} key={toast.id} toast={toast} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
