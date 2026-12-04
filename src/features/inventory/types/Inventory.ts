export interface InventoryItem {
  id: string
  variant_id: string
  sku: string
  product_name: string
  category_name: string
  vendor_name: string | null
  color: string | null
  barcode: string | null
  quantity: number
  minimum_stock: number
  stock_status: 'Normal' | 'Low Stock' | 'Out of Stock'
}

export interface InventoryDetail {
  id: string
  variant_id: string
  sku: string
  product_name: string
  category_name: string
  vendor_name: string | null
  color: string | null
  barcode: string | null
  cost_price: number
  selling_price: number
  quantity: number
  minimum_stock: number
  maximum_stock: number | null
  stock_status: 'Normal' | 'Low Stock' | 'Out of Stock'
  transactions: InventoryTransactionItem[]
  item_summary: {
    available: number
    damaged: number
    lost: number
    sold: number
    returned: number
    total: number
  }
}

export interface InventoryTransactionItem {
  id: string
  transaction_type: string
  qty_before: number
  qty_change: number
  qty_after: number
  notes: string | null
  created_by_name: string | null
  created_at: string
}

export interface StockAdjustmentInput {
  variant_id: string
  qty_change: number
  transaction_type: 'ADJUSTMENT'
  notes: string | null
}

export interface StockOutItemInput {
  variant_id: string
  item_ids: string[]
  reason: 'RUSAK' | 'HILANG'
  notes: string | null
}

export interface InventoryItemType {
  id: string
  inventory_id: string
  product_variant_id: string
  sku: string
  qr_code: string
  serial_number: number
  description: string | null
  vendor_name: string | null
  selling_price: number | null
  status: string
  printed_count: number
  printed_at: string | null
  stock_in_date: string
  created_at: string
  product_name?: string
}

export interface StockInInput {
  variant_id: string
  qty: number
  notes: string | null
  date: string
}

export interface ItemHistoryRecord {
  id: string
  item_id: string
  old_status: string | null
  new_status: string
  notes: string | null
  created_at: string
}

export interface ProductVariantOption {
  variant_id: string
  sku: string
  product_name: string
  category_name: string
  vendor_name: string | null
  quantity: number
  selling_price: number
}
