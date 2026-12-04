import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { inventoryService } from '@/features/inventory/services/inventory.service'
import type { StockAdjustmentInput, StockOutItemInput } from '@/features/inventory/types/Inventory'

export const useStockAdjustment = () => {
  const queryClient = useQueryClient()

  const adjustMutation = useMutation({
    mutationFn: (input: StockAdjustmentInput) => inventoryService.adjustStock(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] })
      queryClient.invalidateQueries({ queryKey: ['product-variants-for-stock-in'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Stok berhasil disesuaikan')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Gagal menyesuaikan stok')
    },
  })

  const stockOutMutation = useMutation({
    mutationFn: (input: StockOutItemInput) => inventoryService.stockOutItems(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] })
      queryClient.invalidateQueries({ queryKey: ['product-variants-for-stock-in'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('Stok keluar berhasil dicatat')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Gagal mencatat stok keluar')
    },
  })

  return { adjustMutation, stockOutMutation }
}
