import { useEffect, useMemo } from 'react'
import { useForm, Controller, useFieldArray, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, X, Plus, Trash2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { categoryService } from '@/features/categories/services/category.service'
import { vendorService } from '@/features/vendors/services/vendor.service'
import { useProductDetail } from '@/features/products/hooks/useProductDetail'
import { useUpdateProduct } from '@/features/products/hooks/useUpdateProduct'
import type { ProductItem, ProductVariantForm } from '@/features/products/types/Product'

const variantSchema = z.object({
  id: z.string().optional(),
  color: z.string().optional(),
  cost_price: z.number().min(0, 'Harga modal tidak boleh negatif'),
  selling_price: z.number().min(0, 'Harga jual tidak boleh negatif'),
  image_url: z.string().optional(),
  is_active: z.boolean(),
})

const editSchema = z.object({
  category_id: z.string().min(1, 'Kategori harus dipilih'),
  vendor_id: z.string().optional(),
  name: z.string().min(1, 'Nama produk harus diisi'),
  description: z.string().optional(),
  status: z.string().min(1),
  variants: z.array(variantSchema).min(1, 'Minimal harus ada 1 varian'),
})

type EditFormData = z.infer<typeof editSchema>

interface EditProductModalProps {
  open: boolean
  product: ProductItem | null
  onClose: () => void
}

const defaultVariant: ProductVariantForm = {
  color: '',
  cost_price: 0,
  selling_price: 0,
  image_url: '',
  is_active: true,
}

export const EditProductModal = ({ open, product, onClose }: EditProductModalProps) => {
  const updateProduct = useUpdateProduct()
  const { data: detail, isLoading: detailLoading } = useProductDetail(product?.id ?? null)

  const { data: categories } = useQuery({
    queryKey: ['categories', 'select'],
    queryFn: categoryService.getCategoriesForSelect,
  })
  const { data: vendors } = useQuery({
    queryKey: ['vendors', 'select'],
    queryFn: vendorService.getVendorsForSelect,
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
      category_id: '',
      vendor_id: '',
      name: '',
      description: '',
      status: 'active',
      variants: [defaultVariant],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'variants',
  })

  const selectedCategoryId = useWatch({ control, name: 'category_id' })
  const selectedVendorId = useWatch({ control, name: 'vendor_id' })

  const skuPrefix = useMemo(() => {
    const cat = categories?.find((c) => c.id === selectedCategoryId)
    const ven = vendors?.find((v) => v.id === selectedVendorId)
    return `${cat?.category_code ?? 'XX'}-${ven?.vendor_code ?? 'XX'}-`
  }, [categories, vendors, selectedCategoryId, selectedVendorId])

  useEffect(() => {
    if (detail) {
      reset({
        category_id: detail.category_id,
        vendor_id: detail.vendor_id ?? '',
        name: detail.name,
        description: detail.description ?? '',
        status: detail.status,
        variants: detail.variants.length > 0
          ? detail.variants.map((v) => ({
              id: v.id,
              color: v.color ?? '',
              cost_price: v.cost_price,
              selling_price: v.selling_price,
              image_url: v.image_url ?? '',
              is_active: v.is_active,
            }))
          : [defaultVariant],
      })
    }
  }, [detail, reset])

  const onSubmit = async (data: EditFormData) => {
    if (!product) return
    await updateProduct.mutateAsync({
      id: product.id,
      category_id: data.category_id,
      vendor_id: data.vendor_id || null,
      name: data.name,
      description: data.description || null,
      status: data.status,
      variants: data.variants,
    })
    onClose()
  }

  if (!open || !product) return null

  if (detailLoading) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
        <div className="flex items-center gap-3 rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
          <Loader2 size={20} className="animate-spin" />
          <span className="text-sm">Memuat data produk...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-8">
      <div className="w-full max-w-2xl rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Edit Produk</h2>
          <button onClick={onClose} aria-label="Tutup">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-card-foreground">Kategori *</label>
              <Controller
                name="category_id"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <span>{field.value ? categories?.find((c) => c.id === field.value)?.name ?? 'Pilih kategori' : 'Pilih kategori'}</span>
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.category_code} - {cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.category_id && <p className="text-xs text-danger">{errors.category_id.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-card-foreground">Vendor</label>
              <Controller
                name="vendor_id"
                control={control}
                render={({ field }) => (
                  <Select value={field.value ?? ''} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <span>{field.value ? vendors?.find((v) => v.id === field.value)?.name ?? 'Pilih vendor' : 'Pilih vendor'}</span>
                    </SelectTrigger>
                    <SelectContent>
                      {vendors?.map((v) => (
                        <SelectItem key={v.id} value={v.id}>{v.vendor_code} - {v.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <Input id="name" label="Nama Produk *" placeholder="Masukkan nama produk" error={errors.name?.message} {...register('name')} />
          <Input id="description" label="Deskripsi" placeholder="Masukkan deskripsi (opsional)" error={errors.description?.message} {...register('description')} />

          <div className="space-y-1">
            <label className="text-sm font-medium text-card-foreground">Status</label>
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <span>{field.value === 'active' ? 'Active' : 'Inactive'}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <hr className="border-border" />

          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Varian Produk</h3>
            <Button type="button" variant="outline" size="sm" onClick={() => append(defaultVariant)}>
              <Plus size={14} className="mr-1" />Tambah Varian
            </Button>
          </div>

          {errors.variants && !Array.isArray(errors.variants) && (
            <p className="text-xs text-danger">{errors.variants.message}</p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground text-xs">
                  <th className="min-w-[160px] px-2 py-2 font-medium">SKU</th>
                  <th className="min-w-[80px] px-2 py-2 font-medium">Color</th>
                  <th className="min-w-[100px] px-2 py-2 font-medium">Cost Price *</th>
                  <th className="min-w-[100px] px-2 py-2 font-medium">Selling Price *</th>
                  <th className="min-w-[80px] px-2 py-2 font-medium">Image</th>
                  <th className="w-10 px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {fields.map((field, index) => {
                  const isExisting = !!(field as { id?: string }).id
                  return (
                    <tr key={field.id} className="border-b border-border">
                      <td className="px-2 py-1">
                        {isExisting ? (
                          <div className="h-8 flex items-center rounded-[8px] border border-border bg-muted/30 px-2 text-xs font-mono text-card-foreground">
                            {detail?.variants.find((v) => v.id === (field as { id?: string }).id)?.sku ?? skuPrefix + 'XXXXX'}
                          </div>
                        ) : (
                          <div className="h-8 flex items-center rounded-[8px] border border-dashed border-border bg-muted/50 px-2 text-xs font-mono text-muted-foreground">
                            {skuPrefix}XXXXX
                          </div>
                        )}
                      </td>
                      <td className="px-2 py-1">
                        <input
                          {...register(`variants.${index}.color`)}
                          className="h-8 w-full rounded-[8px] border border-border bg-transparent px-2 text-xs outline-none focus:border-accent"
                        />
                      </td>
                    <td className="px-2 py-1">
                      <input
                        type="number"
                          step="0.01"
                          {...register(`variants.${index}.cost_price`, { valueAsNumber: true })}
                          className="h-8 w-full rounded-[8px] border border-border bg-transparent px-2 text-xs outline-none focus:border-accent"
                        />
                        {errors.variants?.[index]?.cost_price && (
                          <p className="text-[10px] text-danger">{errors.variants[index]?.cost_price?.message}</p>
                        )}
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="number"
                          step="0.01"
                          {...register(`variants.${index}.selling_price`, { valueAsNumber: true })}
                          className="h-8 w-full rounded-[8px] border border-border bg-transparent px-2 text-xs outline-none focus:border-accent"
                        />
                        {errors.variants?.[index]?.selling_price && (
                          <p className="text-[10px] text-danger">{errors.variants[index]?.selling_price?.message}</p>
                        )}
                      </td>
                      <td className="px-2 py-1">
                        <input
                          {...register(`variants.${index}.image_url`)}
                          className="h-8 w-full rounded-[8px] border border-border bg-transparent px-2 text-xs outline-none focus:border-accent"
                          placeholder="URL"
                        />
                      </td>
                      <td className="px-2 py-1">
                        {fields.length > 1 && (
                          <button type="button" onClick={() => remove(index)} className="text-danger hover:text-danger/80">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <hr className="border-border" />

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={updateProduct.isPending}>
              {updateProduct.isPending ? <><Loader2 size={16} className="mr-2 animate-spin" />Menyimpan...</> : 'Simpan'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
