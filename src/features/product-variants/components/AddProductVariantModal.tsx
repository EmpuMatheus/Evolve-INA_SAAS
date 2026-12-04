import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, X } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { productService } from '@/features/products/services/product.service'
import { useCreateProductVariant } from '@/features/product-variants/hooks/useCreateProductVariant'

const addSchema = z.object({
  product_id: z.string().min(1, 'Produk harus dipilih'),
  color: z.string().optional(),
  cost_price: z.number().min(0, 'Harga modal tidak boleh negatif'),
  selling_price: z.number().min(0, 'Harga jual tidak boleh negatif'),
  image_url: z.string().optional(),
  is_active: z.boolean(),
})

type AddFormData = z.infer<typeof addSchema>

interface AddProductVariantModalProps {
  open: boolean
  onClose: () => void
}

export const AddProductVariantModal = ({ open, onClose }: AddProductVariantModalProps) => {
  const createVariant = useCreateProductVariant()
  const { data: products } = useQuery({
    queryKey: ['products', 'select'],
    queryFn: productService.getProductsForSelect,
  })

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<AddFormData>({
    resolver: zodResolver(addSchema),
    defaultValues: {
      product_id: '', color: '',
      cost_price: 0, selling_price: 0, image_url: '', is_active: true,
    },
  })

  const onSubmit = async (data: AddFormData) => {
    await createVariant.mutateAsync({
      product_id: data.product_id,
      color: data.color || null,
      cost_price: data.cost_price,
      selling_price: data.selling_price,
      image_url: data.image_url || null,
      is_active: data.is_active,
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
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-8">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Tambah Varian Produk</h2>
          <button onClick={handleClose} aria-label="Tutup">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-card-foreground">Produk</label>
            <Controller
              name="product_id"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <span>{field.value ? products?.find((p) => p.id === field.value)?.name ?? 'Pilih produk' : 'Pilih produk'}</span>
                  </SelectTrigger>
                  <SelectContent>
                    {products?.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.product_id && <p className="text-xs text-danger">{errors.product_id.message}</p>}
          </div>

          <div className="rounded-[8px] border border-dashed border-border bg-muted/50 px-3 py-2 text-xs font-mono text-muted-foreground">
            SKU dibuat otomatis saat disimpan
          </div>

          <Input id="color" label="Warna" placeholder="Masukkan warna (opsional)" error={errors.color?.message} {...register('color')} />

          <div className="grid grid-cols-2 gap-4">
            <Input id="cost_price" label="Harga Modal" type="number" step="0.01" placeholder="0" error={errors.cost_price?.message} {...register('cost_price', { valueAsNumber: true })} />
            <Input id="selling_price" label="Harga Jual" type="number" step="0.01" placeholder="0" error={errors.selling_price?.message} {...register('selling_price', { valueAsNumber: true })} />
          </div>

          <Input id="image_url" label="URL Gambar" placeholder="Masukkan URL gambar (opsional)" error={errors.image_url?.message} {...register('image_url')} />

          <div className="flex items-center gap-3">
            <label htmlFor="is_active" className="text-sm font-medium text-card-foreground">Aktif</label>
            <Controller
              name="is_active"
              control={control}
              render={({ field }) => (
                <input
                  id="is_active"
                  type="checkbox"
                  className="h-5 w-5 rounded-[6px] border-border accent-primary"
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                />
              )}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={handleClose}>Batal</Button>
            <Button type="submit" disabled={createVariant.isPending}>
              {createVariant.isPending ? <><Loader2 size={16} className="mr-2 animate-spin" />Menyimpan...</> : 'Simpan'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
