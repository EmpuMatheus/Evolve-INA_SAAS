export const APP_NAME = 'Evolve.ina POS'

export const PAYMENT_METHODS = ['Cash', 'QRIS', 'Transfer', 'Debit Card', 'Credit Card'] as const

export const USER_ROLE = ['Owner', 'Admin', 'Cashier'] as const

export const SALE_STATUS = ['Pending', 'Completed', 'Cancelled'] as const

export const PAYMENT_STATUS = ['Unpaid', 'Paid', 'Partial'] as const

export const PURCHASE_STATUS = ['Draft', 'Ordered', 'Received', 'Cancelled'] as const

export const INVENTORY_TRANSACTION_TYPE = [
  'OPENING',
  'STOCK_IN',
  'SALE',
  'ADJUSTMENT',
  'STOCK_OPNAME',
] as const

export const THEME = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
} as const

export const SIDEBAR = {
  EXPANDED_WIDTH: 280,
  COLLAPSED_WIDTH: 80,
} as const
