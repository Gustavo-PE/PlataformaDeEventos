import { useState } from 'react'
import {
  CalendarDays,
  CalendarPlus,
  Clock3,
  MapPin,
  TicketCheck,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'
import { useEventData } from '../context/EventDataContext'
import { useToast } from '../context/ToastContext'
import { formatDate, formatTime, fullAddress } from '../lib/format'
import type { Registration } from '../types'

export function MyEventsPage() {
  const { registrations, cancelRegistration, loading } = useEventData()
  const { showToast } = useToast()
  const [toCancel, setToCancel] = useState<Registration | null>(null)
  const [busy, setBusy] = useState(false)

  const handleCancel = async () => {
    if (!toCancel) return
    setBusy(true)
    const result = await cancelRegistration(toCancel.event_id)
    setBusy(false)
    if (result.error) showToast(result.error, 'error')
    else {
      showToast('Inscrição cancelada com sucesso.')
      setToCancel(null)
    }
  }

  return (
    <div className="my-events-page">
      <section className="page-summary-card">
        <div>
          <span className="summary-icon"><TicketCheck size={23} /></span>
          <div>
            <span className="section-eyebrow">Sua programação</span>
            <h2>Tudo pronto para os próximos encontros</h2>
            <p>Acompanhe horários, locais e detalhes dos eventos em que você confirmou presença.</p>
          </div>
        </div>
        <div className="summary-count"><strong>{registrations.length}</strong><span>{registrations.length === 1 ? 'inscrição ativa' : 'inscrições ativas'}</span></div>
      </section>

      <div className="section-heading-row compact-heading">
        <div>
          <span className="section-eyebrow">Próximos compromissos</span>
          <h2>Minha agenda</h2>
        </div>
        <Link className="button button-secondary" to="/eventos">
          <CalendarPlus size={18} /> Encontrar eventos
        </Link>
      </div>

      {loading ? (
        <div className="schedule-list"><div className="schedule-card skeleton-card" /></div>
      ) : registrations.length ? (
        <div className="schedule-list">
          {registrations.map((registration) => {
            const event = registration.event
            if (!event) return null
            return (
              <article className="schedule-card" key={registration.event_id}>
                <div className="schedule-date">
                  <span>{new Date(event.starts_at).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>
                  <strong>{new Date(event.starts_at).getDate().toString().padStart(2, '0')}</strong>
                  <small>{new Date(event.starts_at).getFullYear()}</small>
                </div>
                <div className="schedule-main">
                  <span className="confirmed-label"><TicketCheck size={15} /> Presença confirmada</span>
                  <h3>{event.title}</h3>
                  <div className="schedule-meta">
                    <span><CalendarDays size={16} /> {formatDate(event.starts_at)}</span>
                    <span><Clock3 size={16} /> {formatTime(event.starts_at)} às {formatTime(event.ends_at)}</span>
                    <span><MapPin size={16} /> {event.location?.name}</span>
                  </div>
                  <p className="schedule-address">{fullAddress(event.location)}</p>
                </div>
                <div className="schedule-actions">
                  <button className="button button-ghost-danger" onClick={() => setToCancel(registration)} type="button">
                    <XCircle size={17} /> Cancelar inscrição
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          action={<Link className="button button-primary" to="/eventos">Explorar eventos</Link>}
          description="Explore a agenda e confirme presença nos eventos que combinam com você."
          icon={CalendarDays}
          title="Sua agenda ainda está vazia"
        />
      )}

      <Modal onClose={() => setToCancel(null)} open={Boolean(toCancel)} title="Cancelar inscrição?">
        <div className="confirmation-copy">
          <span className="confirmation-icon"><XCircle size={27} /></span>
          <p>
            Você está cancelando sua participação em <strong>{toCancel?.event?.title}</strong>.
            Se houver vagas depois, será possível se inscrever novamente.
          </p>
        </div>
        <div className="modal-actions">
          <button className="button button-secondary" onClick={() => setToCancel(null)} type="button">Manter inscrição</button>
          <button className="button button-danger" disabled={busy} onClick={handleCancel} type="button">
            {busy ? 'Cancelando...' : 'Sim, cancelar'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
