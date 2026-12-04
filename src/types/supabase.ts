export interface Role {
  id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface User {
  id: string
  role_id: string
  full_name: string
  email: string
  phone: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Category {
  id: string
  category_code: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Product {
  id: string
  category_id: string
  vendor_id: string | null
  name: string
  description: string | null
  status: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface ProductVariant {
  id: string
  product_id: string
  sku: string
  barcode: string | null
  color: string | null
  size: string | null
  cost_price: number
  selling_price: number
  image_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Vendor {
  id: string
  vendor_code: string
  name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Customer {
  id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  member_code: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Inventory {
  id: string
  variant_id: string
  quantity: number
  minimum_stock: number
  maximum_stock: number | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface InventoryTransaction {
  id: string
  variant_id: string
  transaction_type: string
  reference_type: string
  reference_id: string
  qty_before: number
  qty_change: number
  qty_after: number
  notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Purchase {
  id: string
  vendor_id: string
  invoice_number: string
  purchase_date: string
  status: string
  total_amount: number
  created_by: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface PurchaseItem {
  id: string
  purchase_id: string
  variant_id: string
  qty: number
  unit_cost: number
  subtotal: number
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface Sale {
  id: string
  invoice_number: string
  customer_id: string | null
  cashier_id: string
  transaction_date: string
  subtotal: number
  discount: number
  tax: number
  grand_total: number
  payment_status: string
  voided_at: string | null
  voided_by: string | null
  void_reason: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface SaleItem {
  id: string
  sale_id: string
  variant_id: string
  inventory_item_id: string
  qty: number
  selling_price: number
  discount: number
  subtotal: number
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface InvoiceSequence {
  prefix: string
  last_number: number
}

export interface Payment {
  id: string
  sale_id: string
  payment_method: string
  payment_amount: number
  reference_number: string | null
  payment_date: string
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface InventoryItemRecord {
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
  stock_in_date: string
  printed_count: number
  printed_at: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface ItemHistory {
  id: string
  item_id: string
  variant_id: string
  old_status: string | null
  new_status: string
  changed_by: string | null
  notes: string | null
  created_at: string
}

export interface ActivityLog {
  id: string
  user_id: string | null
  module: string
  action: string
  reference_table: string | null
  reference_id: string | null
  description: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface StockOpname {
  id: string
  opname_date: string
  status: string
  notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface StockOpnameItem {
  id: string
  stock_opname_id: string
  variant_id: string
  expected_qty: number
  actual_qty: number
  difference: number
  notes: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export interface QRSequence {
  sku: string
  last_number: number
}

export interface SKUSequence {
  prefix: string
  last_number: number
}
