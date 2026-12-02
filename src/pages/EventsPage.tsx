import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { EventCard } from '../components/EventCard'
import { EventDetailsModal } from '../components/EventDetailsModal'
import { useEventData } from '../context/EventDataContext'
import { useToast } from '../context/ToastContext'
import type { EventItem } from '../types'

type DateFilter = 'all' | 'month' | 'later'

export function EventsPage() {
  const { events, registrations, registerForEvent, loading } = useEventData()
  const { showToast } = useToast()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<DateFilter>('all')
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null)
  const [busy, setBusy] = useState(false)
  const [heroShown, setHeroShown] = useState(false)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setHeroShown(true))
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const registeredIds = useMemo(
    () => new Set(registrations.map((item) => item.event_id)),
    [registrations],
  )

  const visibleEvents = useMemo(() => {
    const now = new Date()
    return events
      .filter((event) => event.status === 'published')
      .filter((event) => new Date(event.ends_at) >= now)
      .filter((event) => {
        const query = search.trim().toLocaleLowerCase('pt-BR')
        if (!query) return true
        return [event.title, event.description, event.location?.name]
          .filter(Boolean)
          .some((value) => value?.toLocaleLowerCase('pt-BR').includes(query))
      })
      .filter((event) => {
        if (filter === 'all') return true
        const eventDate = new Date(event.starts_at)
        const sameMonth =
          eventDate.getMonth() === now.getMonth() &&
          eventDate.getFullYear() === now.getFullYear()
        return filter === 'month' ? sameMonth : !sameMonth
      })
  }, [events, filter, search])

  const handleRegister = async (event: EventItem) => {
    setBusy(true)
    const result = await registerForEvent(event.id)
    setBusy(false)
    if (result.error) showToast(result.error, 'error')
    else {
      showToast('Inscrição confirmada! O evento já está na sua agenda.')
      setSelectedEvent(null)
    }
  }

  return (
    <div className="events-page">
      <section className="explore-hero">
        <div className="hero-orb hero-orb-one" />
        <div className="hero-orb hero-orb-two" />
        <div className={`explore-hero-copy t-stagger ${heroShown ? 'is-shown' : ''}`}>
          <span className="hero-kicker"><Sparkles size={16} /> Viva algo novo</span>
          <h2 className="t-stagger-line t-stagger-line--1">Experiências que conectam pessoas e ideias.</h2>
          <p className="t-stagger-line t-stagger-line--2">Escolha seu próximo evento e reserve seu lugar em poucos segundos.</p>
        </div>
        <div className="hero-stats">
          <div><strong>{events.filter((item) => item.status === 'published').length}</strong><span>eventos disponíveis</span></div>
          <div><strong>{registrations.length}</strong><span>na sua agenda</span></div>
        </div>
      </section>

      <section className="content-section">
        <div className="section-heading-row">
          <div>
            <span className="section-eyebrow">Agenda em destaque</span>
            <h2>Encontre o evento ideal para você</h2>
          </div>
          <div className="search-box">
            <Search size={18} />
            <input
              aria-label="Buscar eventos"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome ou local..."
              value={search}
            />
          </div>
        </div>

        <div className="filter-row">
          <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')} type="button">
            Todos
          </button>
          <button className={filter === 'month' ? 'active' : ''} onClick={() => setFilter('month')} type="button">
            <CalendarDays size={16} /> Este mês
          </button>
          <button className={filter === 'later' ? 'active' : ''} onClick={() => setFilter('later')} type="button">
            <MapPin size={16} /> Próximos
          </button>
          <span>{visibleEvents.length} {visibleEvents.length === 1 ? 'evento encontrado' : 'eventos encontrados'}</span>
        </div>

        {loading ? (
          <div className="event-grid skeleton-grid">
            {[1, 2, 3].map((item) => <div className="event-card skeleton-card" key={item} />)}
          </div>
        ) : visibleEvents.length ? (
          <div className="event-grid">
            {visibleEvents.map((event) => (
              <EventCard
                event={event}
                key={event.id}
                onOpen={setSelectedEvent}
                registered={registeredIds.has(event.id)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            description="Tente outro termo ou ajuste os filtros para encontrar novas experiências."
            icon={Search}
            title="Nenhum evento encontrado"
          />
        )}
      </section>

      <EventDetailsModal
        busy={busy}
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onRegister={handleRegister}
        registered={selectedEvent ? registeredIds.has(selectedEvent.id) : false}
      />
    </div>
  )
}
