import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { inventoryService } from '@/features/inventory/services/inventory.service'
import type { StockInInput } from '@/features/inventory/types/Inventory'

interface StockInParams {
  input: StockInInput
  sku: string
  vendorName: string | null
  sellingPrice: number
}

export const useStockIn = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ input, sku, vendorName, sellingPrice }: StockInParams) =>
      inventoryService.stockIn(input, sku, vendorName, sellingPrice),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] })
      queryClient.invalidateQueries({ queryKey: ['product-variants-for-stock-in'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Stok masuk berhasil dicatat')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Gagal mencatat stok masuk')
    },
  })
}
