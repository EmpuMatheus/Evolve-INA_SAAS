import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, X, AlertTriangle, Check, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useStockAdjustment } from '@/features/inventory/hooks/useStockAdjustment'
import { useInventoryItems } from '@/features/inventory/hooks/useInventoryItems'

const stockOutSchema = z.object({
  mode: z.literal('STOCK_OUT'),
  notes: z.string().optional(),
})

const adjustmentSchema = z.object({
  mode: z.literal('ADJUSTMENT'),
  qty_change: z.number().refine(
    (val) => val !== 0,
    { message: 'Jumlah perubahan tidak boleh 0' }
  ),
  notes: z.string().optional(),
})

const formSchema = z.discriminatedUnion('mode', [stockOutSchema, adjustmentSchema])

type FormData = z.infer<typeof formSchema>

interface StockAdjustmentModalProps {
  open: boolean
  variantId: string
  sku: string
  currentQty: number
  onClose: () => void
}

const typeLabels: Record<string, string> = {
  STOCK_OUT: 'Stok Keluar',
  ADJUSTMENT: 'Koreksi',
}

const typeDescriptions: Record<string, string> = {
  STOCK_OUT: 'Barang rusak / hilang',
  ADJUSTMENT: 'Penyesuaian stok / opname',
}

export const StockAdjustmentModal = ({
  open, variantId, sku, currentQty, onClose,
}: StockAdjustmentModalProps) => {
  const { adjustMutation, stockOutMutation } = useStockAdjustment()
  const { data: allItems, isLoading: itemsLoading } = useInventoryItems(variantId)
  const [confirmData, setConfirmData] = useState<FormData | null>(null)

  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())
  const [reason, setReason] = useState<'RUSAK' | 'HILANG'>('RUSAK')

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: { mode: 'STOCK_OUT', notes: '' } as FormData,
  })

  const watchMode = watch('mode')

  const availableItems = (allItems ?? []).filter((i) => i.status === 'AVAILABLE')

  const toggleItem = (id: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    if (selectedItems.size === availableItems.length) {
      setSelectedItems(new Set())
    } else {
      setSelectedItems(new Set(availableItems.map((i) => i.id)))
    }
  }

  const onSubmit = (data: FormData) => {
    setConfirmData(data)
  }

  const handleConfirm = async () => {
    if (!confirmData) return

    if (confirmData.mode === 'STOCK_OUT') {
      if (selectedItems.size === 0) return
      await stockOutMutation.mutateAsync({
        variant_id: variantId,
        item_ids: Array.from(selectedItems),
        reason,
        notes: confirmData.notes || null,
      })
    } else {
      await adjustMutation.mutateAsync({
        variant_id: variantId,
        qty_change: confirmData.qty_change,
        transaction_type: 'ADJUSTMENT',
        notes: confirmData.notes || null,
      })
    }
    setConfirmData(null)
    setSelectedItems(new Set())
    reset()
    onClose()
  }

  const handleClose = () => {
    setConfirmData(null)
    setSelectedItems(new Set())
    reset()
    onClose()
  }

  const isPending = adjustMutation.isPending || stockOutMutation.isPending

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-8">
      <div className="w-full max-w-lg rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">

        {/* Confirmation Dialog */}
        {confirmData ? (
          <>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-warning/10">
                <AlertTriangle size={20} className="text-warning" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Konfirmasi</h2>
                <p className="text-sm text-muted-foreground">Pastikan data sudah benar</p>
              </div>
            </div>

            <div className="space-y-3 rounded-[12px] border border-border bg-muted/30 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Produk</span>
                <span className="font-medium text-right max-w-[200px] truncate">{sku}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tipe</span>
                <span className="font-medium">{typeLabels[confirmData.mode]}</span>
              </div>
              {confirmData.mode === 'STOCK_OUT' ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Item Dipilih</span>
                    <span className="font-semibold text-danger">{selectedItems.size}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Alasan</span>
                    <span className="font-medium">{reason === 'RUSAK' ? 'Rusak' : 'Hilang'}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Current Stock</span>
                    <span className="font-semibold">{currentQty}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Perubahan</span>
                    <span className={`font-semibold ${confirmData.qty_change > 0 ? 'text-success' : 'text-danger'}`}>
                      {confirmData.qty_change > 0 ? `+${confirmData.qty_change}` : confirmData.qty_change}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2">
                    <span className="text-muted-foreground">Expected Stock</span>
                    <span className="font-bold text-base">{currentQty + confirmData.qty_change}</span>
                  </div>
                </>
              )}
              {confirmData.notes && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Keterangan</span>
                  <span className="text-right max-w-[200px] truncate">{confirmData.notes}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button type="button" variant="outline" onClick={() => setConfirmData(null)}>
                Kembali
              </Button>
              <Button type="button" onClick={handleConfirm} disabled={isPending}>
                {isPending ? <><Loader2 size={16} className="mr-2 animate-spin" />Menyimpan...</> : 'Konfirmasi'}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Adjust Stok</h2>
              <button onClick={handleClose} aria-label="Tutup">
                <X size={20} className="text-muted-foreground" />
              </button>
            </div>

            <div className="mt-4 rounded-[12px] bg-muted p-3 text-sm">
              <span className="font-mono text-xs text-muted-foreground">{sku}</span>
              <p className="mt-1">
                Stok saat ini: <span className="font-semibold">{currentQty}</span>
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-card-foreground">Tipe Penyesuaian</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['STOCK_OUT', 'ADJUSTMENT'] as const).map((mode) => (
                    <label
                      key={mode}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-[10px] border px-3 py-2 text-sm font-medium transition-colors ${
                        watchMode === mode
                          ? 'border-accent bg-accent/10 text-accent'
                          : 'border-border text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      <input
                        type="radio"
                        {...register('mode')}
                        value={mode}
                        className="sr-only"
                      />
                      <span>{typeLabels[mode]}</span>
                      <span className="mt-0.5 text-[10px] font-normal text-muted-foreground">
                        {typeDescriptions[mode]}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {watchMode === 'STOCK_OUT' && (
                <>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-card-foreground">Pilih Barang {selectedItems.size > 0 && `(${selectedItems.size})`}</label>

                    {itemsLoading ? (
                      <div className="h-32 animate-pulse rounded-[12px] bg-muted" />
                    ) : availableItems.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-2 rounded-[12px] border border-border py-6">
                        <Package size={24} className="text-muted-foreground" />
                        <p className="text-xs text-muted-foreground">Tidak ada barang AVAILABLE</p>
                      </div>
                    ) : (
                      <div className="max-h-48 overflow-y-auto rounded-[12px] border border-border">
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 border-b border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 transition-colors"
                          onClick={toggleAll}
                        >
                          <div className={`flex h-4 w-4 items-center justify-center rounded border ${
                            selectedItems.size === availableItems.length ? 'bg-accent border-accent' : 'border-border'
                          }`}>
                            {selectedItems.size === availableItems.length && <Check size={10} className="text-white" />}
                          </div>
                          {selectedItems.size === availableItems.length ? 'Uncheck All' : `Check All (${availableItems.length})`}
                        </button>
                        {availableItems.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className={`flex w-full items-center gap-2 border-b border-border px-3 py-2 text-left text-xs transition-colors last:border-0 hover:bg-muted/50 ${
                              selectedItems.has(item.id) ? 'bg-accent/5' : ''
                            }`}
                            onClick={() => toggleItem(item.id)}
                          >
                            <div className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              selectedItems.has(item.id) ? 'bg-accent border-accent' : 'border-border'
                            }`}>
                              {selectedItems.has(item.id) && <Check size={10} className="text-white" />}
                            </div>
                            <span className="font-mono">{item.qr_code}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-sm font-medium text-card-foreground">Alasan</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['RUSAK', 'HILANG'] as const).map((r) => (
                        <label
                          key={r}
                          className={`flex cursor-pointer items-center justify-center gap-2 rounded-[10px] border px-3 py-2 text-sm font-medium transition-colors ${
                            reason === r
                              ? 'border-accent bg-accent/10 text-accent'
                              : 'border-border text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          <input
                            type="radio"
                            name="reason"
                            value={r}
                            checked={reason === r}
                            onChange={() => setReason(r)}
                            className="sr-only"
                          />
                          {r === 'RUSAK' ? 'Rusak' : 'Hilang'}
                        </label>
                      ))}
                    </div>
                  </div>

                </>
              )}

              {watchMode === 'ADJUSTMENT' && (
                <>
                  <Input
                    id="qty_change"
                    label="Jumlah *"
                    type="number"
                    placeholder="Masukkan jumlah"
                    error={'qty_change' in errors && errors.qty_change ? (errors.qty_change as { message?: string }).message : undefined}
                    {...register('qty_change', { valueAsNumber: true })}
                  />
                </>
              )}

              <Input
                id="notes"
                label="Keterangan"
                placeholder={watchMode === 'STOCK_OUT' ? 'Catatan tambahan (opsional)' : 'Sebutkan alasan (koreksi, opname...)'}
                error={errors.notes?.message}
                {...register('notes')}
              />

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={handleClose}>Batal</Button>
                <Button type="submit" disabled={watchMode === 'STOCK_OUT' && selectedItems.size === 0}>
                  Lanjutkan
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
