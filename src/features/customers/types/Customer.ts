export interface CustomerRow {
  id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  member_code: string | null
  created_at: string
  updated_at: string
}

export interface CustomerItem {
  id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  member_code: string | null
  created_at: string
}

export interface CreateCustomerInput {
  name: string
  phone: string | null
  email: string | null
  address: string | null
  member_code: string | null
}

export interface UpdateCustomerInput {
  id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  member_code: string | null
}
