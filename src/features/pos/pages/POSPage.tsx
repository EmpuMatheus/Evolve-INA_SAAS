import { useEffect, useRef, useCallback, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { usePermission } from '@/hooks/usePermission'
import { posService } from '../services/pos.service'
import { usePOS } from '../hooks/usePOS'
import { usePOSCheckout } from '../hooks/usePOSCheckout'
import { POSSearch } from '../components/POSSearch'
import { POSScanner } from '../components/POSScanner'
import { POSProductCard } from '../components/POSProductCard'
import { POSCart } from '../components/POSCart'
import { POSCheckoutModal } from '../components/POSCheckoutModal'
import { ReceiptPreviewDrawer } from '../components/ReceiptPreviewDrawer'
import type { POSAvailableItem, POSCartItem } from '../types/pos'

export const POSPage = () => {
  const { user } = useAuth()
  const { can } = usePermission()
  const searchRef = useRef<HTMLInputElement>(null)
  const [showReceiptDrawer, setShowReceiptDrawer] = useState(false)

  const { data: items, isLoading } = useQuery({
    queryKey: ['pos', 'items'],
    queryFn: () => posService.getAvailableItems(),
  })

  const {
    items: cartItems, addItem, removeItem, clearCart,
    customerId, setCustomerId, customerName, setCustomerName,
    discount, setDiscount,
    subtotal, grandTotal,
  } = usePOS()

  const {
    isModalOpen, openModal, closeModal,
    paymentMethod, setPaymentMethod,
    paymentAmount, setPaymentAmount,
  } = usePOSCheckout()

  const [receiptData, setReceiptData] = useState<{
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
  } | null>(null)

  const addToCart = useCallback((item: { id: string; variantId: string; sku: string; productName: string; variantName: string | null; sellingPrice: number; qrCode: string; serialNumber: number; vendorName: string | null }) => {
    if (cartItems.some((i) => i.itemId === item.id)) {
      toast.error('Item sudah ada di cart')
      return
    }
    const cartItem: POSCartItem = {
      itemId: item.id,
      variantId: item.variantId,
      sku: item.sku,
      productName: item.productName,
      variantName: item.variantName,
      sellingPrice: item.sellingPrice,
      qrCode: item.qrCode,
      serialNumber: item.serialNumber,
      vendorName: item.vendorName,
    }
    addItem(cartItem)
    toast.success(`${item.productName} ditambahkan`)
    searchRef.current?.focus()
  }, [cartItems, addItem])

  const handleScanError = useCallback((message: string) => {
    toast.error(message)
  }, [])

  const handleAddFromSearch = useCallback((available: POSAvailableItem) => {
    addToCart(available)
  }, [addToCart])

  const handleCheckoutSuccess = useCallback((receiptData: {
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
  }) => {
    clearCart()
    setCustomerId(null)
    setCustomerName(null)
    setDiscount(0)
    setPaymentMethod('Cash')
    setPaymentAmount(0)
    setReceiptData(receiptData)
    setShowReceiptDrawer(true)
    searchRef.current?.focus()
  }, [clearCart, setCustomerId, setCustomerName, setDiscount, setPaymentMethod, setPaymentAmount])

  const handleCheckout = useCallback(() => {
    if (cartItems.length === 0) return
    openModal()
  }, [cartItems.length, openModal])


  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // F3: Focus on search
      if (e.key === 'F3' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
        return
      }
      // ESC: Close modal or clear focus
      if (e.key === 'Escape') {
        if (isModalOpen) {
          closeModal()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isModalOpen, closeModal])


  // Auto-focus search on mount
  useEffect(() => {
    searchRef.current?.focus()
  }, [])

  const canDiscount = can('POS', 'edit')
  const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  return (
    <div className="flex h-[calc(100vh-5rem)] flex-col gap-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <div>
          <h1 className="text-sm font-semibold">Point of Sale</h1>
          <p className="text-xs text-muted-foreground">{today}</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span>Kasir: <strong className="text-foreground">{user?.full_name || '-'}</strong></span>
        </div>
      </div>

      {/* Main */}
      <div className="flex flex-1 gap-0 overflow-hidden">
        {/* Left: Scanner + Search + Product List */}
        <div className="flex flex-1 flex-col overflow-hidden border-r border-border">
          <div className="space-y-2 p-3">
            <POSScanner onItemScanned={addToCart} onScanError={handleScanError} />
            <POSSearch onSelect={handleAddFromSearch} inputRef={searchRef} />
          </div>
          {isLoading ? (
            <div className="flex-1 space-y-2 p-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-[10px] bg-muted" />
              ))}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-1.5 p-3">
              {(items ?? []).length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-16 text-muted-foreground">
                  <p className="text-sm">Tidak ada barang tersedia</p>
                  <p className="text-xs">Lakukan Stock In terlebih dahulu</p>
                </div>
              ) : (
                (items ?? []).map((item) => (
                  <POSProductCard key={item.id} item={item} onAdd={handleAddFromSearch} />
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: Cart */}
        <div className="w-[420px] shrink-0">
          <POSCart
            items={cartItems}
            onRemove={removeItem}
            onClear={clearCart}
            customerId={customerId}
            customerName={customerName}
            onCustomerChange={(id, name) => { setCustomerId(id); setCustomerName(name) }}
            discount={discount}
            onDiscountChange={setDiscount}
            subtotal={subtotal}
            grandTotal={grandTotal}
            canDiscount={canDiscount}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={setPaymentMethod}
            paymentAmount={paymentAmount}
            onPaymentAmountChange={setPaymentAmount}
            onCheckout={handleCheckout}
          />
        </div>
      </div>

      <POSCheckoutModal
        open={isModalOpen}
        onClose={closeModal}
        items={cartItems}
        subtotal={subtotal}
        discount={discount}
        grandTotal={grandTotal}
        customerName={customerName}
        customerId={customerId}
        paymentMethod={paymentMethod}
        paymentAmount={paymentAmount}
        onCheckoutSuccess={handleCheckoutSuccess}
      />

      {receiptData && showReceiptDrawer && (
        <ReceiptPreviewDrawer
          open={showReceiptDrawer}
          onClose={() => {
            setShowReceiptDrawer(false)
            setReceiptData(null)
            searchRef.current?.focus()
          }}
          invoice={receiptData.invoice}
          transactionDate={receiptData.transactionDate}
          cashierName={receiptData.cashierName}
          customerName={receiptData.customerName}
          items={receiptData.items}
          subtotal={receiptData.subtotal}
          discount={receiptData.discount}
          grandTotal={receiptData.grandTotal}
          paymentMethod={receiptData.paymentMethod}
          paymentAmount={receiptData.paymentAmount}
          change={receiptData.change}
        />
      )}
    </div>
  )
}
