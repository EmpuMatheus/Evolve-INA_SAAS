import { supabase } from '@/lib/supabase'
import type { VendorRow, VendorItem, CreateVendorInput, UpdateVendorInput } from '@/features/vendors/types/Vendor'

const mapRow = (row: VendorRow): VendorItem => ({
  id: row.id,
  vendor_code: row.vendor_code,
  name: row.name,
  contact_person: row.contact_person,
  phone: row.phone,
  email: row.email,
  address: row.address,
  created_at: row.created_at,
})

export const vendorService = {
  getVendors: async (): Promise<VendorItem[]> => {
    const { data, error } = await supabase
      .from('vendors')
      .select('*')
      .is('deleted_at', null)
      .order('name', { ascending: true })

    if (error) {
      console.error('[vendorService.getVendors]', error)
      throw new Error(error.message)
    }
    return (data as VendorRow[]).map(mapRow)
  },

  getVendorsForSelect: async (): Promise<{ id: string; name: string; vendor_code: string }[]> => {
    const { data, error } = await supabase
      .from('vendors')
      .select('id, name, vendor_code')
      .is('deleted_at', null)
      .order('name', { ascending: true })

    if (error) throw new Error(error.message)
    return data ?? []
  },

  checkVendorCodeExists: async (vendorCode: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('vendors')
      .select('id')
      .eq('vendor_code', vendorCode)
      .is('deleted_at', null)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return !!data
  },

  checkVendorCodeExistsExclude: async (vendorCode: string, excludeId: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('vendors')
      .select('id')
      .eq('vendor_code', vendorCode)
      .is('deleted_at', null)
      .neq('id', excludeId)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return !!data
  },

  createVendor: async (input: CreateVendorInput): Promise<VendorItem> => {
    const exists = await vendorService.checkVendorCodeExists(input.vendor_code)
    if (exists) throw new Error(`Kode vendor "${input.vendor_code}" sudah digunakan`)

    const { data, error } = await supabase
      .from('vendors')
      .insert({
        vendor_code: input.vendor_code,
        name: input.name,
        contact_person: input.contact_person,
        phone: input.phone,
        email: input.email,
        address: input.address,
      })
      .select()
      .single()

    if (error) throw new Error(error.message)
    return mapRow(data as VendorRow)
  },

  updateVendor: async (input: UpdateVendorInput): Promise<void> => {
    const exists = await vendorService.checkVendorCodeExistsExclude(input.vendor_code, input.id)
    if (exists) throw new Error(`Kode vendor "${input.vendor_code}" sudah digunakan`)

    const { error } = await supabase
      .from('vendors')
      .update({
        vendor_code: input.vendor_code,
        name: input.name,
        contact_person: input.contact_person,
        phone: input.phone,
        email: input.email,
        address: input.address,
      })
      .eq('id', input.id)

    if (error) throw new Error(error.message)
  },

  deleteVendor: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('vendors')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id)

    if (error) throw new Error(error.message)
  },
}
