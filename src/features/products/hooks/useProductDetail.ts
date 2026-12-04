import { useQuery } from '@tanstack/react-query'
import { productService } from '@/features/products/services/product.service'

export const useProductDetail = (id: string | null) => {
  return useQuery({
    queryKey: ['product', id],
    queryFn: () => productService.getProductDetail(id!),
    enabled: !!id,
  })
}
