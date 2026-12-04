import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { productVariantService } from '@/features/product-variants/services/productVariant.service'
import type { CreateProductVariantInput } from '@/features/product-variants/types/ProductVariant'

export const useCreateProductVariant = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateProductVariantInput) => productVariantService.createProductVariant(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product-variants'] })
      toast.success('Varian produk berhasil ditambahkan')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Gagal menambahkan varian produk')
    },
  })
}
