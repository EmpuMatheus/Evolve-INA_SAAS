import { ShoppingCart, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { POSCartItemRow } from './POSCartItem'
import { POSCustomer } from './POSCustomer'
import { POSPayment } from './POSPayment'
import type { POSCartItem } from '../types/pos'
import { formatPrice } from '@/lib/utils'

interface POSCartProps {
  items: POSCartItem[]
  onRemove: (itemId: string) => void
  onClear: () => void
  customerId: string | null
  customerName: string | null
  onCustomerChange: (id: string | null, name: string | null) => void
  discount: number
  onDiscountChange: (val: number) => void
  subtotal: number
  grandTotal: number
  canDiscount: boolean
  paymentMethod: string
  onPaymentMethodChange: (method: string) => void
  paymentAmount: number
  onPaymentAmountChange: (amount: number) => void
  onCheckout: () => void
}

export const POSCart = ({
  items, onRemove, onClear,
  customerId, customerName, onCustomerChange,
  discount, onDiscountChange,
  subtotal, grandTotal, canDiscount,
  paymentMethod, onPaymentMethodChange,
  paymentAmount, onPaymentAmountChange,
  onCheckout,
}: POSCartProps) => (
  <div className="flex h-full flex-col rounded-[16px] border border-border bg-[var(--card)]">
    <div className="flex items-center justify-between border-b border-border px-4 py-3">
      <div className="flex items-center gap-2">
        <ShoppingCart size={16} className="text-accent" />
        <h2 className="text-sm font-semibold">Keranjang</h2>
        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">{items.length}</span>
      </div>
      {items.length > 0 && (
        <button onClick={onClear} className="text-xs text-muted-foreground hover:text-danger">Hapus Semua</button>
      )}
    </div>

    <div className="flex-1 overflow-y-auto space-y-1.5 p-3">
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-12">
          <Package size={32} className="text-muted-foreground" />
          <p className="text-xs text-muted-foreground">Keranjang kosong</p>
          <p className="text-[10px] text-muted-foreground">Scan atau cari barang untuk memulai</p>
        </div>
      ) : (
        items.map((item) => <POSCartItemRow key={item.itemId} item={item} onRemove={onRemove} />)
      )}
    </div>

    {items.length > 0 && (
      <div className="border-t border-border p-3 space-y-3">
        <POSCustomer
          customerId={customerId}
          customerName={customerName}
          onChange={onCustomerChange}
        />

        {canDiscount && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground shrink-0">Diskon</span>
            <Input
              type="number"
              className="h-8 text-sm text-right"
              value={discount || ''}
              onChange={(e) => onDiscountChange(Math.max(0, Number(e.target.value)))}
              placeholder="0"
            />
          </div>
        )}

        <div className="space-y-1 text-xs">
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
            <span>Total</span>
            <span>{formatPrice(grandTotal)}</span>
          </div>
        </div>

        <POSPayment
          method={paymentMethod}
          onMethodChange={onPaymentMethodChange}
          amount={paymentAmount}
          onAmountChange={onPaymentAmountChange}
          grandTotal={grandTotal}
        />

        <Button className="w-full" size="lg" onClick={onCheckout} disabled={items.length === 0}>
          Checkout
        </Button>
      </div>
    )}
  </div>
)
