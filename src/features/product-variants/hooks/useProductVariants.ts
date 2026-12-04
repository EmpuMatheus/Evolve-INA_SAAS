import { useQuery } from '@tanstack/react-query'
import { productVariantService } from '@/features/product-variants/services/productVariant.service'

export const useProductVariants = () => {
  return useQuery({
    queryKey: ['product-variants'],
    queryFn: productVariantService.getProductVariants,
  })
}
