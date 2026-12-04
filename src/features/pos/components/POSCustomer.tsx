import { useState, useRef, useEffect } from 'react'
import { User, ChevronDown } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { posService } from '../services/pos.service'

interface POSCustomerProps {
  customerId: string | null
  customerName: string | null
  onChange: (id: string | null, name: string | null) => void
}

export const POSCustomer = ({ customerId, customerName, onChange }: POSCustomerProps) => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  const { data: customers } = useQuery({
    queryKey: ['pos', 'customers', search],
    queryFn: () => posService.getCustomers(search || undefined),
    enabled: open,
  })

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-[8px] border border-border bg-transparent px-3 py-2 text-xs text-left"
        onClick={() => setOpen(!open)}
      >
        <User size={14} className="text-muted-foreground" />
        <span className="flex-1">{customerName ?? 'Guest (Walk-in)'}</span>
        <ChevronDown size={14} className="text-muted-foreground" />
      </button>
      {open && (
        <div className="absolute bottom-full mb-1 left-0 right-0 z-10 max-h-40 overflow-y-auto rounded-[8px] border border-border bg-background shadow-lg">
          <input
            type="text"
            placeholder="Cari pelanggan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="sticky top-0 w-full border-b border-border bg-background px-3 py-2 text-xs outline-none"
            autoFocus
          />
          <button
            type="button"
            className="flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-muted/50"
            onClick={() => { onChange(null, null); setOpen(false) }}
          >
            <User size={14} /> Guest (Walk-in)
          </button>
          {(customers ?? []).map((c) => (
            <button
              key={c.id}
              type="button"
              className={`flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-muted/50 ${customerId === c.id ? 'bg-accent/10' : ''}`}
              onClick={() => { onChange(c.id, c.name); setOpen(false) }}
            >
              <User size={14} />
              <div className="min-w-0">
                <p className="truncate">{c.name}</p>
                {c.phone && <p className="text-[10px] text-muted-foreground">{c.phone}</p>}
              </div>
            </button>
          ))}
          {customers?.length === 0 && <p className="px-3 py-2 text-xs text-muted-foreground">Tidak ditemukan</p>}
        </div>
      )}
    </div>
  )
}
