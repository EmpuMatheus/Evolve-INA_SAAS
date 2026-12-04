import { useState, useCallback } from 'react'
import type { POSCartItem } from '../types/pos'

export const usePOS = () => {
  const [items, setItems] = useState<POSCartItem[]>([])
  const [customerId, setCustomerId] = useState<string | null>(null)
  const [customerName, setCustomerName] = useState<string | null>(null)
  const [discount, setDiscount] = useState(0)

  const addItem = useCallback((item: POSCartItem) => {
    setItems((prev) => [...prev, item])
  }, [])

  const removeItem = useCallback((itemId: string) => {
    setItems((prev) => prev.filter((i) => i.itemId !== itemId))
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
    setDiscount(0)
  }, [])

  const subtotal = items.reduce((sum, i) => sum + i.sellingPrice, 0)
  const grandTotal = Math.max(0, subtotal - discount)

  return {
    items, addItem, removeItem, clearCart,
    customerId, setCustomerId, customerName, setCustomerName,
    discount, setDiscount,
    subtotal, grandTotal, itemCount: items.length,
  }
}
