import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  MapPin,
  MoreHorizontal,
  Plus,
  Search,
  Users,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'
import { StatusBadge } from '../components/StatusBadge'
import { useEventData } from '../context/EventDataContext'
import { useToast } from '../context/ToastContext'
import { formatDate, formatTime } from '../lib/format'
import type { EventInput, EventStatus } from '../types'

export function AdminEventsPage() {
  const { events, locations, createEvent, updateEventStatus, loading } = useEventData()
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [createOpen, setCreateOpen] = useState(searchParams.get('novo') === '1')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | EventStatus>('all')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (searchParams.get('novo') === '1') setCreateOpen(true)
  }, [searchParams])

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR')
    return events.filter((event) => {
      const matchesSearch =
        !query ||
        event.title.toLocaleLowerCase('pt-BR').includes(query) ||
        event.location?.name.toLocaleLowerCase('pt-BR').includes(query)
      const matchesStatus = status === 'all' || event.status === status
      return matchesSearch && matchesStatus
    })
  }, [events, search, status])

  const closeCreate = () => {
    setCreateOpen(false)
    if (searchParams.has('novo')) {
      const next = new URLSearchParams(searchParams)
      next.delete('novo')
      setSearchParams(next, { replace: true })
    }
  }

  const handleCreate = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault()
    setBusy(true)
    const data = new FormData(formEvent.currentTarget)
    const capacityValue = String(data.get('capacity') ?? '').trim()
    const input: EventInput = {
      title: String(data.get('title')),
      description: String(data.get('description')),
      location_id: String(data.get('location_id')),
      starts_at: new Date(String(data.get('starts_at'))).toISOString(),
      ends_at: new Date(String(data.get('ends_at'))).toISOString(),
      capacity: capacityValue ? Number(capacityValue) : null,
      status: String(data.get('status')) as EventStatus,
    }
    const result = await createEvent(input)
    setBusy(false)
    if (result.error) showToast(result.error, 'error')
    else {
      showToast('Evento criado com sucesso.')
      formEvent.currentTarget.reset()
      closeCreate()
    }
  }

  const changeStatus = async (eventId: string, nextStatus: EventStatus) => {
    const result = await updateEventStatus(eventId, nextStatus)
    if (result.error) showToast(result.error, 'error')
    else showToast('Status do evento atualizado.')
  }

  const publishedCount = events.filter((event) => event.status === 'published').length
  const draftCount = events.filter((event) => event.status === 'draft').length

  return (
    <div className="admin-page">
      <div className="admin-stat-grid">
        <div className="admin-stat-card">
          <span className="stat-icon stat-icon-blue"><CalendarClock size={21} /></span>
          <div><small>Total de eventos</small><strong>{events.length}</strong></div>
          <span className="stat-caption">cadastrados</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-icon stat-icon-green"><CheckCircle2 size={21} /></span>
          <div><small>Publicados</small><strong>{publishedCount}</strong></div>
          <span className="stat-caption">visíveis aos clientes</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-icon stat-icon-amber"><CalendarPlus size={21} /></span>
          <div><small>Rascunhos</small><strong>{draftCount}</strong></div>
          <span className="stat-caption">aguardando publicação</span>
        </div>
      </div>

      <section className="admin-panel">
        <div className="admin-panel-header">
          <div>
            <span className="section-eyebrow">Programação</span>
            <h2>Todos os eventos</h2>
            <p>Cadastre, publique e acompanhe a programação da plataforma.</p>
          </div>
          <button className="button button-primary" onClick={() => setCreateOpen(true)} type="button">
            <Plus size={18} /> Novo evento
          </button>
        </div>
        <div className="admin-toolbar">
          <label className="search-box admin-search">
            <Search size={18} />
            <input onChange={(event) => setSearch(event.target.value)} placeholder="Buscar evento..." value={search} />
          </label>
          <select aria-label="Filtrar por status" onChange={(event) => setStatus(event.target.value as 'all' | EventStatus)} value={status}>
            <option value="all">Todos os status</option>
            <option value="published">Publicados</option>
            <option value="draft">Rascunhos</option>
            <option value="cancelled">Cancelados</option>
            <option value="completed">Concluídos</option>
          </select>
        </div>

        {loading ? (
          <div className="table-skeleton skeleton-card" />
        ) : filteredEvents.length ? (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead><tr><th>Evento</th><th>Data e horário</th><th>Local</th><th>Capacidade</th><th>Status</th><th><span className="sr-only">Ações</span></th></tr></thead>
              <tbody>
                {filteredEvents.map((event) => (
                  <tr key={event.id}>
                    <td><div className="table-event-title"><span>{event.title.slice(0, 1)}</span><div><strong>{event.title}</strong><small>ID {event.id.slice(0, 8)}</small></div></div></td>
                    <td><div className="table-two-lines"><strong>{formatDate(event.starts_at)}</strong><small><Clock3 size={14} /> {formatTime(event.starts_at)} – {formatTime(event.ends_at)}</small></div></td>
                    <td><div className="table-two-lines"><strong>{event.location?.name ?? 'A definir'}</strong><small><MapPin size={14} /> {event.location?.city ?? '—'}</small></div></td>
                    <td><span className="table-capacity"><Users size={16} /> {event.capacity ?? event.location?.capacity ?? '—'}</span></td>
                    <td><StatusBadge status={event.status} /></td>
                    <td>
                      <div className="table-actions">
                        {event.status === 'draft' && <button className="small-action" onClick={() => changeStatus(event.id, 'published')} type="button">Publicar</button>}
                        {event.status === 'published' && <button className="small-action small-action-danger" onClick={() => changeStatus(event.id, 'cancelled')} type="button">Cancelar</button>}
                        <button aria-label="Mais opções" className="icon-button" type="button"><MoreHorizontal size={19} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState description="Tente alterar os filtros ou cadastre um novo evento." icon={CalendarClock} title="Nenhum evento encontrado" />
        )}
      </section>

      <Modal description="Preencha os dados básicos. Você poderá evoluir essas informações depois." onClose={closeCreate} open={createOpen} size="large" title="Criar novo evento">
        <form className="form-grid" onSubmit={handleCreate}>
          <label className="form-field form-field-full">Nome do evento<input name="title" placeholder="Ex.: Conferência de Tecnologia 2027" required /></label>
          <label className="form-field form-field-full">Descrição<textarea name="description" placeholder="Conte o que torna esse evento especial..." required rows={4} /></label>
          <label className="form-field form-field-full">Local<select name="location_id" required defaultValue=""><option disabled value="">Selecione um local</option>{locations.filter((location) => location.is_active).map((location) => <option key={location.id} value={location.id}>{location.name} · capacidade {location.capacity}</option>)}</select></label>
          <label className="form-field">Início<input name="starts_at" required type="datetime-local" /></label>
          <label className="form-field">Término<input name="ends_at" required type="datetime-local" /></label>
          <label className="form-field">Limite de participantes <small>(opcional)</small><input min="1" name="capacity" placeholder="Usa a capacidade do local" type="number" /></label>
          <label className="form-field">Status inicial<select name="status" defaultValue="draft"><option value="draft">Salvar como rascunho</option><option value="published">Publicar agora</option></select></label>
          <div className="modal-actions form-field-full">
            <button className="button button-secondary" onClick={closeCreate} type="button">Cancelar</button>
            <button className="button button-primary" disabled={busy || !locations.length} type="submit"><CalendarPlus size={18} /> {busy ? 'Criando...' : 'Criar evento'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
