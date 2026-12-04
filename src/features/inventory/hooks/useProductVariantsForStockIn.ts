import { useQuery } from '@tanstack/react-query'
import { inventoryService } from '@/features/inventory/services/inventory.service'

export const useProductVariantsForStockIn = () => {
  return useQuery({
    queryKey: ['product-variants-for-stock-in'],
    queryFn: inventoryService.getProductVariantsForStockIn,
  })
}
