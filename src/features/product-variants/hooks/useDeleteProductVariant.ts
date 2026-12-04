import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { productVariantService } from '@/features/product-variants/services/productVariant.service'

export const useDeleteProductVariant = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => productVariantService.deleteProductVariant(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product-variants'] })
      toast.success('Varian produk berhasil dihapus')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Gagal menghapus varian produk')
    },
  })
}
