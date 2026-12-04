import { supabase } from '@/lib/supabase'
import { generateSkus } from '@/lib/generateSku'
import type {
  ProductRow,
  ProductItem,
  CreateProductPayload,
  UpdateProductPayload,
  ProductVariantRow,
  ProductDetail,
} from '@/features/products/types/Product'

const mapRow = (row: ProductRow): ProductItem => {
  const cat = Array.isArray(row.categories) ? row.categories[0] : (row.categories as { name: string } | null)
  const ven = Array.isArray(row.vendors) ? row.vendors[0] : (row.vendors as { name: string } | null)
  return {
    id: row.id,
    category_id: row.category_id,
    category_name: cat?.name ?? '',
    vendor_id: row.vendor_id,
    vendor_name: ven?.name ?? null,
    name: row.name,
    description: row.description,
    status: row.status,
    created_at: row.created_at,
  }
}

export const productService = {

  getProducts: async (): Promise<ProductItem[]> => {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(name, category_code), vendors(name, vendor_code)')
      .is('deleted_at', null)
      .order('name', { ascending: true })

    if (error) {
      console.error('[productService.getProducts]', error)
      throw new Error(error.message)
    }
    return (data as unknown as ProductRow[]).map(mapRow)
  },

  getProductsForSelect: async (): Promise<{ id: string; name: string }[]> => {
    const { data, error } = await supabase
      .from('products')
      .select('id, name')
      .is('deleted_at', null)
      .eq('status', 'active')
      .order('name', { ascending: true })

    if (error) throw new Error(error.message)
    return data ?? []
  },

  getProductDetail: async (id: string): Promise<ProductDetail> => {
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('*, categories(category_code), vendors(vendor_code)')
      .eq('id', id)
      .is('deleted_at', null)
      .single()

    if (productError) throw new Error(productError.message)

    const { data: variants, error: variantError } = await supabase
      .from('product_variants')
      .select('*')
      .eq('product_id', id)
      .is('deleted_at', null)
      .order('sku', { ascending: true })

    if (variantError) throw new Error(variantError.message)

    return {
      ...(product as ProductDetail),
      variants: (variants ?? []) as ProductVariantRow[],
    }
  },

  createProduct: async (input: CreateProductPayload): Promise<void> => {
    const { data: catData } = await supabase
      .from('categories')
      .select('category_code')
      .eq('id', input.category_id)
      .single()

    const categoryCode = (catData as { category_code: string } | null)?.category_code ?? 'XX'

    let vendorCode = 'XX'
    if (input.vendor_id) {
      const { data: venData } = await supabase
        .from('vendors')
        .select('vendor_code')
        .eq('id', input.vendor_id)
        .single()
      vendorCode = (venData as { vendor_code: string } | null)?.vendor_code ?? 'XX'
    }

    const skus = await generateSkus(categoryCode, vendorCode, input.variants.length)

    const { data: product, error: productError } = await supabase
      .from('products')
      .insert({
        category_id: input.category_id,
        vendor_id: input.vendor_id,
        name: input.name,
        description: input.description,
        status: input.status || 'active',
      })
      .select('id')
      .single()

    if (productError) throw new Error(productError.message)

    const productId = (product as { id: string }).id

    const variantInserts = input.variants.map((v, i) => ({
      product_id: productId,
      sku: skus[i],
      color: v.color || null,
      cost_price: v.cost_price,
      selling_price: v.selling_price,
      image_url: v.image_url || null,
      is_active: v.is_active ?? true,
    }))

    const { error: variantError } = await supabase.from('product_variants').insert(variantInserts)

    if (variantError) {
      await supabase.from('products').update({ deleted_at: new Date().toISOString() }).eq('id', productId)
      throw new Error(`Gagal menyimpan varian: ${variantError.message}`)
    }

    const { data: createdVariants } = await supabase
      .from('product_variants')
      .select('id')
      .eq('product_id', productId)
      .is('deleted_at', null)

    if (createdVariants && createdVariants.length > 0) {
      const inventoryInserts = (createdVariants as { id: string }[]).map((v) => ({
        variant_id: v.id,
        quantity: 0,
        minimum_stock: 0,
      }))

      const { error: invError } = await supabase.from('inventory').insert(inventoryInserts)
      if (invError) {
        await supabase.from('product_variants').update({ deleted_at: new Date().toISOString() }).eq('product_id', productId)
        await supabase.from('products').update({ deleted_at: new Date().toISOString() }).eq('id', productId)
        throw new Error(`Gagal membuat inventory: ${invError.message}`)
      }
    }
  },

  updateProduct: async (input: UpdateProductPayload): Promise<void> => {
    const { error: productError } = await supabase
      .from('products')
      .update({
        category_id: input.category_id,
        vendor_id: input.vendor_id,
        name: input.name,
        description: input.description,
        status: input.status,
      })
      .eq('id', input.id)

    if (productError) throw new Error(productError.message)

    const { data: existingVariants } = await supabase
      .from('product_variants')
      .select('id')
      .eq('product_id', input.id)
      .is('deleted_at', null)

    const existingIds = new Set((existingVariants ?? []).map((v: { id: string }) => v.id))
    const incomingIds = new Set(input.variants.filter((v) => v.id).map((v) => v.id!))

    const idsToDelete = [...existingIds].filter((id) => !incomingIds.has(id))
    if (idsToDelete.length > 0) {
      const now = new Date().toISOString()

      const { error: invDeleteError } = await supabase
        .from('inventory')
        .update({ deleted_at: now })
        .in('variant_id', idsToDelete)

      if (invDeleteError) throw new Error(invDeleteError.message)

      const { error: deleteError } = await supabase
        .from('product_variants')
        .update({ deleted_at: now })
        .in('id', idsToDelete)

      if (deleteError) throw new Error(deleteError.message)
    }

    const toUpdate = input.variants.filter((v) => v.id && existingIds.has(v.id))
    for (const v of toUpdate) {
      const { error: updateError } = await supabase
        .from('product_variants')
        .update({
          color: v.color || null,
          cost_price: v.cost_price,
          selling_price: v.selling_price,
          image_url: v.image_url || null,
          is_active: v.is_active ?? true,
        })
        .eq('id', v.id)

      if (updateError) throw new Error(updateError.message)
    }

    const toInsert = input.variants.filter((v) => !v.id)
    if (toInsert.length > 0) {
      const { data: catData } = await supabase
        .from('categories')
        .select('category_code')
        .eq('id', input.category_id)
        .single()
      const categoryCode = (catData as { category_code: string } | null)?.category_code ?? 'XX'

      let vendorCode = 'XX'
      if (input.vendor_id) {
        const { data: venData } = await supabase
          .from('vendors')
          .select('vendor_code')
          .eq('id', input.vendor_id)
          .single()
        vendorCode = (venData as { vendor_code: string } | null)?.vendor_code ?? 'XX'
      }

      const newSkus = await generateSkus(categoryCode, vendorCode, toInsert.length)

      const variantInserts = toInsert.map((v, i) => ({
        product_id: input.id,
        sku: newSkus[i],
        color: v.color || null,
        cost_price: v.cost_price,
        selling_price: v.selling_price,
        image_url: v.image_url || null,
        is_active: v.is_active ?? true,
      }))

      const { data: insertedVariants, error: insertError } = await supabase
        .from('product_variants')
        .insert(variantInserts)
        .select('id')

      if (insertError) throw new Error(insertError.message)

      if (insertedVariants && insertedVariants.length > 0) {
        const inventoryInserts = (insertedVariants as { id: string }[]).map((v) => ({
          variant_id: v.id,
          quantity: 0,
          minimum_stock: 0,
        }))

        const { error: invInsertError } = await supabase.from('inventory').insert(inventoryInserts)
        if (invInsertError) throw new Error(invInsertError.message)
      }
    }
  },

  deleteProduct: async (id: string): Promise<void> => {
    const now = new Date().toISOString()

    const { data: variants } = await supabase
      .from('product_variants')
      .select('id')
      .eq('product_id', id)
      .is('deleted_at', null)

    if (variants && variants.length > 0) {
      const variantIds = (variants as { id: string }[]).map((v) => v.id)

      const { error: invDeleteError } = await supabase
        .from('inventory')
        .update({ deleted_at: now })
        .in('variant_id', variantIds)

      if (invDeleteError) throw new Error(invDeleteError.message)
    }

    const { error: variantError } = await supabase
      .from('product_variants')
      .update({ deleted_at: now })
      .eq('product_id', id)

    if (variantError) throw new Error(variantError.message)

    const { error: productError } = await supabase
      .from('products')
      .update({ deleted_at: now })
      .eq('id', id)

    if (productError) throw new Error(productError.message)
  },
}
