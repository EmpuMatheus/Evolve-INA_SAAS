import { supabase } from '@/lib/supabase'

export const authService = {
  getSession: async () => {
    const { data: { session }, error } = await supabase.auth.getSession()
    if (error) throw new Error(error.message)
    return session
  },
}
