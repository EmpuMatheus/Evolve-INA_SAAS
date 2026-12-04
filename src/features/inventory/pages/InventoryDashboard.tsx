import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, RotateCcw, ShieldAlert, Package, Layers, BarChart3, AlertTriangle, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import { useInventory } from '@/features/inventory/hooks/useInventory'
import { StockInModal } from '@/features/inventory/components/StockInModal'

const PAGE_SIZE = 15

const stockStatusColors: Record<string, string> = {
  Normal: 'text-success',
  'Low Stock': 'text-warning',
  'Out of Stock': 'text-danger',
}

const stockStatusBg: Record<string, string> = {
  Normal: 'bg-success/10',
  'Low Stock': 'bg-warning/10',
  'Out of Stock': 'bg-danger/10',
}

export const InventoryDashboard = () => {
  const navigate = useNavigate()
  const { data: items, isLoading, isError, refetch } = useInventory()
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [vendorFilter, setVendorFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(0)
  const [stockInOpen, setStockInOpen] = useState(false)

  const categories = useMemo(() => {
    if (!items) return []
    return [...new Set(items.map((i) => i.category_name).filter(Boolean))].sort() as string[]
  }, [items])

  const vendors = useMemo(() => {
    if (!items) return []
    return [...new Set(items.map((i) => i.vendor_name).filter((v): v is string => !!v))].sort()
  }, [items])

  const filtered = useMemo(() => {
    if (!items) return []
    let result = items
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (i) => i.sku.toLowerCase().includes(q) ||
          i.product_name.toLowerCase().includes(q) ||
          i.category_name.toLowerCase().includes(q) ||
          (i.vendor_name?.toLowerCase() ?? '').includes(q)
      )
    }
    if (categoryFilter !== 'All') result = result.filter((i) => i.category_name === categoryFilter)
    if (vendorFilter !== 'All') result = result.filter((i) => i.vendor_name === vendorFilter)
    if (statusFilter !== 'All') result = result.filter((i) => i.stock_status === statusFilter)
    return result
  }, [items, search, categoryFilter, vendorFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const paged = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  const stats = useMemo(() => {
    if (!items) return { total: 0, lowStock: 0, outOfStock: 0, totalQty: 0 }
    return {
      total: items.length,
      lowStock: items.filter((i) => i.stock_status === 'Low Stock').length,
      outOfStock: items.filter((i) => i.stock_status === 'Out of Stock').length,
      totalQty: items.reduce((sum, i) => sum + i.quantity, 0),
    }
  }, [items])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div><h1 className="text-2xl font-semibold">Inventory</h1><p className="text-sm text-muted-foreground">Dashboard stok barang</p></div>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-[12px] bg-muted" />)}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <ShieldAlert size={48} className="text-danger" />
        <p className="text-sm text-muted-foreground">Gagal memuat data inventory</p>
        <Button variant="outline" onClick={() => refetch()}><RotateCcw size={16} className="mr-2" />Coba Lagi</Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-semibold">Inventory</h1><p className="text-sm text-muted-foreground">Dashboard stok barang</p></div>
        <PermissionGuard module="Inventory" action="create">
          <Button onClick={() => setStockInOpen(true)}>
            <Plus size={16} className="mr-2" />Tambah Stock
          </Button>
        </PermissionGuard>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-[16px] border border-border bg-[var(--card)] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-accent/10">
              <Layers size={20} className="text-accent" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{stats.total}</p>
              <p className="text-xs text-muted-foreground">Total Variant</p>
            </div>
          </div>
        </div>
        <div className="rounded-[16px] border border-border bg-[var(--card)] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--card)]">
              <Package size={20} className="text-accent" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{stats.totalQty}</p>
              <p className="text-xs text-muted-foreground">Total Stok</p>
            </div>
          </div>
        </div>
        <div className="rounded-[16px] border border-border bg-[var(--card)] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-warning/10">
              <AlertTriangle size={20} className="text-warning" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-warning">{stats.lowStock}</p>
              <p className="text-xs text-muted-foreground">Low Stock</p>
            </div>
          </div>
        </div>
        <div className="rounded-[16px] border border-border bg-[var(--card)] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-danger/10">
              <BarChart3 size={20} className="text-danger" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-danger">{stats.outOfStock}</p>
              <p className="text-xs text-muted-foreground">Out of Stock</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text" placeholder="Cari SKU, produk, kategori, vendor..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0) }}
            className="h-10 w-full rounded-[12px] border border-border bg-transparent pl-9 pr-3 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </div>
        <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(0) }}>
          <SelectTrigger className="w-40" aria-label="Filter kategori">
            <span>{categoryFilter === 'All' ? 'Semua Kategori' : categoryFilter}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">Semua Kategori</SelectItem>
            {categories.map((cat) => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={vendorFilter} onValueChange={(v) => { setVendorFilter(v); setPage(0) }}>
          <SelectTrigger className="w-40" aria-label="Filter vendor">
            <span>{vendorFilter === 'All' ? 'Semua Vendor' : vendorFilter}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">Semua Vendor</SelectItem>
            {vendors.map((ven) => <SelectItem key={ven} value={ven}>{ven}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(0) }}>
          <SelectTrigger className="w-40" aria-label="Filter status">
            <span>{statusFilter === 'All' ? 'Semua Status' : statusFilter}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">Semua Status</SelectItem>
            <SelectItem value="Normal">Normal</SelectItem>
            <SelectItem value="Low Stock">Low Stock</SelectItem>
            <SelectItem value="Out of Stock">Out of Stock</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-[16px] border border-border bg-[var(--card)] md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-4 py-3 font-medium">SKU</th>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Vendor</th>
              <th className="px-4 py-3 font-medium">Color</th>
              <th className="px-4 py-3 font-medium text-right">Qty On Hand</th>
              <th className="px-4 py-3 font-medium text-right">Reorder Lvl</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((i) => (
              <tr key={i.id} className="border-b border-border last:border-0 hover:bg-muted/30 cursor-pointer" onClick={() => navigate(`/inventory/${i.variant_id}`)}>
                <td className="px-4 py-3 font-mono text-xs">{i.sku}</td>
                <td className="px-4 py-3 font-medium">{i.product_name}</td>
                <td className="px-4 py-3 text-muted-foreground">{i.category_name}</td>
                <td className="px-4 py-3 text-muted-foreground">{i.vendor_name || '-'}</td>
                <td className="px-4 py-3 text-muted-foreground">{i.color || '-'}</td>
                <td className="px-4 py-3 text-right font-semibold">{i.quantity}</td>
                <td className="px-4 py-3 text-right text-muted-foreground">{i.minimum_stock}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${stockStatusBg[i.stock_status]} ${stockStatusColors[i.stock_status]}`}>
                    {i.stock_status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/inventory/${i.variant_id}`) }}>
                    Detail
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {paged.map((i) => (
          <div
            key={i.id}
            className="rounded-[16px] border border-border bg-[var(--card)] p-4 shadow-sm cursor-pointer"
            onClick={() => navigate(`/inventory/${i.variant_id}`)}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{i.product_name}</p>
                <p className="text-xs font-mono text-muted-foreground">{i.sku}</p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${stockStatusBg[i.stock_status]} ${stockStatusColors[i.stock_status]}`}>
                {i.stock_status}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>{i.category_name}{i.vendor_name ? ` • ${i.vendor_name}` : ''}</span>
              <span className="font-semibold text-card-foreground">Stok: {i.quantity}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <Button variant="outline" size="sm" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>Sebelumnya</Button>
          <span className="px-2 text-muted-foreground">{safePage + 1} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={safePage >= totalPages - 1} onClick={() => setPage(safePage + 1)}>Selanjutnya</Button>
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground">
        Menampilkan {Math.min(PAGE_SIZE, filtered.length)} dari {filtered.length} item
        {filtered.length !== (items?.length ?? 0) && ` (difilter dari ${items?.length ?? 0})`}
      </p>

      <StockInModal
        open={stockInOpen}
        onClose={() => { setStockInOpen(false); refetch() }}
      />
    </div>
  )
}
