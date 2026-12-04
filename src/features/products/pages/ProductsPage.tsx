import { useState, useMemo } from 'react'
import { Search, Plus, RotateCcw, Package, ShieldAlert, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import { useProducts } from '@/features/products/hooks/useProducts'
import { useDeleteProduct } from '@/features/products/hooks/useDeleteProduct'
import { AddProductModal } from '@/features/products/components/AddProductModal'
import { EditProductModal } from '@/features/products/components/EditProductModal'
import type { ProductItem } from '@/features/products/types/Product'

const PAGE_SIZE = 10

export const ProductsPage = () => {
  const { data: items, isLoading, isError, refetch } = useProducts()
  const deleteProduct = useDeleteProduct()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [addOpen, setAddOpen] = useState(false)
  const [editItem, setEditItem] = useState<ProductItem | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const filtered = useMemo(() => {
    if (!items) return []
    let result = items
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (i) => i.name.toLowerCase().includes(q) ||
          (i.vendor_name?.toLowerCase() ?? '').includes(q) ||
          i.category_name.toLowerCase().includes(q) ||
          (i.description?.toLowerCase() ?? '').includes(q)
      )
    }
    return result
  }, [items, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const paged = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div><h1 className="text-2xl font-semibold">Produk</h1><p className="text-sm text-muted-foreground">Kelola produk</p></div>
        </div>
                <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-[12px] bg-muted" />)}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="space-y-6">
                <div className="flex flex-col items-center justify-center gap-4 py-20">
          <ShieldAlert size={48} className="text-danger" />
          <p className="text-sm text-muted-foreground">Gagal memuat data produk</p>
          <Button variant="outline" onClick={() => refetch()}><RotateCcw size={16} className="mr-2" />Coba Lagi</Button>
        </div>
      </div>
    )
  }

  if (!items || items.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div><h1 className="text-2xl font-semibold">Produk</h1><p className="text-sm text-muted-foreground">Kelola produk</p></div>
          <PermissionGuard module="MasterData" action="create">
            <Button onClick={() => setAddOpen(true)}><Plus size={16} className="mr-2" />Tambah Produk</Button>
          </PermissionGuard>
        </div>
                <div className="flex flex-col items-center justify-center gap-4 rounded-[16px] border border-border bg-[var(--card)] py-20">
          <Package size={48} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Belum ada produk</p>
          <PermissionGuard module="MasterData" action="create">
            <Button variant="outline" onClick={() => setAddOpen(true)}><Plus size={16} className="mr-2" />Tambah Produk Pertama</Button>
          </PermissionGuard>
        </div>
        <AddProductModal open={addOpen} onClose={() => setAddOpen(false)} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold">Produk</h1><p className="text-sm text-muted-foreground">Kelola produk</p></div>
        <PermissionGuard module="MasterData" action="create">
          <Button onClick={() => setAddOpen(true)}><Plus size={16} className="mr-2" />Tambah Produk</Button>
        </PermissionGuard>
      </div>

      
      <div className="relative flex-1">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text" placeholder="Cari nama atau vendor..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0) }}
          className="h-10 w-full rounded-[12px] border border-border bg-transparent pl-9 pr-3 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
        />
      </div>

      <div className="hidden overflow-hidden rounded-[16px] border border-border bg-[var(--card)] md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-4 py-3 font-medium">Nama</th>
              <th className="px-4 py-3 font-medium">Kategori</th>
              <th className="px-4 py-3 font-medium">Vendor</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((i) => (
              <tr key={i.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3 font-medium">{i.name}</td>
                <td className="px-4 py-3 text-muted-foreground">{i.category_name}</td>
                <td className="px-4 py-3 text-muted-foreground">{i.vendor_name || '-'}</td>
                <td className="px-4 py-3">
                  {i.status === 'active' ? (
                    <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">Active</span>
                  ) : (
                    <span className="rounded-full bg-danger/10 px-2.5 py-0.5 text-xs font-medium text-danger">Inactive</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <PermissionGuard module="MasterData" action="edit">
                      <Button variant="ghost" size="sm" onClick={() => setEditItem(i)}>Edit</Button>
                    </PermissionGuard>
                    <PermissionGuard module="MasterData" action="delete">
                      <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(i.id)}><Trash2 size={14} className="text-danger" /></Button>
                    </PermissionGuard>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {paged.map((i) => (
          <div key={i.id} className="rounded-[16px] border border-border bg-[var(--card)] p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{i.name}</p>
                <p className="text-xs text-muted-foreground">{i.category_name}{i.vendor_name ? ` • ${i.vendor_name}` : ''}</p>
              </div>
              <div className="flex gap-1">
                <PermissionGuard module="MasterData" action="edit">
                  <Button variant="ghost" size="sm" onClick={() => setEditItem(i)}>Edit</Button>
                </PermissionGuard>
                <PermissionGuard module="MasterData" action="delete">
                  <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(i.id)}><Trash2 size={14} className="text-danger" /></Button>
                </PermissionGuard>
              </div>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <Button variant="outline" size="sm" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>Sebelumnya</Button>
          <span className="px-2 text-muted-foreground">{safePage + 1} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={safePage >= totalPages - 1} onClick={() => setPage(safePage + 1)}>Selanjutnya</Button>
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground">Menampilkan {Math.min(PAGE_SIZE, filtered.length)} dari {filtered.length} produk{filtered.length !== items.length && ` (difilter dari ${items.length})`}</p>

      <AddProductModal open={addOpen} onClose={() => setAddOpen(false)} />
      <EditProductModal open={!!editItem} product={editItem} onClose={() => setEditItem(null)} />
      <ConfirmDialog
        open={!!confirmDelete}
        message="Hapus produk ini? Seluruh varian juga akan dihapus."
        loading={deleteProduct.isPending}
        onConfirm={() => { deleteProduct.mutate(confirmDelete!); setConfirmDelete(null) }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
