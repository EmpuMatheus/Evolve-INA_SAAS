import { supabase } from '@/lib/supabase'
import type { POSAvailableItem } from '../types/pos'

export const posService = {
  getAvailableItems: async (search?: string): Promise<POSAvailableItem[]> => {
    const query = supabase
      .from('inventory_items')
      .select(`
        id, sku, qr_code, serial_number, selling_price, status,
        vendor_name, product_variant_id,
        product_variants!inner(
          color, size, is_active,
          products!inner(
            name,
            categories(name),
            vendors(name)
          )
        )
      `)
      .eq('status', 'AVAILABLE')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(500)

    const { data, error } = await query
    if (error) throw new Error(error.message)

    const items = ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => {
      const pv = Array.isArray(row.product_variants) ? row.product_variants[0] : row.product_variants
      const prod = pv ? (Array.isArray(pv.products) ? pv.products[0] : pv.products) : null
      const cat = prod?.categories ? (Array.isArray(prod.categories) ? prod.categories[0] : prod.categories) : null
      const ven = prod?.vendors ? (Array.isArray(prod.vendors) ? prod.vendors[0] : prod.vendors) : null
      return {
        id: row.id as string,
        variantId: row.product_variant_id as string,
        sku: row.sku as string,
        productName: (prod as { name?: string })?.name ?? '',
        variantName: ((pv as { color?: string })?.color ?? (pv as { size?: string })?.size) ?? null,
        sellingPrice: (row.selling_price as number) ?? 0,
        qrCode: row.qr_code as string,
        serialNumber: row.serial_number as number,
        vendorName: (ven as { name?: string })?.name ?? null,
        categoryName: (cat as { name?: string })?.name ?? null,
        stockAvailable: 1,
      } as POSAvailableItem
    })

    if (!search || !search.trim()) {
      return items.slice(0, 50)
    }

    const normalizedSearch = search.trim().toLowerCase()

    return items.filter((item) => {
      const skuMatch = item.sku.toLowerCase().includes(normalizedSearch)
      const nameMatch = item.productName.toLowerCase().includes(normalizedSearch)
      const vendorMatch = (item.vendorName ?? '').toLowerCase().includes(normalizedSearch)
      return skuMatch || nameMatch || vendorMatch
    }).slice(0, 50)
  },

  lookupByQRCode: async (qrCode: string): Promise<{
    id: string
    variantId: string
    sku: string
    productName: string
    variantName: string | null
    sellingPrice: number
    qrCode: string
    serialNumber: number
    vendorName: string | null
    status: string
  } | null> => {
    const { data, error } = await supabase
      .from('inventory_items')
      .select(`
        id, sku, qr_code, serial_number, selling_price, status,
        vendor_name, product_variant_id,
        product_variants!inner(
          color, size,
          products!inner(name)
        )
      `)
      .eq('qr_code', qrCode)
      .is('deleted_at', null)
      .maybeSingle()

    if (error) throw new Error(error.message)
    if (!data) return null

    const row = data as unknown as Record<string, unknown>
    const pv = Array.isArray(row.product_variants) ? row.product_variants[0] : row.product_variants
    const prod = pv ? (Array.isArray(pv.products) ? pv.products[0] : pv.products) : null
    return {
      id: row.id as string,
      variantId: row.product_variant_id as string,
      sku: row.sku as string,
      productName: (prod as { name?: string })?.name ?? '',
      variantName: ((pv as { color?: string })?.color ?? (pv as { size?: string })?.size) ?? null,
      sellingPrice: (row.selling_price as number) ?? 0,
      qrCode: row.qr_code as string,
      serialNumber: row.serial_number as number,
      vendorName: (row.vendor_name as string) ?? null,
      status: row.status as string,
    }
  },

  getCustomers: async (search?: string): Promise<{ id: string; name: string; phone: string | null }[]> => {
    let query = supabase
      .from('customers')
      .select('id, name, phone')
      .is('deleted_at', null)
      .order('name', { ascending: true })
      .limit(20)

    if (search && search.trim()) {
      const q = `%${search.trim()}%`
      query = query.or(`name.ilike.${q},phone.ilike.${q}`)
    }

    const { data, error } = await query
    if (error) throw new Error(error.message)
    return data ?? []
  },

  checkout: async (input: {
    itemIds: string[]
    customerId: string | null
    discount: number
    paymentMethod: string
    paymentAmount: number
  }): Promise<{
    success: boolean
    saleId: string
    invoice: string
    subtotal: number
    discount: number
    grandTotal: number
    paymentTotal: number
    change: number
    itemsCount: number
  }> => {
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) throw new Error('Unauthorized')

    const paymentMethodMap: Record<string, string> = {
      'Cash': 'Cash',
      'QRIS': 'QRIS',
      'Transfer': 'Transfer',
      'Debit Card': 'Debit Card',
      'Credit Card': 'Credit Card',
    }

    const mappedMethod = paymentMethodMap[input.paymentMethod] || input.paymentMethod

    const payments = [{
      method: mappedMethod,
      amount: input.paymentAmount,
      reference: null,
    }]

    const { data, error } = await supabase.rpc('checkout_pos', {
      p_cashier_id: user.id,
      p_customer_id: input.customerId,
      p_item_ids: input.itemIds,
      p_discount: input.discount,
      p_payments: payments,
    })

    if (error) {
      const errorMsg = error.message || 'Checkout failed'
      throw new Error(errorMsg)
    }

    return data as {
      success: boolean
      saleId: string
      invoice: string
      subtotal: number
      discount: number
      grandTotal: number
      paymentTotal: number
      change: number
      itemsCount: number
    }
  },
}
