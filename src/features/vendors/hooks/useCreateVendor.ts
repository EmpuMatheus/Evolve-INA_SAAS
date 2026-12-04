import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { vendorService } from '@/features/vendors/services/vendor.service'
import type { CreateVendorInput } from '@/features/vendors/types/Vendor'

export const useCreateVendor = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateVendorInput) => vendorService.createVendor(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] })
      toast.success('Vendor berhasil ditambahkan')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Gagal menambahkan vendor')
    },
  })
}
