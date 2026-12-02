import { useMemo, useState, type FormEvent } from 'react'
import {
  Building2,
  MapPin,
  Plus,
  Search,
  Users,
} from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'
import { useEventData } from '../context/EventDataContext'
import { useToast } from '../context/ToastContext'
import { fullAddress } from '../lib/format'
import type { LocationInput } from '../types'

export function AdminLocationsPage() {
  const { locations, events, createLocation, loading } = useEventData()
  const { showToast } = useToast()
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const visibleLocations = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR')
    if (!query) return locations
    return locations.filter((location) =>
      [location.name, location.city, location.neighborhood]
        .some((value) => value.toLocaleLowerCase('pt-BR').includes(query)),
    )
  }, [locations, search])

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    const data = new FormData(event.currentTarget)
    const input: LocationInput = {
      name: String(data.get('name')),
      description: String(data.get('description')),
      street: String(data.get('street')),
      number: String(data.get('number')),
      neighborhood: String(data.get('neighborhood')),
      city: String(data.get('city')),
      state: String(data.get('state')),
      postal_code: String(data.get('postal_code')),
      capacity: Number(data.get('capacity')),
    }
    const result = await createLocation(input)
    setBusy(false)
    if (result.error) showToast(result.error, 'error')
    else {
      showToast('Local cadastrado com sucesso.')
      event.currentTarget.reset()
      setCreateOpen(false)
    }
  }

  return (
    <div className="admin-page">
      <section className="locations-hero">
        <div>
          <span className="section-eyebrow">Estrutura</span>
          <h2>Espaços prontos para receber grandes momentos</h2>
          <p>Gerencie a capacidade e o endereço dos locais utilizados na programação.</p>
        </div>
        <div className="locations-total"><span><Building2 size={24} /></span><div><strong>{locations.length}</strong><small>locais cadastrados</small></div></div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-header">
          <div><span className="section-eyebrow">Locais disponíveis</span><h2>Catálogo de espaços</h2><p>Use estes locais ao criar novos eventos.</p></div>
          <button className="button button-primary" onClick={() => setCreateOpen(true)} type="button"><Plus size={18} /> Novo local</button>
        </div>
        <div className="admin-toolbar">
          <label className="search-box admin-search"><Search size={18} /><input onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome ou cidade..." value={search} /></label>
        </div>

        {loading ? (
          <div className="location-grid"><div className="location-card skeleton-card" /></div>
        ) : visibleLocations.length ? (
          <div className="location-grid">
            {visibleLocations.map((location) => {
              const scheduledEvents = events.filter((event) => event.location_id === location.id).length
              return (
                <article className="location-card" key={location.id}>
                  <div className="location-card-top">
                    <span className="location-icon"><Building2 size={24} /></span>
                    <span className={`availability-badge ${location.is_active ? 'available' : 'unavailable'}`}>{location.is_active ? 'Disponível' : 'Inativo'}</span>
                  </div>
                  <h3>{location.name}</h3>
                  <p>{location.description || 'Espaço disponível para realização de eventos.'}</p>
                  <div className="location-info"><span><MapPin size={16} /> {fullAddress(location)}</span><span><Users size={16} /> Capacidade para {location.capacity} pessoas</span></div>
                  <footer><span>{scheduledEvents} {scheduledEvents === 1 ? 'evento agendado' : 'eventos agendados'}</span><button className="text-button" type="button">Ver detalhes</button></footer>
                </article>
              )
            })}
          </div>
        ) : (
          <EmptyState description="Cadastre um espaço para começar a organizar eventos." icon={Building2} title="Nenhum local encontrado" />
        )}
      </section>

      <Modal description="Cadastre o endereço e a capacidade máxima do espaço." onClose={() => setCreateOpen(false)} open={createOpen} size="large" title="Adicionar novo local">
        <form className="form-grid" onSubmit={handleCreate}>
          <label className="form-field">Nome do local<input name="name" placeholder="Ex.: Auditório Central" required /></label>
          <label className="form-field">Capacidade<input min="1" name="capacity" placeholder="Ex.: 200" required type="number" /></label>
          <label className="form-field form-field-full">Descrição<textarea name="description" placeholder="Estrutura e diferenciais do espaço..." rows={3} /></label>
          <label className="form-field form-field-wide">Rua / Avenida<input name="street" placeholder="Avenida Central" required /></label>
          <label className="form-field form-field-narrow">Número<input name="number" placeholder="100" /></label>
          <label className="form-field">Bairro<input name="neighborhood" placeholder="Centro" required /></label>
          <label className="form-field">CEP<input name="postal_code" placeholder="77800-000" /></label>
          <label className="form-field">Cidade<input defaultValue="Araguaína" name="city" required /></label>
          <label className="form-field">Estado<input defaultValue="TO" maxLength={50} name="state" required /></label>
          <div className="modal-actions form-field-full"><button className="button button-secondary" onClick={() => setCreateOpen(false)} type="button">Cancelar</button><button className="button button-primary" disabled={busy} type="submit"><Building2 size={18} /> {busy ? 'Salvando...' : 'Salvar local'}</button></div>
        </form>
      </Modal>
    </div>
  )
}
