import { useState } from 'react'
import { X, ShoppingCart, User, CreditCard, Package, AlertCircle } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { posService } from '../services/pos.service'
import type { POSCartItem } from '../types/pos'
import { formatPrice } from '@/lib/utils'

interface CheckoutReceiptData {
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

interface POSCheckoutModalProps {
  open: boolean
  onClose: () => void
  items: POSCartItem[]
  subtotal: number
  discount: number
  grandTotal: number
  customerName: string | null
  customerId: string | null
  paymentMethod: string
  paymentAmount: number
  onCheckoutSuccess: (receiptData: CheckoutReceiptData) => void
}

export const POSCheckoutModal = ({
  open, onClose, items, subtotal, discount, grandTotal,
  customerName, customerId, paymentMethod, paymentAmount,
  onCheckoutSuccess,
}: POSCheckoutModalProps) => {
  const [isProcessing, setIsProcessing] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const queryClient = useQueryClient()

  if (!open) return null

  const validateCheckout = (): { valid: boolean; error?: string } => {
    if (items.length === 0) {
      return { valid: false, error: 'Keranjang kosong' }
    }

    if (paymentMethod === 'Cash') {
      if (paymentAmount <= 0) {
        return { valid: false, error: 'Jumlah pembayaran harus diisi' }
      }
      if (paymentAmount < grandTotal) {
        return { valid: false, error: `Pembayaran kurang Rp ${formatPrice(grandTotal - paymentAmount)}` }
      }
    } else {
      if (paymentAmount !== grandTotal) {
        return { valid: false, error: `Pembayaran harus sesuai total: Rp ${formatPrice(grandTotal)}` }
      }
    }

    return { valid: true }
  }

  const handleCheckout = async () => {
    setValidationError(null)

    const validation = validateCheckout()
    if (!validation.valid) {
      setValidationError(validation.error || 'Validasi gagal')
      toast.error(validation.error || 'Validasi gagal')
      return
    }

    setIsProcessing(true)

    try {
      const itemIds = items.map(item => item.itemId)

      const result = await posService.checkout({
        itemIds,
        customerId: customerId || null,
        discount,
        paymentMethod,
        paymentAmount,
      })

      toast.success(`Transaksi berhasil! Invoice: ${result.invoice}`)

      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-items'] })

      // Pass receipt data to parent
      onCheckoutSuccess({
        invoice: result.invoice,
        transactionDate: new Date().toISOString(),
        cashierName: result.itemsCount > 0 ? 'Kasir' : 'Kasir',
        customerName: customerName || null,
        items,
        subtotal: result.subtotal,
        discount,
        grandTotal: result.grandTotal,
        paymentMethod,
        paymentAmount,
        change: result.change,
      })
      onClose()
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Checkout gagal'
      setValidationError(errorMsg)
      toast.error(errorMsg)
    } finally {
      setIsProcessing(false)
    }
  }

  const change = Math.max(0, paymentAmount - grandTotal)

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-8">
      <div className="w-full max-w-lg rounded-xl border bg-background p-6 shadow-2xl dark:bg-zinc-950">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Konfirmasi Checkout</h2>
          <button onClick={onClose} aria-label="Tutup" disabled={isProcessing}>
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        {validationError && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/5 p-3">
            <AlertCircle size={16} className="mt-0.5 shrink-0 text-danger" />
            <p className="text-xs text-danger">{validationError}</p>
          </div>
        )}

        <div className="space-y-4">
          <div className="rounded-[10px] border border-border bg-muted/30 p-3 text-xs space-y-2">
            <div className="flex items-center gap-2">
              <ShoppingCart size={14} className="text-muted-foreground" />
              <span className="font-medium">Items ({items.length})</span>
            </div>
            <div className="max-h-32 space-y-1 overflow-y-auto">
              {items.map((item) => (
                <div key={item.itemId} className="flex items-center gap-2">
                  <Package size={10} className="text-muted-foreground shrink-0" />
                  <span className="font-mono text-[10px] text-muted-foreground truncate flex-1">{item.qrCode}</span>
                  <span className="font-medium shrink-0">{formatPrice(item.sellingPrice)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <User size={14} className="text-muted-foreground" />
            <span className="text-muted-foreground">Pelanggan:</span>
            <span className="font-medium">{customerName ?? 'Guest (Walk-in)'}</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <CreditCard size={14} className="text-muted-foreground" />
            <span className="text-muted-foreground">Pembayaran:</span>
            <span className="font-medium">{paymentMethod}</span>
            {paymentAmount > 0 && <span className="font-medium ml-auto">{formatPrice(paymentAmount)}</span>}
          </div>

          <div className="rounded-[10px] border border-border bg-muted/30 p-3 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between">
                <span className="text-danger">Diskon</span>
                <span className="text-danger">-{formatPrice(discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-1 text-sm font-bold">
              <span>Grand Total</span>
              <span>{formatPrice(grandTotal)}</span>
            </div>
            {paymentMethod === 'Cash' && change > 0 && (
              <div className="flex justify-between pt-1 border-t border-border text-success font-semibold">
                <span>Kembalian</span>
                <span>{formatPrice(change)}</span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose} disabled={isProcessing}>
              Batal
            </Button>
            <Button onClick={handleCheckout} disabled={isProcessing}>
              {isProcessing ? 'Memproses...' : 'Konfirmasi Pembayaran'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
