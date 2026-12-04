import { supabase } from '@/lib/supabase'
import { generateSku } from '@/lib/generateSku'
import type { ProductVariantRow, ProductVariantItem, CreateProductVariantInput, UpdateProductVariantInput } from '@/features/product-variants/types/ProductVariant'

const mapRow = (row: ProductVariantRow): ProductVariantItem => {
  const prod = Array.isArray(row.products) ? row.products[0]?.name : (row.products as { name: string } | null)?.name
  return {
    id: row.id,
    product_id: row.product_id,
    product_name: prod ?? '',
    sku: row.sku,
    barcode: row.barcode,
    color: row.color,
    size: row.size,
    cost_price: row.cost_price,
    selling_price: row.selling_price,
    image_url: row.image_url,
    is_active: row.is_active,
    created_at: row.created_at,
  }
}

export const productVariantService = {
  getProductVariants: async (): Promise<ProductVariantItem[]> => {
    const { data, error } = await supabase
      .from('product_variants')
      .select('*, products(name)')
      .is('deleted_at', null)
      .order('sku', { ascending: true })

    if (error) throw new Error(error.message)
    return (data as unknown as ProductVariantRow[]).map(mapRow)
  },

  createProductVariant: async (input: CreateProductVariantInput): Promise<ProductVariantItem> => {
    const { data: catData } = await supabase
      .from('products')
      .select('categories(category_code), vendors(vendor_code)')
      .eq('id', input.product_id)
      .single()

    const rel = catData as unknown as { categories: { category_code: string } | null; vendors: { vendor_code: string } | null } | null
    const categoryCode = rel?.categories?.category_code ?? 'XX'
    const vendorCode = rel?.vendors?.vendor_code ?? 'XX'

    const sku = await generateSku(categoryCode, vendorCode)

    const { data, error } = await supabase
      .from('product_variants')
      .insert({
        product_id: input.product_id,
        sku,
        color: input.color,
        cost_price: input.cost_price,
        selling_price: input.selling_price,
        image_url: input.image_url,
        is_active: input.is_active,
      })
      .select('*, products(name)')
      .single()

    if (error) throw new Error(error.message)

    const variant = mapRow(data as unknown as ProductVariantRow)

    const { error: invError } = await supabase
      .from('inventory')
      .insert({
        variant_id: variant.id,
        quantity: 0,
        minimum_stock: 0,
      })

    if (invError) throw new Error(`Gagal membuat inventory: ${invError.message}`)

    return variant
  },

  updateProductVariant: async (input: UpdateProductVariantInput): Promise<void> => {
    const { error } = await supabase
      .from('product_variants')
      .update({
        color: input.color,
        cost_price: input.cost_price,
        selling_price: input.selling_price,
        image_url: input.image_url,
        is_active: input.is_active,
      })
      .eq('id', input.id)

    if (error) throw new Error(error.message)
  },

  deleteProductVariant: async (id: string): Promise<void> => {
    const now = new Date().toISOString()

    const { error: invError } = await supabase
      .from('inventory')
      .update({ deleted_at: now })
      .eq('variant_id', id)

    if (invError) throw new Error(invError.message)

    const { error } = await supabase
      .from('product_variants')
      .update({ deleted_at: now })
      .eq('id', id)

    if (error) throw new Error(error.message)
  },
}
