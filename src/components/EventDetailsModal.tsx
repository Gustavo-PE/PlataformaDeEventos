import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Ticket,
  Users,
} from 'lucide-react'
import { formatDate, formatTime, fullAddress } from '../lib/format'
import type { EventItem } from '../types'
import { Modal } from './Modal'

interface EventDetailsModalProps {
  event: EventItem | null
  registered: boolean
  busy: boolean
  onClose: () => void
  onRegister: (event: EventItem) => void
}

export function EventDetailsModal({
  event,
  registered,
  busy,
  onClose,
  onRegister,
}: EventDetailsModalProps) {
  return (
    <Modal
      description="Confira todas as informações antes de confirmar sua participação."
      onClose={onClose}
      open={Boolean(event)}
      size="large"
      title="Detalhes do evento"
    >
      {event && (
        <div className="event-details">
          <div className="event-details-hero">
            <span className="details-kicker">Experiência em destaque</span>
            <h3>{event.title}</h3>
            <p>{event.description}</p>
          </div>
          <div className="details-info-grid">
            <div className="details-info-item">
              <span><CalendarDays size={20} /></span>
              <div>
                <small>Data</small>
                <strong>{formatDate(event.starts_at)}</strong>
              </div>
            </div>
            <div className="details-info-item">
              <span><Clock3 size={20} /></span>
              <div>
                <small>Horário</small>
                <strong>
                  {formatTime(event.starts_at)} às {formatTime(event.ends_at)}
                </strong>
              </div>
            </div>
            <div className="details-info-item">
              <span><MapPin size={20} /></span>
              <div>
                <small>Local</small>
                <strong>{event.location?.name ?? 'A definir'}</strong>
              </div>
            </div>
            <div className="details-info-item">
              <span><Users size={20} /></span>
              <div>
                <small>Capacidade</small>
                <strong>
                  {event.capacity ?? event.location?.capacity ?? '—'} participantes
                </strong>
              </div>
            </div>
          </div>
          <div className="details-address">
            <MapPin size={18} />
            <div>
              <strong>Como chegar</strong>
              <p>{fullAddress(event.location)}</p>
            </div>
          </div>
          <div className="modal-actions details-actions">
            <button className="button button-secondary" onClick={onClose} type="button">
              Voltar
            </button>
            <button
              className="button button-primary"
              disabled={registered || busy}
              onClick={() => onRegister(event)}
              type="button"
            >
              {registered ? (
                <><CheckCircle2 size={18} /> Você já está inscrito</>
              ) : (
                <><Ticket size={18} /> {busy ? 'Confirmando...' : 'Quero participar'}</>
              )}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}
