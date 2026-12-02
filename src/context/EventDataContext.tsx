import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  demoEvents,
  demoLocations,
  demoRegistrations,
} from '../data/demo'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type {
  EventInput,
  EventItem,
  EventStatus,
  Location,
  LocationInput,
  Registration,
} from '../types'
import { useAuth } from './AuthContext'

interface ActionResult {
  error: string | null
}

interface EventDataContextValue {
  events: EventItem[]
  locations: Location[]
  registrations: Registration[]
  loading: boolean
  refresh: () => Promise<void>
  registerForEvent: (eventId: string) => Promise<ActionResult>
  cancelRegistration: (eventId: string) => Promise<ActionResult>
  createEvent: (input: EventInput) => Promise<ActionResult>
  updateEventStatus: (
    eventId: string,
    status: EventStatus,
  ) => Promise<ActionResult>
  createLocation: (input: LocationInput) => Promise<ActionResult>
}

const EventDataContext = createContext<EventDataContextValue | undefined>(
  undefined,
)

export function EventDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [events, setEvents] = useState<EventItem[]>(
    isSupabaseConfigured ? [] : demoEvents,
  )
  const [locations, setLocations] = useState<Location[]>(
    isSupabaseConfigured ? [] : demoLocations,
  )
  const [registrations, setRegistrations] = useState<Registration[]>(
    isSupabaseConfigured ? [] : demoRegistrations,
  )
  const [loading, setLoading] = useState(isSupabaseConfigured)

  const refresh = useCallback(async () => {
    if (!user) {
      setEvents([])
      setLocations([])
      setRegistrations([])
      setLoading(false)
      return
    }

    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    setLoading(true)
    const [eventsResult, locationsResult, registrationsResult] =
      await Promise.all([
        supabase
          .from('events')
          .select('*, location:locations(*)')
          .order('starts_at', { ascending: true }),
        supabase.from('locations').select('*').order('name'),
        supabase
          .from('event_registrations')
          .select('*, event:events(*, location:locations(*))')
          .eq('user_id', user.id)
          .eq('status', 'registered')
          .order('registered_at', { ascending: false }),
      ])

    if (!eventsResult.error) setEvents(eventsResult.data as EventItem[])
    if (!locationsResult.error) setLocations(locationsResult.data as Location[])
    if (!registrationsResult.error) {
      setRegistrations(registrationsResult.data as Registration[])
    }
    setLoading(false)
  }, [user])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const registerForEvent = useCallback(
    async (eventId: string): Promise<ActionResult> => {
      if (!user) return { error: 'Entre na sua conta para se inscrever.' }

      if (!isSupabaseConfigured) {
        const event = events.find((item) => item.id === eventId)
        if (!event) return { error: 'Evento não encontrado.' }
        if (registrations.some((item) => item.event_id === eventId)) {
          return { error: 'Você já está inscrito neste evento.' }
        }
        setRegistrations((current) => [
          ...current,
          {
            user_id: user.id,
            event_id: eventId,
            status: 'registered',
            registered_at: new Date().toISOString(),
            cancelled_at: null,
            event,
          },
        ])
        return { error: null }
      }

      const { error } = await supabase.rpc('register_for_event', {
        p_event_id: eventId,
      })
      if (!error) await refresh()
      return { error: error?.message ?? null }
    },
    [events, refresh, registrations, user],
  )

  const cancelRegistration = useCallback(
    async (eventId: string): Promise<ActionResult> => {
      if (!user) return { error: 'Usuário não autenticado.' }

      if (!isSupabaseConfigured) {
        setRegistrations((current) =>
          current.filter((item) => item.event_id !== eventId),
        )
        return { error: null }
      }

      const { error } = await supabase.rpc('cancel_event_registration', {
        p_event_id: eventId,
      })
      if (!error) await refresh()
      return { error: error?.message ?? null }
    },
    [refresh, user],
  )

  const createEvent = useCallback(
    async (input: EventInput): Promise<ActionResult> => {
      if (!user) return { error: 'Usuário não autenticado.' }

      if (!isSupabaseConfigured) {
        const location = locations.find((item) => item.id === input.location_id)
        setEvents((current) => [
          ...current,
          {
            ...input,
            id: crypto.randomUUID(),
            image_url: null,
            created_by: user.id,
            location,
          },
        ])
        return { error: null }
      }

      const { error } = await supabase.from('events').insert(input)
      if (!error) await refresh()
      return { error: error?.message ?? null }
    },
    [locations, refresh, user],
  )

  const updateEventStatus = useCallback(
    async (eventId: string, status: EventStatus): Promise<ActionResult> => {
      if (!isSupabaseConfigured) {
        setEvents((current) =>
          current.map((item) =>
            item.id === eventId ? { ...item, status } : item,
          ),
        )
        return { error: null }
      }

      const { error } = await supabase
        .from('events')
        .update({ status })
        .eq('id', eventId)
      if (!error) await refresh()
      return { error: error?.message ?? null }
    },
    [refresh],
  )

  const createLocation = useCallback(
    async (input: LocationInput): Promise<ActionResult> => {
      if (!isSupabaseConfigured) {
        setLocations((current) => [
          ...current,
          {
            ...input,
            id: crypto.randomUUID(),
            complement: null,
            is_active: true,
          },
        ])
        return { error: null }
      }

      const { error } = await supabase.from('locations').insert(input)
      if (!error) await refresh()
      return { error: error?.message ?? null }
    },
    [refresh],
  )

  const value = useMemo(
    () => ({
      events,
      locations,
      registrations,
      loading,
      refresh,
      registerForEvent,
      cancelRegistration,
      createEvent,
      updateEventStatus,
      createLocation,
    }),
    [
      cancelRegistration,
      createEvent,
      createLocation,
      events,
      loading,
      locations,
      refresh,
      registerForEvent,
      registrations,
      updateEventStatus,
    ],
  )

  return (
    <EventDataContext.Provider value={value}>
      {children}
    </EventDataContext.Provider>
  )
}

export function useEventData() {
  const context = useContext(EventDataContext)
  if (!context) {
    throw new Error('useEventData must be used inside EventDataProvider')
  }
  return context
}
