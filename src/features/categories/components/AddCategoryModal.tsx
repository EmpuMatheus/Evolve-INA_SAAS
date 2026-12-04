import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCreateCategory } from '@/features/categories/hooks/useCreateCategory'

const addSchema = z.object({
  category_code: z
    .string()
    .min(1, 'Kode kategori wajib diisi')
    .max(2, 'Maksimal 2 karakter')
    .regex(/^[A-Z]+$/, 'Hanya huruf A-Z')
    .transform((v) => v.toUpperCase()),
  name: z.string().min(1, 'Nama kategori harus diisi').max(100, 'Maksimal 100 karakter'),
  description: z.string().optional(),
})

type AddFormData = z.infer<typeof addSchema>

interface AddCategoryModalProps {
  open: boolean
  onClose: () => void
}

export const AddCategoryModal = ({ open, onClose }: AddCategoryModalProps) => {
  const createCategory = useCreateCategory()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddFormData>({
    resolver: zodResolver(addSchema),
    defaultValues: { category_code: '', name: '', description: '' },
  })

  const onSubmit = async (data: AddFormData) => {
    await createCategory.mutateAsync({
      category_code: data.category_code.toUpperCase(),
      name: data.name,
      description: data.description || null,
    })
    reset()
    onClose()
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Tambah Kategori</h2>
          <button onClick={handleClose} aria-label="Tutup">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input
            id="category_code"
            label="Kode Kategori *"
            placeholder="2 huruf, contoh: TS"
            error={errors.category_code?.message}
            maxLength={2}
            {...register('category_code', {
              onChange: (e) => { e.target.value = e.target.value.toUpperCase() },
            })}
          />
          <Input
            id="name"
            label="Nama Kategori *"
            placeholder="Masukkan nama kategori"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            id="description"
            label="Deskripsi"
            placeholder="Masukkan deskripsi (opsional)"
            error={errors.description?.message}
            {...register('description')}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Batal
            </Button>
            <Button type="submit" disabled={createCategory.isPending}>
              {createCategory.isPending ? (
                <><Loader2 size={16} className="mr-2 animate-spin" />Menyimpan...</>
              ) : 'Simpan'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
