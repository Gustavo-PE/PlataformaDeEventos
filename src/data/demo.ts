import type { EventItem, Location, Profile, Registration } from '../types'

const fromNow = (days: number, hour: number, durationHours = 3) => {
  const start = new Date()
  start.setDate(start.getDate() + days)
  start.setHours(hour, 0, 0, 0)
  const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000)
  return { starts_at: start.toISOString(), ends_at: end.toISOString() }
}

export const demoProfile: Profile = {
  id: 'demo-user',
  full_name: 'Marina Oliveira',
  phone: '(63) 99999-1234',
  role: 'admin',
}

export const demoLocations: Location[] = [
  {
    id: 'location-auditorium',
    name: 'Auditório Principal',
    description: 'Auditório com palco, projetor e estrutura audiovisual completa.',
    street: 'Avenida Central',
    number: '100',
    complement: null,
    neighborhood: 'Centro',
    city: 'Araguaína',
    state: 'TO',
    postal_code: '77800-000',
    capacity: 200,
    is_active: true,
  },
  {
    id: 'location-multiuse',
    name: 'Sala Multiuso',
    description: 'Ambiente flexível para oficinas, workshops e encontros menores.',
    street: 'Avenida Central',
    number: '100',
    complement: 'Bloco B',
    neighborhood: 'Centro',
    city: 'Araguaína',
    state: 'TO',
    postal_code: '77800-000',
    capacity: 40,
    is_active: true,
  },
  {
    id: 'location-garden',
    name: 'Jardim das Artes',
    description: 'Espaço aberto para experiências culturais e gastronômicas.',
    street: 'Rua das Palmeiras',
    number: '45',
    complement: null,
    neighborhood: 'Jardim América',
    city: 'Araguaína',
    state: 'TO',
    postal_code: '77815-120',
    capacity: 120,
    is_active: true,
  },
]

const dates = [
  fromNow(4, 19, 2),
  fromNow(8, 9, 7),
  fromNow(15, 18, 4),
  fromNow(23, 14, 3),
  fromNow(31, 8, 8),
  fromNow(45, 19, 3),
]

export const demoEvents: EventItem[] = [
  {
    id: 'event-1',
    title: 'Noite de Ideias: Tecnologia que Transforma',
    description:
      'Uma noite de conversas inspiradoras com profissionais que estão usando tecnologia para transformar educação, negócios e comunidades.',
    location_id: demoLocations[0].id,
    ...dates[0],
    capacity: 180,
    status: 'published',
    image_url: null,
    created_by: demoProfile.id,
    location: demoLocations[0],
  },
  {
    id: 'event-2',
    title: 'Workshop de UX: Produtos que as Pessoas Amam',
    description:
      'Um workshop prático para aprender pesquisa, prototipação e testes de usabilidade com desafios reais.',
    location_id: demoLocations[1].id,
    ...dates[1],
    capacity: 36,
    status: 'published',
    image_url: null,
    created_by: demoProfile.id,
    location: demoLocations[1],
  },
  {
    id: 'event-3',
    title: 'Festival Sabores do Tocantins',
    description:
      'Gastronomia, música e cultura regional reunidas em uma experiência para toda a família.',
    location_id: demoLocations[2].id,
    ...dates[2],
    capacity: 100,
    status: 'published',
    image_url: null,
    created_by: demoProfile.id,
    location: demoLocations[2],
  },
  {
    id: 'event-4',
    title: 'Carreiras em Movimento',
    description:
      'Painéis, orientação profissional e networking para quem quer dar o próximo passo na carreira.',
    location_id: demoLocations[0].id,
    ...dates[3],
    capacity: 150,
    status: 'published',
    image_url: null,
    created_by: demoProfile.id,
    location: demoLocations[0],
  },
  {
    id: 'event-5',
    title: 'Imersão React: do Componente ao Produto',
    description:
      'Um dia inteiro de prática para transformar componentes React em experiências rápidas e acessíveis.',
    location_id: demoLocations[1].id,
    ...dates[4],
    capacity: 40,
    status: 'draft',
    image_url: null,
    created_by: demoProfile.id,
    location: demoLocations[1],
  },
  {
    id: 'event-6',
    title: 'Encontro Criativo: Arte & Cidade',
    description:
      'Artistas e comunidade discutem novas formas de ocupar e ressignificar os espaços urbanos.',
    location_id: demoLocations[2].id,
    ...dates[5],
    capacity: 90,
    status: 'published',
    image_url: null,
    created_by: demoProfile.id,
    location: demoLocations[2],
  },
]

export const demoRegistrations: Registration[] = [
  {
    user_id: demoProfile.id,
    event_id: demoEvents[0].id,
    status: 'registered',
    registered_at: new Date().toISOString(),
    cancelled_at: null,
    event: demoEvents[0],
  },
  {
    user_id: demoProfile.id,
    event_id: demoEvents[2].id,
    status: 'registered',
    registered_at: new Date().toISOString(),
    cancelled_at: null,
    event: demoEvents[2],
  },
]
