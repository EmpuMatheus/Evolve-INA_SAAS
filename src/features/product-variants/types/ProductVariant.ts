export interface ProductVariantRow {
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
  products: { name: string } | { name: string }[] | null
}

export interface ProductVariantItem {
  id: string
  product_id: string
  product_name: string
  sku: string
  barcode: string | null
  color: string | null
  size: string | null
  cost_price: number
  selling_price: number
  image_url: string | null
  is_active: boolean
  created_at: string
}

export interface CreateProductVariantInput {
  product_id: string
  color: string | null
  cost_price: number
  selling_price: number
  image_url: string | null
  is_active: boolean
}

export interface UpdateProductVariantInput {
  id: string
  product_id: string
  color: string | null
  cost_price: number
  selling_price: number
  image_url: string | null
  is_active: boolean
}
