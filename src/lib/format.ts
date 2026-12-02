export function formatDate(date: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(new Date(date))
}

export function formatTime(date: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export function formatDateRange(startsAt: string, endsAt: string) {
  const start = new Date(startsAt)
  const end = new Date(endsAt)
  const sameDay = start.toDateString() === end.toDateString()

  if (sameDay) {
    return `${formatDate(startsAt)} · ${formatTime(startsAt)}–${formatTime(endsAt)}`
  }

  return `${formatDate(startsAt)} – ${formatDate(endsAt)}`
}

export function initials(name?: string | null) {
  if (!name) return 'U'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export function fullAddress(location?: {
  street: string
  number: string | null
  city: string
  state: string
} | null) {
  if (!location) return 'Local a definir'
  const street = location.number
    ? `${location.street}, ${location.number}`
    : location.street
  return `${street} · ${location.city}/${location.state}`
}
