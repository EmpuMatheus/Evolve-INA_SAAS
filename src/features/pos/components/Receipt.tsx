import { formatPrice } from '@/lib/utils'

interface ReceiptItem {
  productName: string
  sku: string
  qrCode: string
  sellingPrice: number
  quantity?: number
}

interface ReceiptProps {
  invoice: string
  transactionDate: string
  cashierName: string
  customerName: string | null
  items: ReceiptItem[]
  subtotal: number
  discount: number
  grandTotal: number
  paymentMethod: string
  paymentAmount: number
  change: number
}

export const Receipt = ({
  invoice,
  transactionDate,
  cashierName,
  customerName,
  items,
  subtotal,
  discount,
  grandTotal,
  paymentMethod,
  paymentAmount,
  change,
}: ReceiptProps) => {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="print-receipt w-[58mm] bg-white p-1 font-sans text-[10px]">
      {/* Header */}
      <div className="text-center mb-2">
        <h1 className="text-lg font-bold uppercase tracking-wider">Evolve.ina</h1>
        <p className="text-xs">Point of Sale</p>
      </div>

      {/* Divider */}
      <div className="mb-2 border-t border-dashed border-gray-400" />

      {/* Invoice Info */}
      <div className="mb-2 space-y-0.5 text-[9px]">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Invoice:</span>
          <span className="font-mono font-semibold">{invoice}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Tanggal:</span>
          <span>{formatDate(transactionDate)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Kasir:</span>
          <span>{cashierName}</span>
        </div>
        {customerName && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Pelanggan:</span>
            <span>{customerName}</span>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="mb-2 border-t border-dashed border-gray-400" />

      {/* Items */}
      <div className="mb-2 space-y-0.5">
        {items.map((item, index) => (
          <div key={index} className="flex justify-between items-center text-[9px]">
            <span className="truncate flex-1">{item.productName}</span>
            <span className="text-center w-6">{(item.quantity ?? 1)}x</span>
            <span className="font-mono text-right">{formatPrice(item.sellingPrice * (item.quantity ?? 1))}</span>
          </div>
        ))}
      </div>

      {/* Divider */}
      <div className="mb-2 border-t border-dashed border-gray-400" />

      {/* Totals */}
      <div className="mb-2 space-y-0.5 text-[9px]">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatPrice(subtotal)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Diskon</span>
            <span>{formatPrice(-discount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-gray-400 pt-0.5 font-bold">
          <span>TOTAL</span>
          <span>{formatPrice(grandTotal)}</span>
        </div>
      </div>

      {/* Payment */}
      <div className="mb-2 space-y-0.5 text-[9px]">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Pembayaran:</span>
          <span className="font-medium">{paymentMethod}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Bayar:</span>
          <span>{formatPrice(paymentAmount)}</span>
        </div>
        {change > 0 && (
          <div className="flex justify-between font-bold">
            <span className="text-muted-foreground">Kembalian:</span>
            <span>{formatPrice(change)}</span>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="mb-2 border-t border-dashed border-gray-400" />

      {/* Footer */}
      <div className="text-center text-[9px] text-muted-foreground">
        <p className="mb-1">Terima kasih atas pembelian Anda</p>
        <p>Selamat Belanja!</p>
      </div>
    </div>
  )
}
