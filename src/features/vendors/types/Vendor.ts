export interface VendorRow {
  id: string
  vendor_code: string
  name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
  created_at: string
  updated_at: string
}

export interface VendorItem {
  id: string
  vendor_code: string
  name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
  created_at: string
}

export interface CreateVendorInput {
  vendor_code: string
  name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
}

export interface UpdateVendorInput {
  id: string
  vendor_code: string
  name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
}
