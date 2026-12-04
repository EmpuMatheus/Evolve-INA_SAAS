# Sprint 6 — POS Module Architecture (Revised)

## 1. Data Flow

```
┌─────────────┐     ┌──────────────┐     ┌──────────────────┐
│  Frontend    │     │  Service     │     │  Database (RPC)  │
│  (React)     │────▶│  Layer       │────▶│  PostgreSQL      │
└──────┬───────┘     └──────┬───────┘     └────────┬─────────┘
       │                    │                       │
  ┌────▼────┐         ┌────▼────┐            ┌─────▼───────┐
  │ POSPage │         │ POS     │            │ checkout_   │
  │ POSCart │◀────────│ Service │◀───────────│ pos()       │
  │ Scanner │  React  │ Layer   │   RPC      │ void_sale() │
  │ Search  │  Query  │         │   Call      │ next_inv()  │
  └─────────┘         └─────────┘            └─────────────┘
                              │                       │
                              │                  ┌────▼───────┐
                         ┌────▼────┐             │ inventory_ │
                         │ TanStack │◀────────────│ items      │
                         │ Query    │  Trigger     │ item_hist. │
                         │ Cache    │             └────────────┘
                         └─────────┘
```

## 2. Folder Structure

```
src/features/pos/
  ├── pages/
  │   └── POSPage.tsx                # Main POS screen
  ├── components/
  │   ├── POSCart.tsx                # Shopping cart (individual items)
  │   ├── POSCartItem.tsx            # Single cart row with remove
  │   ├── POSScanner.tsx             # QR scanner (webcam)
  │   ├── POSSearch.tsx              # Manual item search
  │   ├── POSPayment.tsx             # Payment form
  │   ├── POSDiscount.tsx            # Discount input (Admin/Owner)
  │   ├── POSReceipt.tsx             # Receipt print via jsPDF
  │   ├── POSHistory.tsx             # Transaction history list
  │   ├── POSHistoryDetail.tsx       # Single transaction detail
  │   └── POSVoidModal.tsx           # Void confirmation
  ├── hooks/
  │   ├── usePOS.ts                  # Main POS cart state
  │   ├── usePOSCheckout.ts          # Checkout mutation
  │   ├── usePOSItems.ts             # Fetch AVAILABLE items
  │   ├── usePOSScanner.ts           # QR scanner hook
  │   ├── usePOSHistory.ts           # Transaction history query
  │   └── usePOSVoid.ts              # Void mutation
  ├── services/
  │   └── pos.service.ts             # All POS API calls
  └── types/
      └── pos.ts                     # POS-specific types
```

## 3. Business Flow: QR-Based Individual Item

- **Source of truth**: `inventory_items` — setiap baris adalah SATU item fisik.
- **Scan/Search**: menghasilkan 1 inventory_item → langsung masuk cart.
- **Cart**: berisi daftar `inventory_item` INDIVIDUAL (TIDAK ada agregasi variant).
- **sale_items**: 1 row per inventory_item (qty selalu 1).
- **Subtotal**: SUM(selling_price) dari setiap item.
- **Diskon**: nominal Rupiah, hanya Owner/Admin.
- **Pajak**: TIDAK ADA di Sprint 6 (pindah ke Sprint Finance).

## 4. Integration with Sprint 5

### 4.1 Existing Components Used

| Sprint 5 Component | Usage in POS |
|--------------------|--------------|
| `useAuth` | Get cashier identity |
| `usePermission` | Check role for discount/void |
| `InventoryItemType` | Base type for POS items |
| `QRCode` lib (qrcode) | Generate receipt QR (backlog) |
| `jsPDF` | Receipt print (58mm) |
| `formatPrice` (utils) | Price formatting |
| `Button`, `Input`, `Select`, `Dialog` | UI primitives |

### 4.2 Existing Database Tables Used

| Table | Read | Write |
|-------|------|-------|
| `inventory_items` | Get AVAILABLE items | Update status to SOLD |
| `item_history` | — | Insert via trigger (status change) |
| `inventory_transactions` | — | Insert on checkout |
| `product_variants` | Join for SKU/name | — |
| `products` | Join for product name | — |
| `sales` | Read own/Admin all | Insert + update void |
| `sale_items` | Read own/Admin all | Insert |
| `payments` | Read own/Admin all | Insert |
| `customers` | Read selected | — |
| `users` | Get cashier name | — |

## 5. State Management

### 5.1 POS State (usePOS)

```typescript
interface POSState {
  items: POSCartItem[]             // Individual inventory_items in cart
  customer: Customer | null        // Selected customer
  discount: number                 // Discount nominal (Rupiah)
  paymentMethod: PaymentMethod     // Selected payment
  amountPaid: number               // Amount paid by customer
  isProcessing: boolean            // Checkout in progress
}

interface POSCartItem {
  itemId: string                   // inventory_items.id
  variantId: string                // product_variants.id
  sku: string
  productName: string
  sellingPrice: number
  // No qty field — item individu, 1 row = 1 item
}
```

### 5.2 React Query Keys

```typescript
['pos', 'items']                   // Available items (all)
['pos', 'items', 'search', q]      // Search results
['pos', 'history']                 // Transaction history
['pos', 'history', saleId]         // Transaction detail
['pos', 'customers']               // Customer list
['pos', 'customers', 'search', q]  // Customer search
```

### 5.3 Cache Invalidation

| Mutation | Invalidate Keys |
|----------|-----------------|
| Checkout | `['pos', 'items']`, `['inventory']`, `['inventory-items']` |
| Void | `['pos', 'items']`, `['pos', 'history']`, `['inventory']`, `['inventory-items']` |

## 6. Route

```typescript
{
  path: 'pos',
  element: <POSPage />,           // All authenticated roles (via ProtectedRoute)
}
```

POS berada di luar `RoleGuard` Owner/Admin sehingga Cashier dapat mengakses.

## 7. Service Layer

```typescript
const posService = {
  getAvailableItems: async (search?: string): Promise<POSAvailableItem[]>
  getCustomers: async (search?: string): Promise<Customer[]>
  checkout: async (input: POSCheckoutInput): Promise<POSCheckoutResult>
  getHistory: async (): Promise<POSHistoryItem[]>
  getDetail: async (saleId: string): Promise<POSDetail>
  voidSale: async (saleId: string, reason: string): Promise<void>
}
```

## 8. Permission Matrix

| Permission | Owner | Admin | Cashier |
|------------|-------|-------|---------|
| `POS.view` | ✅ | ✅ | ✅ |
| `POS.create` | ✅ | ✅ | ✅ |
| `POS.edit` (discount) | ✅ | ✅ | ❌ |
| `POS.delete` (void) | ✅ | ✅ | ❌ |

```typescript
// src/config/permissions.ts — tambahkan:
Owner: { POS: ['view', 'create', 'edit', 'delete'] }
Admin: { POS: ['view', 'create', 'edit'] }
Cashier: { POS: ['view', 'create'] }
```

## 9. Printing Architecture

```typescript
// Browser printing via jsPDF (Sprint 6)
async function printReceipt(sale: POSDetail): Promise<void> {
  const pdf = new jsPDF({ unit: 'mm', format: [58, calculateHeight(sale)] })
  // render receipt content
  pdf.autoPrint()
  pdf.output('dataurlnewwindow')  // Opens print dialog
}

// Silent printing via ESC/POS → backlog Sprint 7+
```

## 10. Security

| Aspect | Implementation |
|--------|---------------|
| Authentication | `ProtectedRoute` wrapper |
| Discount guard | `usePermission().can('POS', 'edit')` + RPC check |
| Void guard | `usePermission().can('POS', 'delete')` + RPC check |
| Item validation | Server validates AVAILABLE status in `checkout_pos` |
| RLS | Cashier sees own transactions only |
| SQL Injection | All queries via parameterized RPC |
| Void validation | `void_sale` checks not already voided |
