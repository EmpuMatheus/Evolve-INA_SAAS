import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useUpdateCategory } from '@/features/categories/hooks/useUpdateCategory'
import type { CategoryItem } from '@/features/categories/types/Category'

const editSchema = z.object({
  category_code: z
    .string()
    .min(1, 'Kode kategori wajib diisi')
    .max(2, 'Maksimal 2 karakter')
    .regex(/^[A-Z]+$/, 'Hanya huruf A-Z')
    .transform((v) => v.toUpperCase()),
  name: z.string().min(1, 'Nama kategori harus diisi').max(100, 'Maksimal 100 karakter'),
  description: z.string().optional(),
})

type EditFormData = z.infer<typeof editSchema>

interface EditCategoryModalProps {
  open: boolean
  category: CategoryItem | null
  onClose: () => void
}

export const EditCategoryModal = ({ open, category, onClose }: EditCategoryModalProps) => {
  const updateCategory = useUpdateCategory()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditFormData>({
    resolver: zodResolver(editSchema),
    defaultValues: { category_code: '', name: '', description: '' },
  })

  useEffect(() => {
    if (category) {
      reset({
        category_code: category.category_code,
        name: category.name,
        description: category.description ?? '',
      })
    }
  }, [category, reset])

  const onSubmit = async (data: EditFormData) => {
    if (!category) return
    await updateCategory.mutateAsync({
      id: category.id,
      category_code: data.category_code.toUpperCase(),
      name: data.name,
      description: data.description || null,
    })
    onClose()
  }

  if (!open || !category) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Edit Kategori</h2>
          <button onClick={onClose} aria-label="Tutup">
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
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={updateCategory.isPending}>
              {updateCategory.isPending ? (
                <><Loader2 size={16} className="mr-2 animate-spin" />Menyimpan...</>
              ) : 'Simpan'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
