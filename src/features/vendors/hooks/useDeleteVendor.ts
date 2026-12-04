import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { vendorService } from '@/features/vendors/services/vendor.service'

export const useDeleteVendor = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => vendorService.deleteVendor(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] })
      toast.success('Vendor berhasil dihapus')
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Gagal menghapus vendor')
    },
  })
}
