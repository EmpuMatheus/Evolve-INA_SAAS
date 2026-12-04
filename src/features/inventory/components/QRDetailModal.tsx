import { useQuery } from '@tanstack/react-query'
import { X, Package, QrCode, Clock, Hash, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import type { InventoryItemType, ItemHistoryRecord } from '@/features/inventory/types/Inventory'

interface QRDetailModalProps {
  item: InventoryItemType
  open: boolean
  onClose: () => void
}

const statusBadge: Record<string, string> = {
  AVAILABLE: 'bg-success/10 text-success',
  SOLD: 'bg-muted text-muted-foreground',
  DAMAGED: 'bg-danger/10 text-danger',
  LOST: 'bg-danger/20 text-danger font-semibold',
  RETURN: 'bg-warning/10 text-warning',
  RETURNED: 'bg-warning/10 text-warning',
}

export const QRDetailModal = ({ item, open, onClose }: QRDetailModalProps) => {
  const { data: history } = useQuery({
    queryKey: ['item-history', item?.id ?? 'none'],
    queryFn: async () => {
      const { data } = await supabase
        .from('item_history')
        .select('id, old_status, new_status, notes, created_at')
        .eq('item_id', item.id)
        .order('created_at', { ascending: false })
      return (data ?? []) as unknown as ItemHistoryRecord[]
    },
    enabled: open && !!item,
  })

  if (!open || !item) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-8">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Detail QR</h2>
          <button onClick={onClose} aria-label="Tutup">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-center rounded-[12px] border border-border bg-muted/30 p-4">
            <QrCode size={80} className="text-accent" />
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <Hash size={14} className="text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">QR Code:</span>
              <span className="font-mono font-medium ml-auto">{item.qr_code}</span>
            </div>
            <div className="flex items-center gap-2">
              <Tag size={14} className="text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">SKU:</span>
              <span className="font-mono font-medium ml-auto">{item.sku}</span>
            </div>
            <div className="flex items-center gap-2">
              <Package size={14} className="text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Produk:</span>
              <span className="font-medium ml-auto">{item.product_name || '-'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground shrink-0 w-4">S</span>
              <span className="text-muted-foreground">Status:</span>
              <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge[item.status] || ''}`}>
                {item.status}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Stock In:</span>
              <span className="font-medium ml-auto">{item.stock_in_date}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Dibuat:</span>
              <span className="font-medium ml-auto">{new Date(item.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Cetakan:</span>
              <span className="font-medium ml-auto">{item.printed_count ?? 0}x{item.printed_at ? ` (${new Date(item.printed_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' })})` : ''}</span>
            </div>
          </div>

          {history && history.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-2">Riwayat Perubahan</h3>
              <div className="max-h-40 space-y-1.5 overflow-y-auto">
                {history.map((h) => (
                  <div key={h.id} className="rounded-[8px] border border-border bg-muted/20 px-3 py-2 text-xs">
                    <span className="font-medium">{h.old_status || '-'}</span>
                    <span className="mx-1 text-muted-foreground">→</span>
                    <span className="font-medium">{h.new_status}</span>
                    {h.notes && <span className="ml-1 text-muted-foreground">({h.notes})</span>}
                    <span className="block text-[10px] text-muted-foreground mt-0.5">
                      {new Date(h.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <Button variant="outline" onClick={onClose}>Tutup</Button>
        </div>
      </div>
    </div>
  )
}
