import {
  CalendarDays,
  Clock3,
  MapPin,
  Sparkles,
  TicketCheck,
  Users,
} from 'lucide-react'
import { formatDate, formatTime } from '../lib/format'
import type { EventItem } from '../types'

interface EventCardProps {
  event: EventItem
  registered?: boolean
  onOpen: (event: EventItem) => void
}

function eventVisual(event: EventItem) {
  const title = event.title.toLocaleLowerCase('pt-BR')
  if (title.includes('festival') || title.includes('arte')) return 'coral'
  if (title.includes('workshop') || title.includes('react')) return 'violet'
  if (title.includes('carreira')) return 'amber'
  return 'blue'
}

export function EventCard({ event, registered, onOpen }: EventCardProps) {
  const date = new Date(event.starts_at)
  const variant = eventVisual(event)

  return (
    <article className="event-card">
      <div className={`event-visual visual-${variant}`}>
        <div className="visual-orb visual-orb-one" />
        <div className="visual-orb visual-orb-two" />
        <span className="visual-icon">
          <Sparkles size={34} />
        </span>
        <div className="event-date-tile">
          <strong>{date.getDate().toString().padStart(2, '0')}</strong>
          <span>
            {date
              .toLocaleDateString('pt-BR', { month: 'short' })
              .replace('.', '')}
          </span>
        </div>
        {registered && (
          <span className="registered-chip">
            <TicketCheck size={15} /> Inscrito
          </span>
        )}
      </div>
      <div className="event-card-body">
        <div className="event-card-meta">
          <span>
            <CalendarDays size={15} /> {formatDate(event.starts_at)}
          </span>
          <span>
            <Clock3 size={15} /> {formatTime(event.starts_at)}
          </span>
        </div>
        <h3>{event.title}</h3>
        <p className="event-location">
          <MapPin size={16} />
          <span>{event.location?.name ?? 'Local a definir'}</span>
        </p>
        <div className="event-card-footer">
          <span className="capacity-label">
            <Users size={16} /> até {event.capacity ?? event.location?.capacity ?? '—'}
          </span>
          <button className="text-button" onClick={() => onOpen(event)} type="button">
            Ver detalhes
          </button>
        </div>
      </div>
    </article>
  )
}
