import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { inventoryService } from '@/features/inventory/services/inventory.service'

export const useUpdateMinimumStock = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ variantId, minimumStock }: { variantId: string; minimumStock: number }) =>
      inventoryService.updateMinimumStock(variantId, minimumStock),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      queryClient.invalidateQueries({ queryKey: ['product-variants-for-stock-in'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Reorder level berhasil diperbarui')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Gagal memperbarui reorder level')
    },
  })
}
