import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { vendorService } from '@/features/vendors/services/vendor.service'
import type { UpdateVendorInput } from '@/features/vendors/types/Vendor'

export const useUpdateVendor = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateVendorInput) => vendorService.updateVendor(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] })
      toast.success('Vendor berhasil diperbarui')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Gagal memperbarui vendor')
    },
  })
}
