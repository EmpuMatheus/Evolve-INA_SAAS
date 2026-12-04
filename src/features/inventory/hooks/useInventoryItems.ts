import { useQuery } from '@tanstack/react-query'
import { inventoryService } from '@/features/inventory/services/inventory.service'

export const useInventoryItems = (variantId: string | null, statusFilter?: string, searchQuery?: string) => {
  return useQuery({
    queryKey: ['inventory-items', variantId, statusFilter, searchQuery],
    queryFn: () => inventoryService.getInventoryItems(variantId!, statusFilter, searchQuery),
    enabled: !!variantId,
  })
}
