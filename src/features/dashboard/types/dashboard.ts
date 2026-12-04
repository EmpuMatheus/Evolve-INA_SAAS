export interface DashboardPeriod {
  year: number
  month: number
}

export interface DashboardRealtimeSummary {
  totalProducts: number
  totalStock: number
  inventoryValue: number
}

export interface SalesTrendPoint {
  date: string
  label: string
  total: number
}

export interface StockMovementPoint {
  date: string
  label: string
  stockIn: number
  stockOut: number
  adjustment: number
}

export interface BestSellingProduct {
  variantId: string
  productName: string
  sku: string
  qty: number
  revenue: number
}

export interface PaymentMethodSummary {
  method: string
  amount: number
  count: number
}

export interface DashboardAnalytics {
  totalRevenue: number
  totalDiscount: number
  totalTransactions: number
  averageTransactionValue: number
  trend: SalesTrendPoint[]
  stockMovement: StockMovementPoint[]
  bestSelling: BestSellingProduct[]
  paymentMethods: PaymentMethodSummary[]
}

export interface LowStockProduct {
  variantId: string
  productName: string
  sku: string
  stock: number
  minimumStock: number
  status: 'Low Stock' | 'Out of Stock'
}
