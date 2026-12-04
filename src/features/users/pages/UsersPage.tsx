import { useState, useMemo } from 'react'
import { Search, Plus, RotateCcw, UserIcon, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { PermissionGuard } from '@/components/auth/PermissionGuard'
import { useUsers } from '@/features/users/hooks/useUsers'
import { AddUserModal } from '@/features/users/components/AddUserModal'
import { EditUserModal } from '@/features/users/components/EditUserModal'
import type { UserItem } from '@/features/users/types/User'

const PAGE_SIZE = 10

export const UsersPage = () => {
  const { data: users, isLoading, isError, refetch } = useUsers()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(0)
  const [addOpen, setAddOpen] = useState(false)
  const [editUser, setEditUser] = useState<UserItem | null>(null)

  const filtered = useMemo(() => {
    if (!users) return []
    let result = users

    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (u) =>
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
      )
    }

    if (roleFilter !== 'All') {
      result = result.filter((u) => u.role === roleFilter)
    }

    if (statusFilter === 'Active') {
      result = result.filter((u) => u.is_active)
    } else if (statusFilter === 'Inactive') {
      result = result.filter((u) => !u.is_active)
    }

    return result
  }, [users, search, roleFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const paged = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  const handleRoleFilterChange = (value: string) => {
    setRoleFilter(value)
    setPage(0)
  }

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value)
    setPage(0)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">User Management</h1>
            <p className="text-sm text-muted-foreground">Kelola pengguna sistem</p>
          </div>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-[12px] bg-muted" />
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <ShieldAlert size={48} className="text-danger" />
        <p className="text-sm text-muted-foreground">Gagal memuat data pengguna</p>
        <Button variant="outline" onClick={() => refetch()}>
          <RotateCcw size={16} className="mr-2" />
          Coba Lagi
        </Button>
      </div>
    )
  }

  if (!users || users.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">User Management</h1>
            <p className="text-sm text-muted-foreground">Kelola pengguna sistem</p>
          </div>
          <PermissionGuard module="Users" action="create">
            <Button onClick={() => setAddOpen(true)}>
              <Plus size={16} className="mr-2" />
              Tambah User
            </Button>
          </PermissionGuard>
        </div>
        <div className="flex flex-col items-center justify-center gap-4 rounded-[16px] border border-border bg-[var(--card)] py-20">
          <UserIcon size={48} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Belum ada pengguna</p>
          <PermissionGuard module="Users" action="create">
            <Button variant="outline" onClick={() => setAddOpen(true)}>
              <Plus size={16} className="mr-2" />
              Tambah User Pertama
            </Button>
          </PermissionGuard>
        </div>
        <AddUserModal open={addOpen} onClose={() => setAddOpen(false)} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">User Management</h1>
          <p className="text-sm text-muted-foreground">Kelola pengguna sistem</p>
        </div>
        <PermissionGuard module="Users" action="create">
          <Button onClick={() => setAddOpen(true)}>
            <Plus size={16} className="mr-2" />
            Tambah User
          </Button>
        </PermissionGuard>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Cari nama atau email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0) }}
            className="h-10 w-full rounded-[12px] border border-border bg-transparent pl-9 pr-3 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </div>
        <Select value={roleFilter} onValueChange={handleRoleFilterChange}>
          <SelectTrigger className="w-40" aria-label="Filter role">
            <span>{roleFilter === 'All' ? 'Semua Role' : roleFilter}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">Semua Role</SelectItem>
            <SelectItem value="Owner">Owner</SelectItem>
            <SelectItem value="Admin">Admin</SelectItem>
            <SelectItem value="Cashier">Cashier</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
          <SelectTrigger className="w-40" aria-label="Filter status">
            <span>{statusFilter === 'All' ? 'Semua Status' : statusFilter}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">Semua Status</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-[16px] border border-border bg-[var(--card)] md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Bergabung</th>
              <th className="px-4 py-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((u) => (
              <tr key={u.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-xs font-semibold text-accent">
                      {u.full_name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-medium">{u.full_name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                <td className="px-4 py-3">
                  <span className="inline-block rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent">
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {u.is_active ? (
                    <span className="inline-block rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">
                      Active
                    </span>
                  ) : (
                    <span className="inline-block rounded-full bg-danger/10 px-2.5 py-0.5 text-xs font-medium text-danger">
                      Inactive
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {new Date(u.created_at).toLocaleDateString('id-ID', {
                    year: 'numeric', month: 'short', day: 'numeric',
                  })}
                </td>
                <td className="px-4 py-3 text-right">
                  <PermissionGuard module="Users" action="edit">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditUser(u)}
                    >
                      Edit
                    </Button>
                  </PermissionGuard>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {paged.map((u) => (
          <div
            key={u.id}
            className="rounded-[16px] border border-border bg-[var(--card)] p-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-sm font-semibold text-accent">
                {u.full_name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">{u.full_name}</p>
                <p className="text-xs text-muted-foreground">{u.email}</p>
              </div>
              {u.is_active ? (
                <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                  Active
                </span>
              ) : (
                <span className="rounded-full bg-danger/10 px-2 py-0.5 text-xs font-medium text-danger">
                  Inactive
                </span>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
              <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent">
                {u.role}
              </span>
              <div className="flex gap-2">
                <PermissionGuard module="Users" action="edit">
                  <Button variant="ghost" size="sm" onClick={() => setEditUser(u)}>
                    Edit
                  </Button>
                </PermissionGuard>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage === 0}
            onClick={() => setPage(safePage - 1)}
          >
            Sebelumnya
          </Button>
          <span className="px-2 text-muted-foreground">
            {safePage + 1} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages - 1}
            onClick={() => setPage(safePage + 1)}
          >
            Selanjutnya
          </Button>
        </div>
      )}

      {/* Info */}
      <p className="text-center text-xs text-muted-foreground">
        Menampilkan {Math.min(PAGE_SIZE, filtered.length)} dari {filtered.length} pengguna
        {filtered.length !== users.length && ` (difilter dari ${users.length})`}
      </p>

      <AddUserModal open={addOpen} onClose={() => setAddOpen(false)} />
      <EditUserModal open={!!editUser} user={editUser} onClose={() => setEditUser(null)} />
    </div>
  )
}
