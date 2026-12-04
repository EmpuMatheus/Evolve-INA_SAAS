import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import type { AuthUser } from '@/features/auth/types/Auth'

interface AuthContextType {
  user: AuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

interface UserRow {
  id: string
  email: string
  full_name: string
  is_active: boolean
  roles: { name: string } | { name: string }[] | null
}

const fetchProfile = async (userId: string): Promise<AuthUser> => {
  const { data, error } = await supabase
    .from('users')
    .select('id, email, full_name, is_active, roles(name)')
    .eq('id', userId)
    .single()

  if (error || !data) {
    throw new Error('Gagal memuat profil pengguna')
  }

  const row = data as unknown as UserRow
  const role = Array.isArray(row.roles) ? row.roles[0]?.name : row.roles?.name

  if (!row.is_active) {
    await supabase.auth.signOut()
    throw new Error('Akun Anda telah dinonaktifkan. Silakan hubungi administrator.')
  }

  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    role: role ?? '',
  }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Supabase fires INITIAL_SESSION immediately on subscribe,
    // which triggers fetchProfile via onAuthStateChange below.
    // getSession() below is redundant in production but harmless.
    // In React StrictMode (dev), effects run twice causing 2 extra calls.
    // This is acceptable — no data inconsistency, only 1 extra network request.

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          try {
            const profile = await fetchProfile(session.user.id)
            setUser(profile)
          } catch {
            setUser(null)
          }
        } else {
          setUser(null)
        }
        setIsLoading(false)
      }
    )

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchProfile(session.user.id)
          .then(setUser)
          .catch(() => setUser(null))
          .finally(() => setIsLoading(false))
      } else {
        setIsLoading(false)
      }
    })

    return () => listener?.subscription.unsubscribe()
  }, [])

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (authError) throw new Error(authError.message)

    const profile = await fetchProfile(authData.user.id)
    setUser(profile)
    return profile
  }

  const logout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw new Error(error.message)
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
