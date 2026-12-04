import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { POSCartItem } from '../types/pos'
import { formatPrice } from '@/lib/utils'

interface POSCartItemProps {
  item: POSCartItem
  onRemove: (itemId: string) => void
}

export const POSCartItemRow = ({ item, onRemove }: POSCartItemProps) => (
  <div className="flex items-center gap-2 rounded-[8px] border border-border bg-[var(--card)] px-3 py-2 text-xs">
    <div className="min-w-0 flex-1">
      <p className="truncate font-medium text-sm">{item.productName}</p>
      <p className="font-mono text-xs text-muted-foreground">{item.qrCode}</p>
    </div>
    <p className="shrink-0 font-semibold text-sm">{formatPrice(item.sellingPrice)}</p>
    <Button variant="ghost" size="sm" className="h-6 w-6 p-0 shrink-0" onClick={() => onRemove(item.itemId)}>
      <Trash2 size={12} className="text-danger" />
    </Button>
  </div>
)
