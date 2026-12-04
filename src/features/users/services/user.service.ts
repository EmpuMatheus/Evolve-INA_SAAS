import { supabase } from '@/lib/supabase'
import type { UserRow, UserItem, CreateUserInput, UpdateUserInput } from '@/features/users/types/User'

const mapRow = (row: UserRow): UserItem => {
  const role = Array.isArray(row.roles) ? row.roles[0]?.name : (row.roles as { name: string } | null)?.name
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: role ?? '',
    is_active: row.is_active,
    created_at: row.created_at,
  }
}

export const userService = {
  getUsers: async (): Promise<UserItem[]> => {
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, email, phone, role_id, is_active, created_at, updated_at, roles(name)')
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return (data as unknown as UserRow[]).map(mapRow)
  },

  createUser: async (input: CreateUserInput): Promise<{ email: string }> => {
    const { data, error } = await supabase.functions.invoke('create-user', {
      body: {
        email: input.email,
        full_name: input.full_name,
        role: input.role,
      },
    })

    if (error) {
      const errData = data as { error?: string } | null
      const serverMessage = errData?.error

      if (serverMessage) {
        throw new Error(serverMessage)
      }

      const msg = (error.message || '').toLowerCase()
      if (msg.includes('failed to send') || msg.includes('network')) {
        throw new Error('Gagal terhubung ke server. Pastikan Edge Function sudah di-deploy.')
      }

      throw new Error(error.message || 'Gagal membuat user')
    }

    return { email: input.email }
  },

  updateUser: async (input: UpdateUserInput): Promise<void> => {
    const { data: roleData, error: roleError } = await supabase
      .from('roles')
      .select('id')
      .eq('name', input.role)
      .single()

    if (roleError || !roleData) throw new Error('Role tidak ditemukan')

    const { error } = await supabase
      .from('users')
      .update({
        full_name: input.full_name,
        phone: input.phone || null,
        role_id: roleData.id,
        is_active: input.is_active ?? true,
      })
      .eq('id', input.id)

    if (error) throw new Error(error.message)
  },
}
