import { supabase } from '@/lib/supabase'

const formatRunningNumber = (num: number): string => String(num).padStart(5, '0')

export async function generateSkus(
  categoryCode: string,
  vendorCode: string,
  count: number
): Promise<string[]> {
  const prefix = `${categoryCode}-${vendorCode}`

  const { data, error } = await supabase
    .rpc('next_sku_seq', { p_prefix: prefix })

  if (error) throw new Error(error.message)

  const startNum = data as number

  const skus: string[] = []
  for (let i = 0; i < count; i++) {
    const seqNum = startNum + i
    skus.push(`${prefix}-${formatRunningNumber(seqNum)}`)
  }

  const { data: existing } = await supabase
    .from('product_variants')
    .select('sku')
    .in('sku', skus)

  if (existing && existing.length > 0) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data: retryData, error: retryError } = await supabase
        .rpc('next_sku_seq', { p_prefix: prefix })

      if (retryError) throw new Error(retryError.message)

      const retryStart = retryData as number + (attempt * count)
      const retrySkus: string[] = []
      for (let i = 0; i < count; i++) {
        retrySkus.push(`${prefix}-${formatRunningNumber(retryStart + i)}`)
      }

      const { data: retryExisting } = await supabase
        .from('product_variants')
        .select('sku')
        .in('sku', retrySkus)

      if (!retryExisting || retryExisting.length === 0) {
        return retrySkus
      }
    }

    throw new Error('Gagal generate SKU unik setelah 3 percobaan')
  }

  return skus
}

export async function generateSku(
  categoryCode: string,
  vendorCode: string
): Promise<string> {
  const skus = await generateSkus(categoryCode, vendorCode, 1)
  return skus[0]
}
