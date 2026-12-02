import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useTransitionPresence } from '../hooks/useTransitionPresence'

interface ModalProps {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  size?: 'default' | 'large'
}

export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  size = 'default',
}: ModalProps) {
  const transition = useTransitionPresence(open, '--modal-close-dur', 150)
  const contentRef = useRef({ children, description, title })

  if (open) contentRef.current = { children, description, title }

  useEffect(() => {
    if (!transition.present) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) onClose()
    }
    document.addEventListener('keydown', handleKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = ''
    }
  }, [onClose, open, transition.present])

  if (!transition.present) return null

  const modalContent = contentRef.current
  const phaseClass = transition.phase === 'open' ? 'is-open' :
    transition.phase === 'closing' ? 'is-closing' : ''

  return (
    <div
      className={`modal-backdrop ${phaseClass}`}
      onMouseDown={open ? onClose : undefined}
      role="presentation"
    >
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className={`modal-card t-modal ${phaseClass} ${size === 'large' ? 'modal-large' : ''}`}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="modal-header">
          <div>
            <h2 id="modal-title">{modalContent.title}</h2>
            {modalContent.description && <p>{modalContent.description}</p>}
          </div>
          <button
            aria-label="Fechar janela"
            className="icon-button"
            onClick={open ? onClose : undefined}
            tabIndex={open ? 0 : -1}
            type="button"
          >
            <X size={20} />
          </button>
        </header>
        <div className="modal-content">{modalContent.children}</div>
      </section>
    </div>
  )
}
