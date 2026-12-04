import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, RotateCcw, ShieldAlert, Plus, Package, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import { useInventoryDetail } from '@/features/inventory/hooks/useInventoryDetail'
import { useUpdateMinimumStock } from '@/features/inventory/hooks/useUpdateMinimumStock'
import { StockAdjustmentModal } from '@/features/inventory/components/StockAdjustmentModal'
import { InventoryItemsSection } from '@/features/inventory/components/InventoryItemsSection'
import { formatPrice } from '@/lib/utils'

const transactionTypeLabels: Record<string, string> = {
  STOCK_IN: 'Stock In',
  STOCK_OUT: 'Stock Out',
  ADJUSTMENT: 'Adjustment',
  PURCHASE: 'Purchase',
  SALE: 'Sale',
  RETURN: 'Return',
  STOCK_OPNAME: 'Stock Opname',
  TRANSFER: 'Transfer',
}

const INITIAL_TXN_LIMIT = 3

export const InventoryDetail = () => {
  const { variantId } = useParams<{ variantId: string }>()
  const navigate = useNavigate()
  const { data: detail, isLoading, isError, refetch } = useInventoryDetail(variantId ?? null)
  const updateMinStock = useUpdateMinimumStock()

  const [adjustOpen, setAdjustOpen] = useState(false)
  const [minStockValue, setMinStockValue] = useState<number>(0)
  const [minStockDirty, setMinStockDirty] = useState(false)
  const [showAllTx, setShowAllTx] = useState(false)

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded-[8px] bg-muted" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-[12px] bg-muted" />)}
        </div>
      </div>
    )
  }

  if (isError || !detail) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <ShieldAlert size={48} className="text-danger" />
        <p className="text-sm text-muted-foreground">Gagal memuat detail inventory</p>
        <Button variant="outline" onClick={() => refetch()}><RotateCcw size={16} className="mr-2" />Coba Lagi</Button>
      </div>
    )
  }

  const displayedTxns = showAllTx
    ? detail.transactions
    : detail.transactions.slice(0, INITIAL_TXN_LIMIT)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/inventory')}>
          <ArrowLeft size={16} className="mr-1" />Kembali
        </Button>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-[16px] border border-border bg-[var(--card)] p-5">
          <h3 className="text-sm font-medium text-muted-foreground">Product</h3>
          <p className="mt-1 text-lg font-semibold">{detail.product_name}</p>
          <p className="mt-1 text-xs font-mono text-muted-foreground">{detail.sku}</p>
        </div>
        <div className="rounded-[16px] border border-border bg-[var(--card)] p-5">
          <h3 className="text-sm font-medium text-muted-foreground">Kategori / Vendor</h3>
          <p className="mt-1 text-lg font-semibold">{detail.category_name}</p>
          <p className="mt-1 text-sm text-muted-foreground">{detail.vendor_name || '-'}</p>
        </div>
        <div className="rounded-[16px] border border-border bg-[var(--card)] p-5">
          <h3 className="text-sm font-medium text-muted-foreground">Warna / Harga</h3>
          <p className="mt-1 text-lg font-semibold">{detail.color || '-'}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Modal {formatPrice(detail.cost_price)} • Jual {formatPrice(detail.selling_price)}
          </p>
        </div>
      </div>

      {/* Stock Info & Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-[16px] border border-border bg-[var(--card)] p-4">
          <p className="text-xs text-muted-foreground">Current Stock</p>
          <p className={`text-3xl font-bold mt-1 ${
            detail.stock_status === 'Out of Stock' ? 'text-danger' :
            detail.stock_status === 'Low Stock' ? 'text-warning' : ''
          }`}>{detail.quantity}</p>
          <span className={`inline-block mt-2 rounded-full px-2.5 py-0.5 text-xs font-medium ${
            detail.stock_status === 'Normal' ? 'bg-success/10 text-success' :
            detail.stock_status === 'Low Stock' ? 'bg-warning/10 text-warning' :
            'bg-danger/10 text-danger'
          }`}>{detail.stock_status}</span>
        </div>

        {detail.item_summary && (
          <>
            <div className="rounded-[16px] border border-border bg-[var(--card)] p-4">
              <p className="text-xs text-muted-foreground">Item Status</p>
              <div className="mt-2 space-y-1.5">
                {[
                  { label: 'Available', value: detail.item_summary.available, color: 'text-success' },
                  { label: 'Damaged', value: detail.item_summary.damaged, color: 'text-danger' },
                  { label: 'Lost', value: detail.item_summary.lost, color: 'text-danger' },
                  { label: 'Sold', value: detail.item_summary.sold, color: 'text-muted-foreground' },
                  { label: 'Returned', value: detail.item_summary.returned, color: 'text-warning' },
                ].map((s) => (
                  <div key={s.label} className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{s.label}</span>
                    <span className={`font-semibold ${s.color}`}>{s.value}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between text-xs border-t border-border pt-1.5 mt-1.5">
                  <span className="font-medium">Total</span>
                  <span className="font-bold">{detail.item_summary.total}</span>
                </div>
              </div>
            </div>
          </>
        )}
        <div className="rounded-[16px] border border-border bg-[var(--card)] p-4">
          <p className="text-xs text-muted-foreground">Reorder Level</p>
          <div className="mt-1 flex items-center gap-2">
            <Input
              type="number"
              className="h-9 w-24 text-lg font-bold"
              value={minStockDirty ? minStockValue : detail.minimum_stock}
              onChange={(e) => { setMinStockValue(Number(e.target.value)); setMinStockDirty(true) }}
            />
            {minStockDirty && (
              <Button
                size="sm"
                variant="outline"
                disabled={updateMinStock.isPending}
                onClick={async () => {
                  await updateMinStock.mutateAsync({ variantId: detail.variant_id, minimumStock: minStockValue })
                  setMinStockDirty(false)
                  refetch()
                }}
              >
                Simpan
              </Button>
            )}
          </div>
        </div>
        <div className="rounded-[16px] border border-border bg-[var(--card)] p-4 flex items-end">
          <PermissionGuard module="Inventory" action="create">
            <Button onClick={() => setAdjustOpen(true)} className="w-full">
              <Plus size={16} className="mr-2" />Adjust Stok
            </Button>
          </PermissionGuard>
        </div>
      </div>

      {/* Transaction History */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold">Riwayat Transaksi</h3>
          {!showAllTx && detail.transactions.length > INITIAL_TXN_LIMIT && (
            <Button variant="ghost" size="sm" onClick={() => setShowAllTx(true)}>
              Lihat Semua ({detail.transactions.length})
            </Button>
          )}
          {showAllTx && (
            <Button variant="ghost" size="sm" onClick={() => setShowAllTx(false)}>
              <ChevronDown size={14} className="mr-1 rotate-180" />Sembunyikan
            </Button>
          )}
        </div>
        {detail.transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-[16px] border border-border bg-[var(--card)] py-12">
            <Package size={40} className="text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Belum ada transaksi</p>
          </div>
        ) : (
          <div className="hidden overflow-hidden rounded-[16px] border border-border bg-[var(--card)] md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Tipe</th>
                  <th className="px-4 py-3 font-medium text-right">Sebelum</th>
                  <th className="px-4 py-3 font-medium text-right">Perubahan</th>
                  <th className="px-4 py-3 font-medium text-right">Sesudah</th>
                  <th className="px-4 py-3 font-medium">Keterangan</th>
                  <th className="px-4 py-3 font-medium">Oleh</th>
                  <th className="px-4 py-3 font-medium">Tanggal</th>
                </tr>
              </thead>
              <tbody>
                {displayedTxns.map((t) => (
                  <tr key={t.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent">
                        {transactionTypeLabels[t.transaction_type] || t.transaction_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">{t.qty_before}</td>
                    <td className={`px-4 py-3 text-right font-medium ${t.qty_change > 0 ? 'text-success' : 'text-danger'}`}>
                      {t.qty_change > 0 ? `+${t.qty_change}` : t.qty_change}
                    </td>
                    <td className="px-4 py-3 text-right">{t.qty_after}</td>
                    <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate">{t.notes || '-'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{t.created_by_name || '-'}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(t.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Mobile Transactions */}
      <div className="space-y-2 md:hidden">
        {displayedTxns.map((t) => (
          <div key={t.id} className="rounded-[12px] border border-border bg-[var(--card)] p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                {transactionTypeLabels[t.transaction_type] || t.transaction_type}
              </span>
              <span className={`font-medium ${t.qty_change > 0 ? 'text-success' : 'text-danger'}`}>
                {t.qty_change > 0 ? `+${t.qty_change}` : t.qty_change}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.qty_before} → {t.qty_after}
              {t.created_by_name ? ` • ${t.created_by_name}` : ''}
            </p>
            {t.notes && <p className="mt-0.5 text-xs text-muted-foreground">{t.notes}</p>}
          </div>
        ))}
        {!showAllTx && detail.transactions.length > INITIAL_TXN_LIMIT && (
          <Button variant="ghost" size="sm" className="w-full" onClick={() => setShowAllTx(true)}>
            Lihat Semua ({detail.transactions.length})
          </Button>
        )}
      </div>

      {/* Stock Barang (Inventory Items) */}
      <InventoryItemsSection variantId={detail.variant_id} />

      <StockAdjustmentModal
        open={adjustOpen}
        variantId={detail.variant_id}
        sku={detail.sku}
        currentQty={detail.quantity}
        onClose={() => { setAdjustOpen(false); refetch() }}
      />

    </div>
  )
}
