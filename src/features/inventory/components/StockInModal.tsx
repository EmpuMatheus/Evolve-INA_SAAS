import { useState, useMemo, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Search, Loader2, X, Package, Building2, Tag, Layers } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useProductVariantsForStockIn } from '@/features/inventory/hooks/useProductVariantsForStockIn'
import { useStockIn } from '@/features/inventory/hooks/useStockIn'
import type { ProductVariantOption } from '@/features/inventory/types/Inventory'

const stockInSchema = z.object({
  qty: z.number().positive('Qty harus lebih dari 0'),
  notes: z.string().optional(),
  date: z.string().min(1, 'Tanggal harus diisi'),
})

type StockInFormData = z.infer<typeof stockInSchema>

interface StockInModalProps {
  open: boolean
  onClose: () => void
}

export const StockInModal = ({ open, onClose }: StockInModalProps) => {
  const { data: variants, isLoading: variantsLoading } = useProductVariantsForStockIn()
  const stockIn = useStockIn()

  const [searchQuery, setSearchQuery] = useState('')
  const [selected, setSelected] = useState<ProductVariantOption | null>(null)
  const [showDropdown, setShowDropdown] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return []
    const q = searchQuery.toLowerCase()
    return (variants ?? []).filter(
      (v) =>
        v.sku.toLowerCase().includes(q) ||
        v.product_name.toLowerCase().includes(q) ||
        (v.vendor_name ?? '').toLowerCase().includes(q)
    ).slice(0, 15)
  }, [variants, searchQuery])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StockInFormData>({
    resolver: zodResolver(stockInSchema),
    defaultValues: {
      qty: undefined as unknown as number,
      notes: '',
      date: new Date().toLocaleDateString('sv-SE'),
    },
  })

  const handleSelect = (v: ProductVariantOption) => {
    setSelected(v)
    setSearchQuery('')
    setShowDropdown(false)
  }

  const handleClose = () => {
    reset()
    setSelected(null)
    setSearchQuery('')
    onClose()
  }

  const onSubmit = async (data: StockInFormData) => {
    if (!selected) return
    await stockIn.mutateAsync({
      input: {
        variant_id: selected.variant_id,
        qty: data.qty,
        notes: data.notes || null,
        date: data.date,
      },
      sku: selected.sku,
      vendorName: selected.vendor_name,
      sellingPrice: selected.selling_price,
    })
    reset()
    setSelected(null)
    setSearchQuery('')
    onClose()
  }

  const today = new Date().toLocaleDateString('sv-SE')

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-8">
      <div className="w-full max-w-lg rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Tambah Stock</h2>
          <button onClick={handleClose} aria-label="Tutup">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        {/* SKU Search */}
        <div className="mt-5" ref={searchRef}>
          <label className="text-sm font-medium text-card-foreground">SKU *</label>
          {selected ? (
            <div className="mt-1 flex items-center justify-between rounded-[12px] border border-accent bg-accent/5 px-3 py-3">
              <div>
                <p className="text-sm font-medium">{selected.product_name}</p>
                <p className="font-mono text-xs text-muted-foreground">{selected.sku}</p>
              </div>
              <button onClick={() => { setSelected(null); setSearchQuery('') }} aria-label="Ganti SKU">
                <X size={16} className="text-muted-foreground hover:text-card-foreground" />
              </button>
            </div>
          ) : (
            <div className="relative mt-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder={variantsLoading ? 'Memuat...' : 'Cari SKU, produk, atau vendor...'}
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setShowDropdown(true) }}
                onFocus={() => setShowDropdown(true)}
                className="h-10 w-full rounded-[12px] border border-border bg-transparent pl-9 pr-3 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              />
              {showDropdown && searchQuery.trim() && (
                <div className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-[12px] border border-border bg-background shadow-lg">
                  {filtered.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-muted-foreground">Tidak ditemukan</p>
                  ) : (
                    filtered.map((v) => (
                      <button
                        key={v.variant_id}
                        type="button"
                        className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted first:rounded-t-[12px] last:rounded-b-[12px]"
                        onClick={() => handleSelect(v)}
                      >
                        <Package size={16} className="shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{v.product_name}</p>
                          <p className="truncate font-mono text-xs text-muted-foreground">{v.sku}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Readonly Info - shown when variant selected */}
        {selected && (
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-[12px] border border-border bg-muted/30 p-3">
            <div className="flex items-center gap-2">
              <Tag size={14} className="text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground uppercase">Product</p>
                <p className="truncate text-sm font-medium">{selected.product_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Layers size={14} className="text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground uppercase">Category</p>
                <p className="truncate text-sm">{selected.category_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Building2 size={14} className="text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground uppercase">Vendor</p>
                <p className="truncate text-sm">{selected.vendor_name || '-'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Package size={14} className="text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground uppercase">Current Stock</p>
                <p className="text-sm font-semibold">{selected.quantity}</p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <Input
            id="qty"
            label="Qty Masuk *"
            type="number"
            placeholder="Masukkan jumlah"
            error={errors.qty?.message}
            {...register('qty', { valueAsNumber: true })}
          />

          <Input
            id="date"
            label="Tanggal"
            type="date"
            max={today}
            error={errors.date?.message}
            {...register('date')}
          />

          <Input
            id="notes"
            label="Catatan"
            placeholder="Keterangan tambahan (opsional)"
            error={errors.notes?.message}
            {...register('notes')}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={handleClose}>Batal</Button>
            <Button type="submit" disabled={!selected || stockIn.isPending}>
              {stockIn.isPending ? (
                <><Loader2 size={16} className="mr-2 animate-spin" />Menyimpan...</>
              ) : (
                'Simpan'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
