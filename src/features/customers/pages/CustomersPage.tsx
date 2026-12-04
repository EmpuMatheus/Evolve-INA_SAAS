import { useState, useMemo } from 'react'
import { Search, Plus, RotateCcw, Users, ShieldAlert, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import { useCustomers } from '@/features/customers/hooks/useCustomers'
import { useDeleteCustomer } from '@/features/customers/hooks/useDeleteCustomer'
import { AddCustomerModal } from '@/features/customers/components/AddCustomerModal'
import { EditCustomerModal } from '@/features/customers/components/EditCustomerModal'
import type { CustomerItem } from '@/features/customers/types/Customer'

const PAGE_SIZE = 10

export const CustomersPage = () => {
  const { data: items, isLoading, isError, refetch } = useCustomers()
  const deleteCustomer = useDeleteCustomer()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [addOpen, setAddOpen] = useState(false)
  const [editItem, setEditItem] = useState<CustomerItem | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const filtered = useMemo(() => {
    if (!items) return []
    let result = items
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (i) => i.name.toLowerCase().includes(q) ||
          (i.member_code?.toLowerCase() ?? '').includes(q) ||
          (i.phone?.toLowerCase() ?? '').includes(q) ||
          (i.email?.toLowerCase() ?? '').includes(q)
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
          <div><h1 className="text-2xl font-semibold">Pelanggan</h1><p className="text-sm text-muted-foreground">Kelola data pelanggan</p></div>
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
          <p className="text-sm text-muted-foreground">Gagal memuat data pelanggan</p>
          <Button variant="outline" onClick={() => refetch()}><RotateCcw size={16} className="mr-2" />Coba Lagi</Button>
        </div>
      </div>
    )
  }

  if (!items || items.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div><h1 className="text-2xl font-semibold">Pelanggan</h1><p className="text-sm text-muted-foreground">Kelola data pelanggan</p></div>
          <PermissionGuard module="MasterData" action="create">
            <Button onClick={() => setAddOpen(true)}><Plus size={16} className="mr-2" />Tambah Pelanggan</Button>
          </PermissionGuard>
        </div>
                <div className="flex flex-col items-center justify-center gap-4 rounded-[16px] border border-border bg-[var(--card)] py-20">
          <Users size={48} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Belum ada pelanggan</p>
          <PermissionGuard module="MasterData" action="create">
            <Button variant="outline" onClick={() => setAddOpen(true)}><Plus size={16} className="mr-2" />Tambah Pelanggan Pertama</Button>
          </PermissionGuard>
        </div>
        <AddCustomerModal open={addOpen} onClose={() => setAddOpen(false)} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-semibold">Pelanggan</h1><p className="text-sm text-muted-foreground">Kelola data pelanggan</p></div>
        <PermissionGuard module="MasterData" action="create">
          <Button onClick={() => setAddOpen(true)}><Plus size={16} className="mr-2" />Tambah Pelanggan</Button>
        </PermissionGuard>
      </div>

      
      <div className="relative flex-1">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text" placeholder="Cari nama atau kode member..."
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
              <th className="px-4 py-3 font-medium">Telepon</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Kode Member</th>
              <th className="px-4 py-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((i) => (
              <tr key={i.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3 font-medium">{i.name}</td>
                <td className="px-4 py-3 text-muted-foreground">{i.phone || '-'}</td>
                <td className="px-4 py-3 text-muted-foreground">{i.email || '-'}</td>
                <td className="px-4 py-3">{i.member_code ? <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent">{i.member_code}</span> : '-'}</td>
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
              <p className="text-sm font-medium">{i.name}</p>
              <div className="flex gap-1">
                <PermissionGuard module="MasterData" action="edit">
                  <Button variant="ghost" size="sm" onClick={() => setEditItem(i)}>Edit</Button>
                </PermissionGuard>
                <PermissionGuard module="MasterData" action="delete">
                  <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(i.id)}><Trash2 size={14} className="text-danger" /></Button>
                </PermissionGuard>
              </div>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{i.phone || i.email || ''}</p>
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

      <p className="text-center text-xs text-muted-foreground">Menampilkan {Math.min(PAGE_SIZE, filtered.length)} dari {filtered.length} pelanggan{filtered.length !== items.length && ` (difilter dari ${items.length})`}</p>

      <AddCustomerModal open={addOpen} onClose={() => setAddOpen(false)} />
      <EditCustomerModal open={!!editItem} customer={editItem} onClose={() => setEditItem(null)} />
      <ConfirmDialog
        open={!!confirmDelete}
        message="Hapus pelanggan ini?"
        loading={deleteCustomer.isPending}
        onConfirm={() => { deleteCustomer.mutate(confirmDelete!); setConfirmDelete(null) }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
