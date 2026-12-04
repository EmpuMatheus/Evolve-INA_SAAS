import { supabase } from '@/lib/supabase'
import type { CustomerRow, CustomerItem, CreateCustomerInput, UpdateCustomerInput } from '@/features/customers/types/Customer'

const mapRow = (row: CustomerRow): CustomerItem => ({
  id: row.id,
  name: row.name,
  phone: row.phone,
  email: row.email,
  address: row.address,
  member_code: row.member_code,
  created_at: row.created_at,
})

export const customerService = {
  getCustomers: async (): Promise<CustomerItem[]> => {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .is('deleted_at', null)
      .order('name', { ascending: true })

    if (error) {
      console.error('[customerService.getCustomers]', error)
      throw new Error(error.message)
    }
    return (data as CustomerRow[]).map(mapRow)
  },

  checkMemberCodeExists: async (memberCode: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('customers')
      .select('id')
      .eq('member_code', memberCode)
      .is('deleted_at', null)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return !!data
  },

  checkMemberCodeExistsExclude: async (memberCode: string, excludeId: string): Promise<boolean> => {
    const { data, error } = await supabase
      .from('customers')
      .select('id')
      .eq('member_code', memberCode)
      .is('deleted_at', null)
      .neq('id', excludeId)
      .maybeSingle()

    if (error) throw new Error(error.message)
    return !!data
  },

  createCustomer: async (input: CreateCustomerInput): Promise<CustomerItem> => {
    if (input.member_code) {
      const exists = await customerService.checkMemberCodeExists(input.member_code)
      if (exists) throw new Error(`Member Code "${input.member_code}" sudah digunakan`)
    }

    const { data, error } = await supabase
      .from('customers')
      .insert({
        name: input.name,
        phone: input.phone,
        email: input.email,
        address: input.address,
        member_code: input.member_code,
      })
      .select()
      .single()

    if (error) throw new Error(error.message)
    return mapRow(data as CustomerRow)
  },

  updateCustomer: async (input: UpdateCustomerInput): Promise<void> => {
    if (input.member_code) {
      const exists = await customerService.checkMemberCodeExistsExclude(input.member_code, input.id)
      if (exists) throw new Error(`Member Code "${input.member_code}" sudah digunakan`)
    }

    const { error } = await supabase
      .from('customers')
      .update({
        name: input.name,
        phone: input.phone,
        email: input.email,
        address: input.address,
        member_code: input.member_code,
      })
      .eq('id', input.id)

    if (error) throw new Error(error.message)
  },

  deleteCustomer: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('customers')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id)

    if (error) throw new Error(error.message)
  },
}
