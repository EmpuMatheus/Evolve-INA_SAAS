export interface UserRow {
  id: string
  full_name: string
  email: string
  phone: string | null
  role_id: string
  is_active: boolean
  created_at: string
  updated_at: string
  roles: { name: string } | { name: string }[] | null
}

export interface UserItem {
  id: string
  full_name: string
  email: string
  phone: string | null
  role: string
  is_active: boolean
  created_at: string
}

export interface CreateUserInput {
  email: string
  full_name: string
  role: string
}

export interface UpdateUserInput {
  id: string
  full_name: string
  phone: string
  role: string
  is_active: boolean
}
