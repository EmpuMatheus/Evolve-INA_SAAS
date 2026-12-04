export interface ProductRow {
  id: string
  category_id: string
  vendor_id: string | null
  name: string
  description: string | null
  status: string
  created_at: string
  updated_at: string
  categories: { name: string; category_code: string } | { name: string; category_code: string }[] | null
  vendors: { name: string; vendor_code: string } | { name: string; vendor_code: string }[] | null
}

export interface ProductItem {
  id: string
  category_id: string
  category_name: string
  vendor_id: string | null
  vendor_name: string | null
  name: string
  description: string | null
  status: string
  created_at: string
}

export interface ProductVariantForm {
  id?: string
  sku?: string
  color?: string
  cost_price: number
  selling_price: number
  image_url?: string
  is_active: boolean
}

export interface CreateProductPayload {
  category_id: string
  vendor_id: string | null
  name: string
  description: string | null
  status: string
  variants: ProductVariantForm[]
}

export interface UpdateProductPayload {
  id: string
  category_id: string
  vendor_id: string | null
  name: string
  description: string | null
  status: string
  variants: ProductVariantForm[]
}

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
}

export interface ProductDetail {
  id: string
  category_id: string
  vendor_id: string | null
  name: string
  description: string | null
  status: string
  created_at: string
  updated_at: string
  variants: ProductVariantRow[]
}
