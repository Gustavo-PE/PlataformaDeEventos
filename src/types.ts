export type AppRole = 'client' | 'admin'
export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed'
export type RegistrationStatus = 'registered' | 'cancelled'

export interface Profile {
  id: string
  full_name: string | null
  phone: string | null
  role: AppRole
  created_at?: string
  updated_at?: string
}

export interface Location {
  id: string
  name: string
  description: string | null
  street: string
  number: string | null
  complement: string | null
  neighborhood: string
  city: string
  state: string
  postal_code: string | null
  capacity: number
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface EventItem {
  id: string
  title: string
  description: string
  location_id: string
  starts_at: string
  ends_at: string
  capacity: number | null
  status: EventStatus
  image_url: string | null
  created_by: string
  created_at?: string
  updated_at?: string
  location?: Location | null
}

export interface Registration {
  user_id: string
  event_id: string
  status: RegistrationStatus
  registered_at: string
  cancelled_at: string | null
  event?: EventItem | null
}

export interface AppUser {
  id: string
  email: string
}

export interface EventInput {
  title: string
  description: string
  location_id: string
  starts_at: string
  ends_at: string
  capacity: number | null
  status: EventStatus
}

export interface LocationInput {
  name: string
  description: string
  street: string
  number: string
  neighborhood: string
  city: string
  state: string
  postal_code: string
  capacity: number
}
