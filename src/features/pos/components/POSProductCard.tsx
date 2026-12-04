import { Plus, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { POSAvailableItem } from '../types/pos'

interface POSProductCardProps {
  item: POSAvailableItem
  onAdd: (item: POSAvailableItem) => void
  disabled?: boolean
}

export const POSProductCard = ({ item, onAdd, disabled }: POSProductCardProps) => (
  <div className="flex items-center gap-3 rounded-[10px] border border-border bg-[var(--card)] p-3 text-sm transition-colors hover:border-accent/50">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-muted">
      <Package size={18} className="text-muted-foreground" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="truncate font-medium">{item.productName}</p>
      <p className="font-mono text-xs text-muted-foreground">{item.qrCode}</p>
      {item.variantName && <p className="text-xs text-muted-foreground">{item.variantName}</p>}
    </div>
    <div className="text-right shrink-0">
      <p className="font-semibold">Rp {(item.sellingPrice ?? 0).toLocaleString('id-ID')}</p>
      <Button size="sm" variant="ghost" className="h-7 mt-1" onClick={() => onAdd(item)} disabled={disabled}>
        <Plus size={14} className="mr-1" />Tambah
      </Button>
    </div>
  </div>
)
