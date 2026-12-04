import { useCallback, useMemo, useState } from 'react'
import { Package, QrCode, Printer, Loader2, Lock, Search, Download, X as XIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useInventoryItems } from '@/features/inventory/hooks/useInventoryItems'
import { inventoryService } from '@/features/inventory/services/inventory.service'
import { QRDetailModal } from '@/features/inventory/components/QRDetailModal'
import type { InventoryItemType } from '@/features/inventory/types/Inventory'
import { formatPrice } from '@/lib/utils'
import QRCode from 'qrcode'
import { jsPDF } from 'jspdf'

interface InventoryItemsSectionProps {
  variantId: string
}

const STATUS_FILTERS = ['ALL', 'AVAILABLE', 'DAMAGED', 'LOST', 'RETURNED', 'SOLD'] as const

const statusBadge: Record<string, string> = {
  AVAILABLE: 'bg-success/10 text-success',
  SOLD: 'bg-muted text-muted-foreground',
  DAMAGED: 'bg-danger/10 text-danger',
  LOST: 'bg-danger/20 text-danger font-semibold',
  RETURN: 'bg-warning/10 text-warning',
  RETURNED: 'bg-warning/10 text-warning',
}

async function generateQRDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, { width: 300, margin: 1, color: { dark: '#000000', light: '#ffffff' } })
}

async function generateLabelPdf(labels: { qrDataUrl: string; name: string; price: string; displayNumber: number }[]) {
  const W = 54; const H = 42; const PAD = 3; const QR_SZ = 18; const QR_GAP = 2
  const pdf = new jsPDF({ unit: 'mm', format: [W, H], orientation: 'landscape' })
  for (let i = 0; i < labels.length; i++) {
    if (i > 0) pdf.addPage([W, H])
    const { qrDataUrl, name, price, displayNumber } = labels[i]
    const ch = H - PAD * 2
    const qrX = PAD; const qrY = PAD + (ch - QR_SZ) / 2
    pdf.addImage(qrDataUrl, 'PNG', qrX, qrY, QR_SZ, QR_SZ)
    const ix = PAD + QR_SZ + QR_GAP; const iw = W - PAD - ix
    const noText = `NO. ${displayNumber}`
    pdf.setFont('Helvetica', 'normal'); pdf.setFontSize(8)
    let lines = pdf.splitTextToSize(name, iw)
    if (lines.length > 2) {
      let s = name
      for (let n = 0; n < 80; n++) { s = s.slice(0, -1); const l = pdf.splitTextToSize(s + '...', iw); if (l.length <= 2) { lines = l; break } }
    }
    const nameLines = lines
    pdf.setFont('Helvetica', 'bold')
    let priceSize = 12; pdf.setFontSize(priceSize)
    while (pdf.getTextWidth(price) > iw && priceSize > 8) { priceSize--; pdf.setFontSize(priceSize) }
    const noSize = 9; const noH = noSize * 0.38; const noGap = 1.5; const nlh = 3; const pGap = 1.5; const pH = priceSize * 0.38
    const bH = noH + noGap + nameLines.length * nlh + pGap + pH
    const bTop = PAD + (ch - bH) / 2; let y = bTop + 2
    pdf.setFont('Helvetica', 'bold'); pdf.setFontSize(noSize); pdf.text(noText, ix, y); y += noH + noGap
    pdf.setFont('Helvetica', 'normal'); pdf.setFontSize(8)
    for (const line of nameLines) { pdf.text(line, ix, y); y += nlh }
    pdf.setFont('Helvetica', 'bold'); pdf.setFontSize(priceSize)
    pdf.text(price, ix, bTop + noH + noGap + nameLines.length * nlh + pGap + priceSize * 0.25)
  }
  pdf.output('dataurlnewwindow')
}

export const InventoryItemsSection = ({ variantId }: InventoryItemsSectionProps) => {
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const { data: items, isLoading } = useInventoryItems(variantId, statusFilter === 'ALL' ? undefined : statusFilter, searchQuery || undefined)
  const [isPrinting, setIsPrinting] = useState(false)
  const [isPrintSingle, setIsPrintSingle] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [detailItem, setDetailItem] = useState<InventoryItemType | null>(null)
  const [isBulkUpdating, setIsBulkUpdating] = useState(false)

  const availableItems = useMemo(() => (items ?? []).filter((i) => i.status === 'AVAILABLE'), [items])

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next })
  }

  const toggleSelectAll = () => {
    if (!items) return
    if (selectedIds.size === items.length) setSelectedIds(new Set())
    else setSelectedIds(new Set(items.map((i) => i.id)))
  }

  const handlePrint = useCallback(async (item: InventoryItemType) => {
    if (item.status !== 'AVAILABLE') { toast.error('QR hanya dapat dicetak untuk barang yang masih AVAILABLE'); return }
    if (isPrintSingle) return
    setIsPrintSingle(true)
    try {
      const qrDataUrl = await generateQRDataUrl(item.qr_code)
      await generateLabelPdf([{ qrDataUrl, name: item.product_name || item.sku, price: formatPrice(item.selling_price ?? 0), displayNumber: 1 }])
      await inventoryService.updatePrintCount([item.id])
    } catch { toast.error('Gagal mencetak label QR') }
    finally { setIsPrintSingle(false) }
  }, [isPrintSingle])

  const handlePrintAll = useCallback(async () => {
    if (availableItems.length === 0) { toast.error('Tidak ada QR aktif yang dapat dicetak.'); return }
    setIsPrinting(true)
    try {
      const labels = await Promise.all(availableItems.map(async (item, index) => ({ qrDataUrl: await generateQRDataUrl(item.qr_code), name: item.product_name || item.sku, price: formatPrice(item.selling_price ?? 0), displayNumber: index + 1 })))
      await generateLabelPdf(labels)
      await inventoryService.updatePrintCount(availableItems.map((i) => i.id))
    } catch { toast.error('Gagal mencetak semua label QR') }
    finally { setIsPrinting(false) }
  }, [availableItems])

  const handlePrintSelected = useCallback(async () => {
    const selectedItems = (items ?? []).filter((i) => selectedIds.has(i.id))
    const available = selectedItems.filter((i) => i.status === 'AVAILABLE')
    if (available.length === 0) { toast.error('Tidak ada item AVAILABLE yang dipilih'); return }
    setIsPrinting(true)
    try {
      const labels = await Promise.all(available.map(async (item, index) => ({ qrDataUrl: await generateQRDataUrl(item.qr_code), name: item.product_name || item.sku, price: formatPrice(item.selling_price ?? 0), displayNumber: index + 1 })))
      await generateLabelPdf(labels)
      await inventoryService.updatePrintCount(available.map((i) => i.id))
      setSelectedIds(new Set())
    } catch { toast.error('Gagal mencetak') }
    finally { setIsPrinting(false) }
  }, [items, selectedIds])

  const handleBulkStatus = useCallback(async (newStatus: string) => {
    const selectedItems = (items ?? []).filter((i) => selectedIds.has(i.id))
    if (selectedItems.length === 0) { toast.error('Pilih item terlebih dahulu'); return }
    setIsBulkUpdating(true)
    try {
      await inventoryService.bulkUpdateItemStatus(selectedItems.map((i) => i.id), newStatus)
      toast.success(`${selectedItems.length} item diubah`)
      setSelectedIds(new Set())
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Gagal mengubah status') }
    finally { setIsBulkUpdating(false) }
  }, [items, selectedIds])

  const handleExport = useCallback(async () => {
    try {
      const csv = await inventoryService.exportInventoryItems(variantId)
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url; a.download = `inventory-items-${variantId}.csv`; a.click()
      URL.revokeObjectURL(url)
      toast.success('Data berhasil di-export')
    } catch { toast.error('Gagal export data') }
  }, [variantId])

  if (isLoading) {
    return <div className="space-y-2"><h3 className="text-base font-semibold mb-3">Stock Barang</h3><div className="h-20 animate-pulse rounded-[12px] bg-muted" /></div>
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold">Stock Barang</h3>
        <div className="flex items-center gap-2">
          {items && items.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download size={14} className="mr-1" />Export
            </Button>
          )}
          {availableItems.length > 0 && (
            <Button variant="outline" size="sm" onClick={handlePrintAll} disabled={isPrinting}>
              {isPrinting ? <Loader2 size={14} className="mr-1 animate-spin" /> : <Printer size={14} className="mr-1" />}
              {isPrinting ? `Mencetak ${availableItems.length}...` : `Cetak Semua QR (${availableItems.length})`}
            </Button>
          )}
        </div>
      </div>

      {items && items.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Cari QR / SKU / Nama / Supplier..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-border bg-transparent pl-8 pr-3 text-xs outline-none focus:border-accent"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((f) => (
              <button key={f} type="button"
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${statusFilter === f ? 'bg-accent text-white' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
                onClick={() => setStatusFilter(f)}>
                {f === 'ALL' ? 'Semua' : f.charAt(0) + f.slice(1).toLowerCase()}
                <span className="ml-1 opacity-60">({f === 'ALL' ? items.length : items.filter((i) => i.status === f).length})</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedIds.size > 0 && (
        <div className="mb-3 flex items-center gap-2 rounded-[10px] border border-accent bg-accent/5 px-3 py-2 text-sm">
          <span className="font-medium">{selectedIds.size} dipilih</span>
          <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} className="h-6 text-xs"><XIcon size={12} className="mr-1" />Batal</Button>
          <div className="ml-auto flex gap-1.5">
            <Button variant="outline" size="sm" onClick={handlePrintSelected} disabled={isPrinting} className="h-7 text-xs">
              {isPrinting ? <Loader2 size={12} className="mr-1 animate-spin" /> : <Printer size={12} className="mr-1" />}Cetak
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkStatus('DAMAGED')} disabled={isBulkUpdating} className="h-7 text-xs text-danger">
              {isBulkUpdating ? <Loader2 size={12} className="mr-1 animate-spin" /> : null}Rusak
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkStatus('LOST')} disabled={isBulkUpdating} className="h-7 text-xs text-danger">
              {isBulkUpdating ? <Loader2 size={12} className="mr-1 animate-spin" /> : null}Hilang
            </Button>
          </div>
        </div>
      )}

      {!items || items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-[16px] border border-border bg-[var(--card)] py-12">
          <Package size={40} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{searchQuery ? 'Tidak ditemukan' : 'Belum ada item barang'}</p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-[16px] border border-border bg-[var(--card)] md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-3 py-3 w-8">
                    <input type="checkbox" checked={items.length > 0 && selectedIds.size === items.length} onChange={toggleSelectAll} className="cursor-pointer" />
                  </th>
                  <th className="px-4 py-3 font-medium">QR Code</th>
                  <th className="px-4 py-3 font-medium">Kode QR</th>
                  <th className="px-4 py-3 font-medium">Nama Barang</th>
                  <th className="px-4 py-3 font-medium">Supplier</th>
                  <th className="px-4 py-3 font-medium text-right">Harga Jual</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Cetakan</th>
                  <th className="px-4 py-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0">
                    <td className="px-3 py-3">
                      <input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleSelect(item.id)} className="cursor-pointer" />
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => setDetailItem(item)} className="cursor-pointer hover:opacity-70 transition-opacity">
                        <QrCode size={20} className="text-accent" />
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{item.qr_code}</td>
                    <td className="px-4 py-3 font-medium">{item.product_name || item.sku}</td>
                    <td className="px-4 py-3 text-muted-foreground">{item.vendor_name || '-'}</td>
                    <td className="px-4 py-3 text-right">{formatPrice(item.selling_price ?? 0)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge[item.status] || ''}`}>{item.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-muted-foreground">{item.printed_count ?? 0}</td>
                    <td className="px-4 py-3">
                      {item.status === 'AVAILABLE' ? (
                        <Button variant="ghost" size="sm" onClick={() => handlePrint(item)} disabled={isPrintSingle || isPrinting}>
                          {isPrintSingle ? <Loader2 size={14} className="mr-1 animate-spin" /> : <Printer size={14} className="mr-1" />}Cetak
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Lock size={12} /> Tidak dapat dicetak</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 md:hidden">
            {items.map((item) => (
              <div key={item.id} className="rounded-[12px] border border-border bg-[var(--card)] p-3 text-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleSelect(item.id)} className="cursor-pointer" />
                    <span className="font-mono text-xs font-medium">{item.qr_code}</span>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge[item.status] || ''}`}>{item.status}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{item.vendor_name ? `${item.vendor_name} • ` : ''}{formatPrice(item.selling_price ?? 0)}</p>
                <div className="mt-1 flex items-center justify-between">
                  <button onClick={() => setDetailItem(item)} className="text-accent text-xs hover:underline">Detail QR</button>
                  {item.status === 'AVAILABLE' ? (
                    <Button variant="ghost" size="sm" className="h-7" onClick={() => handlePrint(item)} disabled={isPrintSingle || isPrinting}>
                      {isPrintSingle ? <Loader2 size={12} className="mr-1 animate-spin" /> : <Printer size={12} className="mr-1" />}Cetak
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Lock size={10} /> Tidak dapat dicetak</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {detailItem && (
        <QRDetailModal item={detailItem} open={true} onClose={() => setDetailItem(null)} />
      )}
    </div>
  )
}
