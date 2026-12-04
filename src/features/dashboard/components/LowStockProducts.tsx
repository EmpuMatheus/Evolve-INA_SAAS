import { useNavigate } from 'react-router-dom'
import { Package, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { LowStockProduct } from '@/features/dashboard/types/dashboard'

interface LowStockProductsProps {
  data: LowStockProduct[] | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

const statusClasses: Record<LowStockProduct['status'], string> = {
  'Low Stock': 'bg-warning/10 text-warning',
  'Out of Stock': 'bg-danger/10 text-danger',
}

const LOW_STOCK_LIMIT = 10

export const LowStockProducts = ({ data, isLoading, isError, onRetry }: LowStockProductsProps) => {
  const navigate = useNavigate()
  const items = data ?? []
  const visible = items.slice(0, LOW_STOCK_LIMIT)

  const renderStock = (item: LowStockProduct) => (
    <div className="flex flex-col items-end gap-1">
      <span className="text-sm font-semibold">{item.stock}</span>
      {item.status === 'Out of Stock' && (
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${statusClasses[item.status]}`}>
          Out of Stock
        </span>
      )}
    </div>
  )

  return (
    <div className="rounded-[16px] border border-border bg-[var(--card)] p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Low Stock Products</h3>
        {!isLoading && !isError && items.length > LOW_STOCK_LIMIT && (
          <Button variant="ghost" size="sm" onClick={() => navigate('/inventory')}>
            Lihat Semua
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-14 animate-pulse rounded-[12px] bg-muted" />
          ))}
        </div>
      ) : isError ? (
        <div className="mt-6 flex flex-col items-center justify-center gap-3 py-8">
          <p className="text-sm text-muted-foreground">Gagal memuat data low stock</p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw size={14} className="mr-2" />Coba Lagi
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 flex items-center justify-center py-8">
          <p className="text-sm text-muted-foreground">Semua stok dalam kondisi aman.</p>
        </div>
      ) : (
        <>
          {/* Mobile: Card list */}
          <div className="mt-4 space-y-3 md:hidden">
            {visible.map((item) => (
              <div
                key={item.variantId}
                className="flex items-center gap-3 rounded-[12px] border border-border p-3"
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-[10px] ${statusClasses[item.status]}`}>
                  <Package size={18} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.productName}</p>
                  <p className="text-xs text-muted-foreground">{item.sku}</p>
                </div>
                <div className="text-right">
                  {renderStock(item)}
                  <p className="mt-1 text-xs text-muted-foreground">min {item.minimumStock}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: Table */}
          <div className="mt-4 hidden md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-3 font-medium">Product</th>
                  <th className="pb-3 font-medium">SKU</th>
                  <th className="pb-3 font-medium">Stock</th>
                  <th className="pb-3 font-medium">Min Stock</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.variantId} className="border-b border-border last:border-0">
                    <td className="py-3">{item.productName}</td>
                    <td className="py-3 text-muted-foreground">{item.sku}</td>
                    <td className="py-3 font-semibold">{item.stock}</td>
                    <td className="py-3 text-muted-foreground">{item.minimumStock}</td>
                    <td className="py-3">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClasses[item.status]}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
