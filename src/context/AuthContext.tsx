import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { User } from '@supabase/supabase-js'
import { demoProfile } from '../data/demo'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AppUser, Profile } from '../types'

interface AuthResult {
  error: string | null
  needsEmailConfirmation?: boolean
}

interface AuthContextValue {
  user: AppUser | null
  profile: Profile | null
  loading: boolean
  isDemo: boolean
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (
    fullName: string,
    email: string,
    password: string,
    phone?: string,
  ) => Promise<AuthResult>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function toAppUser(user: User): AppUser {
  return { id: user.id, email: user.email ?? '' }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(
    isSupabaseConfigured
      ? null
      : { id: demoProfile.id, email: 'marina@evento.com' },
  )
  const [profile, setProfile] = useState<Profile | null>(
    isSupabaseConfigured ? null : demoProfile,
  )
  const [loading, setLoading] = useState(isSupabaseConfigured)

  const loadProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) {
      setProfile(null)
      return
    }

    setProfile(data as Profile)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return

    let active = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      const authUser = data.session?.user ?? null
      setUser(authUser ? toAppUser(authUser) : null)
      if (authUser) await loadProfile(authUser.id)
      setLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const authUser = session?.user ?? null
        setUser(authUser ? toAppUser(authUser) : null)
        if (authUser) await loadProfile(authUser.id)
        else setProfile(null)
        setLoading(false)
      },
    )

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      setUser({ id: demoProfile.id, email: email || 'marina@evento.com' })
      setProfile(demoProfile)
      return { error: null }
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }, [])

  const signUp = useCallback(
    async (fullName: string, email: string, password: string, phone?: string) => {
      if (!isSupabaseConfigured) {
        setUser({ id: demoProfile.id, email })
        setProfile({ ...demoProfile, full_name: fullName, phone: phone ?? null })
        return { error: null }
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, phone: phone || null },
        },
      })

      return {
        error: error?.message ?? null,
        needsEmailConfirmation: !error && !data.session,
      }
    },
    [],
  )

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (user && isSupabaseConfigured) await loadProfile(user.id)
  }, [loadProfile, user])

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      isDemo: !isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [loading, profile, refreshProfile, signIn, signOut, signUp, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
