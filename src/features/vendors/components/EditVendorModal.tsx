import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useUpdateVendor } from '@/features/vendors/hooks/useUpdateVendor'
import type { VendorItem } from '@/features/vendors/types/Vendor'

const editSchema = z.object({
  vendor_code: z
    .string()
    .min(1, 'Kode vendor wajib diisi')
    .max(3, 'Maksimal 3 karakter')
    .regex(/^[A-Z]+$/, 'Hanya huruf A-Z')
    .transform((v) => v.toUpperCase()),
  name: z.string().min(1, 'Nama vendor harus diisi').max(100, 'Maksimal 100 karakter'),
  contact_person: z.string().optional(),
  phone: z.string().regex(/^[0-9]+$/, 'Hanya angka').min(8, 'Minimal 8 digit').optional().or(z.literal('')),
  email: z.string().email('Format email tidak valid').optional().or(z.literal('')),
  address: z.string().optional(),
})

type EditFormData = z.infer<typeof editSchema>

interface EditVendorModalProps {
  open: boolean
  vendor: VendorItem | null
  onClose: () => void
}

export const EditVendorModal = ({ open, vendor, onClose }: EditVendorModalProps) => {
  const updateVendor = useUpdateVendor()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditFormData>({
    resolver: zodResolver(editSchema),
    defaultValues: { vendor_code: '', name: '', contact_person: '', phone: '', email: '', address: '' },
  })

  useEffect(() => {
    if (vendor) {
      reset({
        vendor_code: vendor.vendor_code,
        name: vendor.name,
        contact_person: vendor.contact_person ?? '',
        phone: vendor.phone ?? '',
        email: vendor.email ?? '',
        address: vendor.address ?? '',
      })
    }
  }, [vendor, reset])

  const onSubmit = async (data: EditFormData) => {
    if (!vendor) return
    await updateVendor.mutateAsync({
      id: vendor.id,
      vendor_code: data.vendor_code.toUpperCase(),
      name: data.name,
      contact_person: data.contact_person || null,
      phone: data.phone || null,
      email: data.email || null,
      address: data.address || null,
    })
    onClose()
  }

  if (!open || !vendor) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Edit Vendor</h2>
          <button onClick={onClose} aria-label="Tutup">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input
            id="vendor_code"
            label="Kode Vendor *"
            placeholder="3 huruf, contoh: EVO"
            error={errors.vendor_code?.message}
            maxLength={3}
            {...register('vendor_code', {
              onChange: (e) => { e.target.value = e.target.value.toUpperCase() },
            })}
          />
          <Input id="name" label="Nama Vendor *" placeholder="Masukkan nama vendor" error={errors.name?.message} {...register('name')} />
          <Input id="contact_person" label="Kontak Person" placeholder="Masukkan kontak person" error={errors.contact_person?.message} {...register('contact_person')} />
          <Input id="phone" label="No. Telepon" placeholder="Masukkan nomor telepon" error={errors.phone?.message} {...register('phone')} />
          <Input id="email" label="Email" placeholder="Masukkan email" error={errors.email?.message} {...register('email')} />
          <Input id="address" label="Alamat" placeholder="Masukkan alamat" error={errors.address?.message} {...register('address')} />

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={updateVendor.isPending}>
              {updateVendor.isPending ? <><Loader2 size={16} className="mr-2 animate-spin" />Menyimpan...</> : 'Simpan'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
