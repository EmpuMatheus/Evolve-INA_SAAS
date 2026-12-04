import { Search, Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePOSSearch } from '../hooks/usePOSSearch'
import type { POSAvailableItem } from '../types/pos'

interface POSSearchProps {
  onSelect: (item: POSAvailableItem) => void
  inputRef?: React.RefObject<HTMLInputElement | null>
}

export const POSSearch = ({ onSelect, inputRef }: POSSearchProps) => {
  const { query, setQuery, results, isLoading } = usePOSSearch()

  return (
    <div>
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Cari SKU, nama produk... [F3]"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-10 w-full rounded-[12px] border border-border bg-transparent pl-9 pr-3 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
        />
        {isLoading && <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      {query && (
        <div className="mt-1 max-h-64 overflow-y-auto rounded-[12px] border border-border bg-background shadow-lg">
          {results.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted-foreground">Tidak ditemukan</p>
          ) : (
            results.map((item) => (
              <div
                key={item.id}
                className="flex w-full items-center gap-3 border-b border-border/50 px-3 py-2 last:border-b-0 hover:bg-muted/50 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-sm">{item.productName}</p>
                  <p className="font-mono text-xs text-muted-foreground">{item.sku}</p>
                  {item.vendorName && (
                    <p className="text-xs text-muted-foreground">{item.vendorName}</p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold text-sm">Rp {(item.sellingPrice ?? 0).toLocaleString('id-ID')}</p>
                  <Button
                    size="sm"
                    variant="default"
                    className="mt-1 h-7 text-xs"
                    onClick={() => {
                      onSelect(item)
                      setQuery('')
                    }}
                  >
                    <Plus size={12} className="mr-1" />
                    Tambah
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
