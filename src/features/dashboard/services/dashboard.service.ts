import { supabase } from '@/lib/supabase'
import type {
  DashboardSummary,
  SalesTrendPoint,
  StockMovementPoint,
  LowStockProduct,
} from '@/features/dashboard/types/dashboard'
import {
  addDays,
  jakartaDateString,
  jakartaDayLabel,
  jakartaStartOfDay,
  jakartaStartOfMonth,
  jakartaYearMonth,
  lastNDates,
} from '@/features/dashboard/lib/date'

interface SaleRow {
  grand_total: number
  transaction_date: string
}

interface CostRow {
  product_variants:
    | { cost_price: number | null }
    | { cost_price: number | null }[]
    | null
}

interface LowStockRow {
  variant_id: string
  quantity: number
  minimum_stock: number
  product_variants:
    | {
        sku: string
        is_active: boolean | null
        products: { name: string } | { name: string }[] | null
      }
    | {
        sku: string
        is_active: boolean | null
        products: { name: string } | { name: string }[] | null
      }[]
    | null
}

const earliest = (a: Date, b: Date): Date => (a.getTime() <= b.getTime() ? a : b)

const salesWindowStart = (now: Date = new Date()): Date =>
  earliest(jakartaStartOfMonth(now), addDays(jakartaStartOfDay(now), -6))

const fetchSalesSince = async (iso: string): Promise<SaleRow[]> => {
  const { data, error } = await supabase
    .from('sales')
    .select('grand_total, transaction_date')
    .is('voided_at', null)
    .is('deleted_at', null)
    .gte('transaction_date', iso)

  if (error) throw new Error(error.message)
  return (data ?? []) as unknown as SaleRow[]
}

const first = <T>(value: T | T[] | null | undefined): T | null =>
  Array.isArray(value) ? (value[0] ?? null) : (value ?? null)

export const dashboardService = {
  getSummary: async (): Promise<DashboardSummary> => {
    const now = new Date()
    const todayYmd = jakartaDateString(now)
    const monthPrefix = jakartaYearMonth(todayYmd)

    const [productRes, itemsRes, sales] = await Promise.all([
      supabase
        .from('product_variants')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true)
        .is('deleted_at', null),
      supabase
        .from('inventory_items')
        .select('product_variant_id, product_variants!inner(cost_price)')
        .eq('status', 'AVAILABLE')
        .is('deleted_at', null),
      fetchSalesSince(salesWindowStart(now).toISOString()),
    ])

    if (productRes.error) throw new Error(productRes.error.message)
    if (itemsRes.error) throw new Error(itemsRes.error.message)

    const availableRows = (itemsRes.data ?? []) as unknown as CostRow[]

    const totalStock = availableRows.length
    const inventoryValue = availableRows.reduce((sum, row) => {
      const variant = first(row.product_variants)
      return sum + Number(variant?.cost_price ?? 0)
    }, 0)

    let todaySales = 0
    let monthlySales = 0
    for (const sale of sales) {
      const ymd = jakartaDateString(new Date(sale.transaction_date))
      const total = Number(sale.grand_total) || 0
      if (ymd === todayYmd) todaySales += total
      if (jakartaYearMonth(ymd) === monthPrefix) monthlySales += total
    }

    return {
      totalProducts: productRes.count ?? 0,
      totalStock,
      inventoryValue,
      todaySales,
      monthlySales,
    }
  },

  getSalesTrend: async (): Promise<SalesTrendPoint[]> => {
    const dates = lastNDates(7)
    const totals = new Map<string, number>(dates.map((date) => [date, 0]))

    const sales = await fetchSalesSince(salesWindowStart().toISOString())

    for (const sale of sales) {
      const ymd = jakartaDateString(new Date(sale.transaction_date))
      if (!totals.has(ymd)) continue
      totals.set(ymd, (totals.get(ymd) ?? 0) + (Number(sale.grand_total) || 0))
    }

    return dates.map((date) => ({
      date,
      label: jakartaDayLabel(date),
      total: totals.get(date) ?? 0,
    }))
  },

  getStockMovement: async (): Promise<StockMovementPoint[]> => {
    const dates = lastNDates(7)
    const buckets = new Map<string, { stockIn: number; stockOut: number }>(
      dates.map((date) => [date, { stockIn: 0, stockOut: 0 }])
    )

    const start = addDays(jakartaStartOfDay(), -6)

    const { data, error } = await supabase
      .from('inventory_transactions')
      .select('transaction_type, qty_change, created_at')
      .is('deleted_at', null)
      .gte('created_at', start.toISOString())

    if (error) throw new Error(error.message)

    const rows = (data ?? []) as unknown as {
      transaction_type: string
      qty_change: number
      created_at: string
    }[]

    for (const row of rows) {
      const ymd = jakartaDateString(new Date(row.created_at))
      const bucket = buckets.get(ymd)
      if (!bucket) continue
      const qty = Number(row.qty_change) || 0
      if (qty >= 0) bucket.stockIn += qty
      else bucket.stockOut += Math.abs(qty)
    }

    return dates.map((date) => {
      const bucket = buckets.get(date) ?? { stockIn: 0, stockOut: 0 }
      return {
        date,
        label: jakartaDayLabel(date),
        stockIn: bucket.stockIn,
        stockOut: bucket.stockOut,
      }
    })
  },

  getLowStock: async (): Promise<LowStockProduct[]> => {
    const { data, error } = await supabase
      .from('inventory')
      .select(`
        variant_id, quantity, minimum_stock,
        product_variants!inner(
          sku, is_active,
          products!inner(name)
        )
      `)
      .is('deleted_at', null)

    if (error) throw new Error(error.message)

    const rows = (data ?? []) as unknown as LowStockRow[]

    return rows
      .map((row) => {
        const variant = first(row.product_variants)
        const product = first(variant?.products)
        const quantity = Number(row.quantity) || 0
        const minimumStock = Number(row.minimum_stock) || 0
        return {
          variantId: row.variant_id,
          productName: product?.name ?? variant?.sku ?? '',
          sku: variant?.sku ?? '',
          stock: quantity,
          minimumStock,
          isActive: variant?.is_active !== false,
        }
      })
      .filter((row) => row.isActive && row.stock <= row.minimumStock)
      .sort((a, b) => a.stock - b.stock || b.minimumStock - a.minimumStock)
      .map<LowStockProduct>((row) => ({
        variantId: row.variantId,
        productName: row.productName,
        sku: row.sku,
        stock: row.stock,
        minimumStock: row.minimumStock,
        status: row.stock <= 0 ? 'Out of Stock' : 'Low Stock',
      }))
  },
}
