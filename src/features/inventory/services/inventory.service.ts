import { supabase } from '@/lib/supabase'
import type { InventoryItem, InventoryDetail, InventoryTransactionItem, StockAdjustmentInput, StockInInput, ProductVariantOption, InventoryItemType, StockOutItemInput, ItemHistoryRecord } from '@/features/inventory/types/Inventory'

function getStockStatus(quantity: number, minimumStock: number): 'Normal' | 'Low Stock' | 'Out of Stock' {
  if (quantity <= 0) return 'Out of Stock'
  if (quantity <= minimumStock) return 'Low Stock'
  return 'Normal'
}

interface VariantProduct {
  sku: string
  color: string | null
  is_active: boolean
  barcode: string | null
  products: {
    name: string
    categories: { name: string; category_code: string } | null
    vendors: { name: string; vendor_code: string } | null
  } | null
}

function mapInventoryRow(row: {
  id: string
  variant_id: string
  quantity: number
  minimum_stock: number
  maximum_stock: number | null
  product_variants: VariantProduct | VariantProduct[] | null
}): InventoryItem {
  const v = Array.isArray(row.product_variants)
    ? row.product_variants[0]
    : row.product_variants

  const prod = v?.products
  const cat = prod?.categories
  const ven = prod?.vendors

  return {
    id: row.id,
    variant_id: row.variant_id,
    sku: v?.sku ?? '',
    product_name: prod?.name ?? '',
    category_name: cat?.name ?? '',
    vendor_name: ven?.name ?? null,
    color: v?.color ?? null,
    barcode: v?.barcode ?? null,
    quantity: row.quantity,
    minimum_stock: row.minimum_stock,
    stock_status: getStockStatus(row.quantity, row.minimum_stock),
  }
}

function mapVariantOption(row: Record<string, unknown>): ProductVariantOption {
  const invArr = Array.isArray(row.inventory) ? row.inventory : [row.inventory].filter(Boolean)
  const inv = invArr[0] as { quantity: number } | undefined
  const prodArr = Array.isArray(row.products) ? row.products : [row.products].filter(Boolean)
  const prod = prodArr[0] as { name: string; categories: unknown; vendors: unknown } | undefined
  const catArr = prod ? (Array.isArray(prod.categories) ? prod.categories : [prod.categories].filter(Boolean)) : []
  const cat = catArr[0] as { name: string } | undefined
  const venArr = prod ? (Array.isArray(prod.vendors) ? prod.vendors : [prod.vendors].filter(Boolean)) : []
  const ven = venArr[0] as { name: string } | undefined
  return {
    variant_id: row.id as string,
    sku: row.sku as string,
    product_name: prod?.name ?? '',
    category_name: cat?.name ?? '',
    vendor_name: ven?.name ?? null,
    quantity: inv?.quantity ?? 0,
    selling_price: (row.selling_price as number) ?? 0,
  }
}

export const inventoryService = {
  getInventory: async (): Promise<InventoryItem[]> => {
    const { data, error } = await supabase
      .from('inventory')
      .select(`
        id, variant_id, quantity, minimum_stock, maximum_stock,
        product_variants!inner(
          sku, color, is_active, barcode,
          products!inner(
            name,
            categories!inner(name, category_code),
            vendors(name, vendor_code)
          )
        )
      `)
      .is('deleted_at', null)
      .order('quantity', { ascending: true })

    if (error) {
      console.error('[inventoryService.getInventory]', error)
      throw new Error(error.message)
    }
    return (data as unknown as InventoryItem[]).map(mapInventoryRow as (row: unknown) => InventoryItem)
  },

  getProductVariantsForStockIn: async (): Promise<ProductVariantOption[]> => {
    const { data, error } = await supabase
      .from('product_variants')
      .select(`
        id, sku, is_active, selling_price,
        products!inner(
          name,
          categories!inner(name),
          vendors(name)
        ),
        inventory(quantity)
      `)
      .is('deleted_at', null)
      .eq('is_active', true)
      .order('sku', { ascending: true })

    if (error) {
      console.error('[inventoryService.getProductVariantsForStockIn]', error)
      throw new Error(error.message)
    }
    return (data ?? []).map(mapVariantOption)
  },

  getInventoryDetail: async (variantId: string): Promise<InventoryDetail> => {
    const { data: inv, error: invError } = await supabase
      .from('inventory')
      .select(`
        id, variant_id, quantity, minimum_stock, maximum_stock,
        product_variants!inner(
          sku, color, is_active, barcode, cost_price, selling_price,
          products!inner(
            name,
            categories!inner(name, category_code),
            vendors(name, vendor_code)
          )
        )
      `)
      .eq('variant_id', variantId)
      .is('deleted_at', null)
      .single()

    if (invError) throw new Error(invError.message)

    const row = inv as unknown as {
      id: string; variant_id: string; quantity: number
      minimum_stock: number; maximum_stock: number | null
      product_variants: VariantProduct | VariantProduct[] | null
    }

    const v = Array.isArray(row.product_variants) ? row.product_variants[0] : row.product_variants
    const prod = v?.products
    const cat = prod?.categories
    const ven = prod?.vendors

    const { data: txns, error: txnError } = await supabase
      .from('inventory_transactions')
      .select('id, transaction_type, qty_before, qty_change, qty_after, notes, created_by, created_at')
      .eq('variant_id', variantId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(50)

    if (txnError) throw new Error(txnError.message)

    const creatorIds = [...new Set((txns ?? []).map((t: { created_by: string }) => t.created_by))]

    const { data: creators } = await supabase
      .from('users')
      .select('id, full_name')
      .in('id', creatorIds.length > 0 ? creatorIds : ['00000000-0000-0000-0000-000000000000'])

    const creatorMap = new Map((creators ?? []).map((c: { id: string; full_name: string }) => [c.id, c.full_name]))

    const transactions: InventoryTransactionItem[] = (txns ?? []).map((t: { id: string; transaction_type: string; qty_before: number; qty_change: number; qty_after: number; notes: string | null; created_by: string; created_at: string }) => ({
      id: t.id,
      transaction_type: t.transaction_type,
      qty_before: t.qty_before,
      qty_change: t.qty_change,
      qty_after: t.qty_after,
      notes: t.notes,
      created_by_name: creatorMap.get(t.created_by) ?? null,
      created_at: t.created_at,
    }))

    const { data: summary } = await supabase
      .from('inventory_items')
      .select('status')
      .eq('product_variant_id', variantId)
      .is('deleted_at', null)

    const summaryCounts = (summary ?? []).reduce((acc: Record<string, number>, item: { status: string }) => {
      acc[item.status] = (acc[item.status] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const item_summary = {
      available: summaryCounts['AVAILABLE'] ?? 0,
      damaged: summaryCounts['DAMAGED'] ?? 0,
      lost: summaryCounts['LOST'] ?? 0,
      sold: summaryCounts['SOLD'] ?? 0,
      returned: summaryCounts['RETURNED'] ?? 0,
      total: (summary ?? []).length,
    }

    return {
      id: row.id,
      variant_id: row.variant_id,
      sku: v?.sku ?? '',
      product_name: prod?.name ?? '',
      category_name: cat?.name ?? '',
      vendor_name: ven?.name ?? null,
      color: v?.color ?? null,
      barcode: v?.barcode ?? null,
      cost_price: (v as { cost_price?: number })?.cost_price ?? 0,
      selling_price: (v as { selling_price?: number })?.selling_price ?? 0,
      quantity: row.quantity,
      minimum_stock: row.minimum_stock,
      maximum_stock: row.maximum_stock,
      stock_status: getStockStatus(row.quantity, row.minimum_stock),
      transactions,
      item_summary,
    }
  },

  adjustStock: async (input: StockAdjustmentInput): Promise<void> => {
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) throw new Error('Unauthorized')

    const { error } = await supabase.rpc('adjust_inventory', {
      p_variant_id: input.variant_id,
      p_qty_change: input.qty_change,
      p_transaction_type: input.transaction_type,
      p_reference_type: 'ADJUSTMENT',
      p_reference_id: crypto.randomUUID(),
      p_notes: input.notes,
      p_created_by: user.id,
    })

    if (error) throw new Error(error.message)
  },

  stockOutItems: async (input: StockOutItemInput): Promise<void> => {
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) throw new Error('Unauthorized')

    const { error } = await supabase.rpc('stock_out_items', {
      p_variant_id: input.variant_id,
      p_item_ids: input.item_ids,
      p_reason: input.reason,
      p_notes: input.notes,
      p_created_by: user.id,
    })

    if (error) throw new Error(error.message)
  },

  stockIn: async (input: StockInInput, sku: string, vendorName: string | null, sellingPrice: number): Promise<void> => {
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) throw new Error('Unauthorized')

    const { error } = await supabase.rpc('stock_in', {
      p_variant_id: input.variant_id,
      p_sku: sku,
      p_qty: input.qty,
      p_notes: input.notes || '',
      p_date: input.date,
      p_vendor_name: vendorName,
      p_selling_price: sellingPrice,
      p_created_by: user.id,
    })

    if (error) throw new Error(error.message)
  },

  getInventoryItems: async (variantId: string, status?: string, search?: string): Promise<InventoryItemType[]> => {
    let query = supabase
      .from('inventory_items')
      .select(`
        *,
        product_variants!inner(
          products!inner(name)
        )
      `)
      .eq('product_variant_id', variantId)

    if (status) {
      query = query.eq('status', status)
    }

    if (search) {
      query = query.or(
        `qr_code.ilike.%${search}%,sku.ilike.%${search}%,vendor_name.ilike.%${search}%`
      )
    }

    query = query.order('created_at', { ascending: false })

    const { data, error } = await query

    if (error) {
      console.error('[inventoryService.getInventoryItems]', error)
      throw new Error(error.message)
    }

    const raw = data as unknown as Record<string, unknown>[]
    return raw.map((row) => {
      const prodVariant = Array.isArray(row.product_variants)
        ? row.product_variants[0]
        : row.product_variants
      const prod = (prodVariant as { products?: { name?: string } })?.products
      const pn = Array.isArray(prod) ? prod[0] : prod
      return {
        id: row.id as string,
        inventory_id: row.inventory_id as string,
        product_variant_id: row.product_variant_id as string,
        sku: row.sku as string,
        qr_code: row.qr_code as string,
        serial_number: row.serial_number as number,
        description: (row.description as string) ?? null,
        vendor_name: (row.vendor_name as string) ?? null,
        selling_price: (row.selling_price as number) ?? null,
        status: row.status as string,
        printed_count: (row.printed_count as number) ?? 0,
        printed_at: (row.printed_at as string) ?? null,
        stock_in_date: row.stock_in_date as string,
        created_at: row.created_at as string,
        product_name: (pn as { name?: string })?.name ?? row.sku as string,
      }
    })
  },

  updateMinimumStock: async (variantId: string, minimumStock: number): Promise<void> => {
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) throw new Error('Unauthorized')

    const { error } = await supabase
      .from('inventory')
      .update({ minimum_stock: minimumStock })
      .eq('variant_id', variantId)

    if (error) throw new Error(error.message)
  },

  bulkUpdateItemStatus: async (itemIds: string[], status: string): Promise<void> => {
    const { error } = await supabase
      .from('inventory_items')
      .update({ status })
      .in('id', itemIds)

    if (error) throw new Error(error.message)
  },

  updatePrintCount: async (itemIds: string[]): Promise<void> => {
    const { data: items, error: fetchError } = await supabase
      .from('inventory_items')
      .select('id, printed_count')
      .in('id', itemIds)

    if (fetchError) throw new Error(fetchError.message)

    const now = new Date().toISOString()

    for (const item of items ?? []) {
      const { error } = await supabase
        .from('inventory_items')
        .update({ printed_count: (item.printed_count ?? 0) + 1, printed_at: now })
        .eq('id', item.id)

      if (error) throw new Error(error.message)
    }
  },

  getItemHistory: async (itemId: string): Promise<ItemHistoryRecord[]> => {
    const { data, error } = await supabase
      .from('inventory_item_history')
      .select('*')
      .eq('item_id', itemId)
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data ?? []
  },

  exportInventoryItems: async (variantId: string): Promise<string> => {
    const { data, error } = await supabase
      .from('inventory_items')
      .select(`
        qr_code, sku,
        product_variants!inner(
          products!inner(name)
        ),
        vendor_name, status, printed_count, created_at
      `)
      .eq('product_variant_id', variantId)
      .order('created_at', { ascending: true })

    if (error) throw new Error(error.message)

    const rows = data as unknown as Record<string, unknown>[]
    const header = 'QR Code,SKU,Product Name,Supplier,Status,Printed Count,Created At'
    const csvRows: string[] = [header]

    for (const row of rows) {
      const prodVariant = Array.isArray(row.product_variants)
        ? row.product_variants[0]
        : row.product_variants
      const prod = (prodVariant as { products?: { name?: string } })?.products
      const pn = Array.isArray(prod) ? prod[0] : prod
      const productName = ((pn as { name?: string })?.name ?? '').replace(/"/g, '""')

      csvRows.push([
        String(row.qr_code ?? ''),
        String(row.sku ?? ''),
        productName,
        String(row.vendor_name ?? ''),
        String(row.status ?? ''),
        String(row.printed_count ?? 0),
        String(row.created_at ?? ''),
      ].map(v => `"${v}"`).join(','))
    }

    return csvRows.join('\n')
  },
}
