import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useUpdateCustomer } from '@/features/customers/hooks/useUpdateCustomer'
import type { CustomerItem } from '@/features/customers/types/Customer'

const editSchema = z.object({
  name: z.string().min(1, 'Nama pelanggan harus diisi'),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  member_code: z.string().optional(),
})

type EditFormData = z.infer<typeof editSchema>

interface EditCustomerModalProps {
  open: boolean
  customer: CustomerItem | null
  onClose: () => void
}

export const EditCustomerModal = ({ open, customer, onClose }: EditCustomerModalProps) => {
  const updateCustomer = useUpdateCustomer()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditFormData>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: '', phone: '', email: '', address: '', member_code: '' },
  })

  useEffect(() => {
    if (customer) {
      reset({
        name: customer.name,
        phone: customer.phone ?? '',
        email: customer.email ?? '',
        address: customer.address ?? '',
        member_code: customer.member_code ?? '',
      })
    }
  }, [customer, reset])

  const onSubmit = async (data: EditFormData) => {
    if (!customer) return
    await updateCustomer.mutateAsync({
      id: customer.id,
      name: data.name,
      phone: data.phone || null,
      email: data.email || null,
      address: data.address || null,
      member_code: data.member_code || null,
    })
    onClose()
  }

  if (!open || !customer) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Edit Pelanggan</h2>
          <button onClick={onClose} aria-label="Tutup">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input id="name" label="Nama Pelanggan" placeholder="Masukkan nama" error={errors.name?.message} {...register('name')} />
          <Input id="phone" label="No. Telepon" placeholder="Masukkan nomor telepon" error={errors.phone?.message} {...register('phone')} />
          <Input id="email" label="Email" placeholder="Masukkan email" error={errors.email?.message} {...register('email')} />
          <Input id="address" label="Alamat" placeholder="Masukkan alamat" error={errors.address?.message} {...register('address')} />
          <Input id="member_code" label="Kode Member" placeholder="Masukkan kode member (opsional)" error={errors.member_code?.message} {...register('member_code')} />

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={updateCustomer.isPending}>
              {updateCustomer.isPending ? <><Loader2 size={16} className="mr-2 animate-spin" />Menyimpan...</> : 'Simpan'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
