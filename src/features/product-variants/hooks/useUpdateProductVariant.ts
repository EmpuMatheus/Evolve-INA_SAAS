import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { productVariantService } from '@/features/product-variants/services/productVariant.service'
import type { UpdateProductVariantInput } from '@/features/product-variants/types/ProductVariant'

export const useUpdateProductVariant = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateProductVariantInput) => productVariantService.updateProductVariant(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product-variants'] })
      toast.success('Varian produk berhasil diperbarui')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Gagal memperbarui varian produk')
    },
  })
}
