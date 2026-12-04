import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, X } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { productService } from '@/features/products/services/product.service'
import { useUpdateProductVariant } from '@/features/product-variants/hooks/useUpdateProductVariant'
import type { ProductVariantItem } from '@/features/product-variants/types/ProductVariant'

const editSchema = z.object({
  product_id: z.string().min(1, 'Produk harus dipilih'),
  color: z.string().optional(),
  cost_price: z.number().min(0, 'Harga modal tidak boleh negatif'),
  selling_price: z.number().min(0, 'Harga jual tidak boleh negatif'),
  image_url: z.string().optional(),
  is_active: z.boolean(),
})

type EditFormData = z.infer<typeof editSchema>

interface EditProductVariantModalProps {
  open: boolean
  variant: ProductVariantItem | null
  onClose: () => void
}

export const EditProductVariantModal = ({ open, variant, onClose }: EditProductVariantModalProps) => {
  const updateVariant = useUpdateProductVariant()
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
  } = useForm<EditFormData>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      product_id: '', color: '',
      cost_price: 0, selling_price: 0, image_url: '', is_active: true,
    },
  })

  useEffect(() => {
    if (variant) {
      reset({
        product_id: variant.product_id,
        color: variant.color ?? '',
        cost_price: variant.cost_price,
        selling_price: variant.selling_price,
        image_url: variant.image_url ?? '',
        is_active: variant.is_active,
      })
    }
  }, [variant, reset])

  const onSubmit = async (data: EditFormData) => {
    if (!variant) return
    await updateVariant.mutateAsync({
      id: variant.id,
      product_id: data.product_id,
      color: data.color || null,
      cost_price: data.cost_price,
      selling_price: data.selling_price,
      image_url: data.image_url || null,
      is_active: data.is_active,
    })
    onClose()
  }

  if (!open || !variant) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-8">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Edit Varian Produk</h2>
          <button onClick={onClose} aria-label="Tutup">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input
            id="product_name"
            label="Produk"
            value={products?.find((p) => p.id === variant.product_id)?.name ?? ''}
            disabled
          />

          <Input
            id="sku"
            label="SKU"
            value={variant.sku}
            disabled
          />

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
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={updateVariant.isPending}>
              {updateVariant.isPending ? <><Loader2 size={16} className="mr-2 animate-spin" />Menyimpan...</> : 'Simpan'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
