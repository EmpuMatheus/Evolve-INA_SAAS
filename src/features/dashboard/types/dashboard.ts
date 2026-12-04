export interface DashboardSummary {
  totalProducts: number
  totalStock: number
  inventoryValue: number
  todaySales: number
  monthlySales: number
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
}

export interface LowStockProduct {
  variantId: string
  productName: string
  sku: string
  stock: number
  minimumStock: number
  status: 'Low Stock' | 'Out of Stock'
}
