import { supabase } from '@/lib/supabase'
import type {
  DashboardAnalytics,
  DashboardPeriod,
  DashboardRealtimeSummary,
  BestSellingProduct,
  PaymentMethodSummary,
  SalesTrendPoint,
  StockMovementPoint,
  LowStockProduct,
} from '@/features/dashboard/types/dashboard'
import { jakartaMonthRange } from '@/features/dashboard/lib/date'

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

interface RawTrendPoint {
  date: string
  total: number | string
}

interface RawMovementPoint {
  date: string
  stockIn: number | string
  stockOut: number | string
  adjustment: number | string
}

interface RawBestSelling {
  variantId: string
  productName: string
  sku: string
  qty: number | string
  revenue: number | string
}

interface RawPaymentMethod {
  method: string
  amount: number | string
  count: number | string
}

interface RawDashboardPeriod {
  totalRevenue: number | string
  totalDiscount: number | string
  totalTransactions: number | string
  averageTransactionValue: number | string
  trend: RawTrendPoint[] | null
  stockMovement: RawMovementPoint[] | null
  bestSelling: RawBestSelling[] | null
  paymentMethods: RawPaymentMethod[] | null
}

interface QueryError {
  message: string
  code?: string
  details?: string | null
  hint?: string | null
}

const logQueryError = (scope: string, error: QueryError): void => {
  console.error(`[dashboard:${scope}]`, {
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint,
  })
}

const first = <T>(value: T | T[] | null | undefined): T | null =>
  Array.isArray(value) ? (value[0] ?? null) : (value ?? null)

const dayLabel = (ymd: string): string => String(Number(ymd.slice(8, 10)))

export const dashboardService = {
  getRealtimeSummary: async (): Promise<DashboardRealtimeSummary> => {
    const [productRes, itemsRes] = await Promise.all([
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
    ])

    if (productRes.error) {
      logQueryError('realtime-products', productRes.error)
      throw new Error(productRes.error.message)
    }
    if (itemsRes.error) {
      logQueryError('realtime-inventory', itemsRes.error)
      throw new Error(itemsRes.error.message)
    }

    const availableRows = (itemsRes.data ?? []) as unknown as CostRow[]
    const inventoryValue = availableRows.reduce((sum, row) => {
      const variant = first(row.product_variants)
      return sum + Number(variant?.cost_price ?? 0)
    }, 0)

    return {
      totalProducts: productRes.count ?? 0,
      totalStock: availableRows.length,
      inventoryValue,
    }
  },

  getPeriodAnalytics: async (period: DashboardPeriod): Promise<DashboardAnalytics> => {
    const { start, end } = jakartaMonthRange(period.year, period.month)

    const { data, error } = await supabase.rpc('get_dashboard_period', {
      p_start: start.toISOString(),
      p_end: end.toISOString(),
    })

    if (error) {
      logQueryError('period', error)
      throw new Error(error.message)
    }

    const row = (data ?? {}) as RawDashboardPeriod

    const trend: SalesTrendPoint[] = (row.trend ?? []).map((point) => ({
      date: point.date,
      label: dayLabel(point.date),
      total: Number(point.total) || 0,
    }))

    const stockMovement: StockMovementPoint[] = (row.stockMovement ?? []).map((point) => ({
      date: point.date,
      label: dayLabel(point.date),
      stockIn: Number(point.stockIn) || 0,
      stockOut: Number(point.stockOut) || 0,
      adjustment: Number(point.adjustment) || 0,
    }))

    const bestSelling: BestSellingProduct[] = (row.bestSelling ?? []).map((item) => ({
      variantId: item.variantId,
      productName: item.productName,
      sku: item.sku,
      qty: Number(item.qty) || 0,
      revenue: Number(item.revenue) || 0,
    }))

    const paymentMethods: PaymentMethodSummary[] = (row.paymentMethods ?? []).map((item) => ({
      method: item.method,
      amount: Number(item.amount) || 0,
      count: Number(item.count) || 0,
    }))

    return {
      totalRevenue: Number(row.totalRevenue) || 0,
      totalDiscount: Number(row.totalDiscount) || 0,
      totalTransactions: Number(row.totalTransactions) || 0,
      averageTransactionValue: Number(row.averageTransactionValue) || 0,
      trend,
      stockMovement,
      bestSelling,
      paymentMethods,
    }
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

    if (error) {
      logQueryError('low-stock', error)
      throw new Error(error.message)
    }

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
