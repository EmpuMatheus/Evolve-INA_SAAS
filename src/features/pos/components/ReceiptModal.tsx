import { X, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Receipt } from './Receipt'
import type { POSCartItem } from '../types/pos'

interface ReceiptModalProps {
  open: boolean
  onClose: () => void
  invoice: string
  transactionDate: string
  cashierName: string
  customerName: string | null
  items: POSCartItem[]
  subtotal: number
  discount: number
  grandTotal: number
  paymentMethod: string
  paymentAmount: number
  change: number
}

export const ReceiptModal = ({
  open,
  onClose,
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
}: ReceiptModalProps) => {
  const handlePrint = () => {
    window.print()
  }

  if (!open) return null

  const receiptItems = items.map((item) => ({
    productName: item.productName,
    sku: item.sku,
    qrCode: item.qrCode,
    sellingPrice: item.sellingPrice,
    quantity: 1,
  }))

  return (
    <div className="receipt-drawer-overlay">
      <div className="receipt-drawer">
        <div className="receipt-drawer-header">
          <h2>Preview Struk</h2>
          <button onClick={onClose} aria-label="Tutup">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>
        <div className="receipt-drawer-content">
          <div className="receipt-preview-container">
            <div className="receipt-preview">
              <Receipt
                invoice={invoice}
                transactionDate={transactionDate}
                cashierName={cashierName}
                customerName={customerName}
                items={receiptItems}
                subtotal={subtotal}
                discount={discount}
                grandTotal={grandTotal}
                paymentMethod={paymentMethod}
                paymentAmount={paymentAmount}
                change={change}
              />
            </div>
          </div>
        </div>
        <div className="receipt-drawer-footer">
          <Button onClick={handlePrint} variant="outline" className="w-full">
            <Printer size={16} className="mr-2" />
            Cetak Struk
          </Button>
        </div>
      </div>
    </div>
  )
}
