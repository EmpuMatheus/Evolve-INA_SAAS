import { useQuery } from '@tanstack/react-query'
import { inventoryService } from '@/features/inventory/services/inventory.service'

export const useInventoryDetail = (variantId: string | null) => {
  return useQuery({
    queryKey: ['inventory', 'detail', variantId],
    queryFn: () => inventoryService.getInventoryDetail(variantId!),
    enabled: !!variantId,
  })
}
