export interface POSCartItem {
  itemId: string
  variantId: string
  sku: string
  productName: string
  variantName: string | null
  sellingPrice: number
  qrCode: string
  serialNumber: number
  vendorName: string | null
}

export interface POSAvailableItem {
  id: string
  variantId: string
  sku: string
  productName: string
  variantName: string | null
  sellingPrice: number
  qrCode: string
  serialNumber: number
  vendorName: string | null
  categoryName: string | null
  stockAvailable: number
}

export interface POSCheckoutPreview {
  cartItems: POSCartItem[]
  subtotal: number
  discount: number
  grandTotal: number
  customerId: string | null
  customerName: string | null
  paymentMethod: string
  paymentAmount: number
}

export interface POSPaymentInput {
  method: string
  amount: number
  reference?: string
}
