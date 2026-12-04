import { useQuery } from '@tanstack/react-query'
import { productService } from '@/features/products/services/product.service'

export const useProducts = () => {
  return useQuery({
    queryKey: ['products'],
    queryFn: productService.getProducts,
  })
}
