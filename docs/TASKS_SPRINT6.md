# Sprint 6 — POS Module Task Breakdown (Revised)

## Phase Overview

| Phase | Name | Tasks | Est. | Dependencies |
|-------|------|-------|------|-------------|
| **6.1** | Database & Sales Model | 5 tasks | 2 days | Sprint 5 complete |
| **6.2** | POS UI | 4 tasks | 2 days | 6.1 |
| **6.3** | QR Scanner & Cart | 3 tasks | 2 days | 6.2 |
| **6.4** | Checkout & Payment | 4 tasks | 2 days | 6.3 |
| **6.5** | Receipt & Sales History | 3 tasks | 2 days | 6.4 |
| **6.6** | Regression QA | 5 tasks | 2 days | 6.1-6.5 |
| **Total** | **6 phases** | **24 tasks** | **12 days** | |

---

## Phase 6.1 — Database & Sales Model (2 days)

### Task 6.1.1 — Permission Config Update

**Files:**
- `src/config/permissions.ts`

**Changes:**
```typescript
Owner: { POS: ['view', 'create', 'edit', 'delete'] }
Admin: { POS: ['view', 'create', 'edit'] }
Cashier: { POS: ['view', 'create'] }
```

**Acceptance:**
- [ ] Owner can view, create, edit (discount), delete (void)
- [ ] Admin can view, create, edit
- [ ] Cashier can view, create only

### Task 6.1.2 — Add Columns to sales & sale_items

**Files:**
- `schema.sql`
- `src/types/supabase.ts`

**Changes:**
- `sales`: ADD `voided_at`, `voided_by`, `void_reason`
- `sales`: DROP `tax` (pindah ke Sprint Finance)
- `sale_items`: ADD `inventory_item_id UUID NOT NULL`

**Acceptance:**
- [ ] Columns exist in schema.sql
- [ ] TypeScript types updated
- [ ] `sale_items.inventory_item_id` is NOT NULL

### Task 6.1.3 — Create invoice_sequences & next_invoice_number()

**Files:**
- `schema.sql`
- `src/types/supabase.ts`

**Acceptance:**
- [ ] Table `invoice_sequences` created
- [ ] `next_invoice_number()` returns `INV-20260722-000001`
- [ ] Atomic increment per day prefix

### Task 6.1.4 — Create checkout_pos RPC

**Files:**
- `schema.sql`

**Design:**
- Input: `p_cashier_id`, `p_customer_id?`, `p_item_ids UUID[]`, `p_discount`, `p_payments JSONB`
- Validasi semua item AVAILABLE
- Hitung `v_payment_total` SEBELUM INSERT sale (fix CR-1)
- INSERT sale dengan `payment_status = Paid | Partial`
- INSERT sale_items (1 row per inventory_item)
- UPDATE inventory_items status → SOLD
- INSERT payments
- INSERT inventory_transactions dengan `qty_before` dari actual stock (fix CR-2)
- PERFORM sync_inventory_qty per variant
- Cashier cannot apply discount

**Acceptance:**
- [ ] Payment status correct (Paid if payment >= total, Partial otherwise)
- [ ] Inventory transaction records actual stock before/after
- [ ] All items validated AVAILABLE
- [ ] Atomic transaction

### Task 6.1.5 — Create void_sale RPC + trigger

**Files:**
- `schema.sql`

**Design:**
- Validasi: hanya Owner/Admin, sale exists, belum di-void
- UPDATE inventory_items status → AVAILABLE
- UPDATE sales voided_at
- PERFORM sync_inventory_qty
- Trigger `trg_sales_void_audit` → INSERT activity_logs

**Acceptance:**
- [ ] Double-void prevented
- [ ] Items restored to AVAILABLE
- [ ] Activity log created

---

## Phase 6.2 — POS UI (2 days)

### Task 6.2.1 — Route & Sidebar

**Files:**
- `src/routes/index.tsx`
- `src/components/layout/Sidebar.tsx`

**Changes:**
- `/pos` route → `<POSPage />` (ganti placeholder)
- Sidebar POS menu: all roles (Owner, Admin, Cashier)

### Task 6.2.2 — POS Types

**Files:**
- `src/features/pos/types/pos.ts`

**Types:**
```typescript
POSCartItem       // { itemId, variantId, sku, productName, sellingPrice }
POSCheckoutInput  // { cashierId, customerId?, itemIds[], discount, payments[] }
POSCheckoutResult // { invoice, subtotal, discount, grandTotal, paymentTotal, change }
POSHistoryItem    // { saleId, invoice, date, cashier, total, status }
POSDetail         // { sale, items[], payments[] }
```

### Task 6.2.3 — POS Service Layer

**Files:**
- `src/features/pos/services/pos.service.ts`

**Methods:**
- `getAvailableItems(search?)` — query inventory_items WHERE status='AVAILABLE'
- `getCustomers(search?)` — query customers
- `checkout(input)` — call `checkout_pos` RPC
- `getHistory()` — query sales
- `getDetail(saleId)` — query sale + sale_items + payments
- `voidSale(saleId, reason)` — call `void_sale` RPC

### Task 6.2.4 — POS Hooks

**Files:**
- `src/features/pos/hooks/usePOS.ts` — cart state (add/remove/clear)
- `src/features/pos/hooks/usePOSCheckout.ts` — mutation
- `src/features/pos/hooks/usePOSItems.ts` — query
- `src/features/pos/hooks/usePOSHistory.ts` — query
- `src/features/pos/hooks/usePOSVoid.ts` — mutation

---

## Phase 6.3 — QR Scanner & Cart (2 days)

### Task 6.3.1 — POS Search Component

**Files:**
- `src/features/pos/components/POSSearch.tsx`

**Features:**
- Debounced input (300ms)
- Search by SKU, product name, vendor
- Dropdown hasil (maks 15 item)
- Keyboard: arrow up/down, ENTER pilih, ESC tutup
- Loading skeleton
- Empty state: "Tidak ditemukan"

### Task 6.3.2 — POS Scanner Component

**Files:**
- `src/features/pos/components/POSScanner.tsx`

**Features:**
- Camera via `navigator.mediaDevices.getUserMedia`
- QR detection via `jsQR` library
- Auto-submit on successful scan
- Fallback text input jika camera blocked
- Camera permission handling
- Error state

### Task 6.3.3 — POS Cart Component

**Files:**
- `src/features/pos/components/POSCart.tsx`
- `src/features/pos/components/POSCartItem.tsx`

**Features:**
- Daftar item individual (1 baris per inventory_item)
- Tampilkan: QR code / SKU, nama produk, harga
- Tombol hapus per item
- Subtotal (SUM harga item)
- Diskon input (Admin/Owner only) — component `POSDiscount`
- Grand total
- Empty state: "Keranjang kosong"
- Sticky bottom bar

---

## Phase 6.4 — Checkout & Payment (2 days)

### Task 6.4.1 — POS Discount Component

**Files:**
- `src/features/pos/components/POSDiscount.tsx`

**Features:**
- Input nominal diskon (Rupiah)
- Hanya visible untuk Owner/Admin (cek permission `POS.edit`)
- Cashier: tidak melihat input sama sekali
- Validasi: diskon <= grand_total

### Task 6.4.2 — POS Payment Component

**Files:**
- `src/features/pos/components/POSPayment.tsx`

**Features:**
- Payment method selector: Cash, QRIS, Transfer, Debit Card, Credit Card
- Cash: input jumlah bayar → auto-hitung kembalian
- QRIS/Transfer/Debit/Credit: reference number opsional
- Validation: total payment >= grand total

### Task 6.4.3 — Checkout Flow Integration

**Files:**
- `src/features/pos/pages/POSPage.tsx`

**Flow:**
1. F2: Validate cart not empty
2. Validate payment >= grand total
3. Call `checkout_pos` RPC
4. On success: show receipt, clear cart
5. On error: toast, keep cart
6. Disable all buttons during processing

### Task 6.4.4 — Keyboard Shortcuts

**Files:**
- `src/features/pos/pages/POSPage.tsx`

**Shortcuts:**
| Key | Action |
|-----|--------|
| F2 | Checkout |
| F3 | Focus search |
| ESC | Close modal / cancel |
| ENTER | Confirm / submit scan |

---

## Phase 6.5 — Receipt & Sales History (2 days)

### Task 6.5.1 — POS Receipt Component

**Files:**
- `src/features/pos/components/POSReceipt.tsx`

**Features:**
- 58mm format via jsPDF
- Store name (dari config / hardcode sementara)
- Invoice, date, cashier
- Item list (individual items)
- Totals: subtotal, discount, grand total
- Payment breakdown, change
- Auto-print setelah checkout
- Reprint dari history

### Task 6.5.2 — POS History Component

**Files:**
- `src/features/pos/components/POSHistory.tsx`

**Features:**
- Table transaksi (invoice, date, cashier, total, status)
- Cashier: lihat transaksi sendiri
- Admin/Owner: lihat semua
- Filter tanggal
- Status indicator: Active / Voided
- Click → detail

### Task 6.5.3 — POS Void Modal

**Files:**
- `src/features/pos/components/POSVoidModal.tsx`
- `src/features/pos/components/POSHistoryDetail.tsx`

**Features:**
- Void button di detail transaksi (Owner/Admin only)
- Reason input (required)
- Konfirmasi modal
- Success → toast + refresh + items restored

---

## Phase 6.6 — Regression QA (2 days)

### Task 6.6.1 — Integration Check

- [ ] POS reads AVAILABLE items from inventory_items
- [ ] Checkout updates status to SOLD
- [ ] Void restores status to AVAILABLE
- [ ] sync_inventory_qty trigger works
- [ ] item_history trigger logs changes

### Task 6.6.2 — Permission Check

- [ ] Cashier: create (own cashier_id)
- [ ] Cashier: cannot discount
- [ ] Cashier: cannot void
- [ ] Admin: can discount
- [ ] Admin: can void
- [ ] Cashier: sees own transactions only
- [ ] Admin/Owner: sees all

### Task 6.6.3 — RLS Verification

- [ ] sales_insert_own: cashier_id constraint works
- [ ] sales_select: own or admin/owner
- [ ] sale_items_select: via sale join
- [ ] Void: admin/owner only, double-void blocked

### Task 6.6.4 — Edge Case Testing

- [ ] Checkout single item
- [ ] Checkout multiple items
- [ ] Checkout with discount (Admin)
- [ ] Split payment (Cash + QRIS)
- [ ] Void → items restored
- [ ] Double void → blocked
- [ ] Empty cart checkout → blocked
- [ ] Insufficient payment → blocked (Partial status)
- [ ] SOLD item scanned → error
- [ ] Camera denied → fallback to text input
- [ ] Double-click submit → blocked

### Task 6.6.5 — Build & CI

- [ ] `npx tsc --noEmit` pass
- [ ] `npx vite build` pass
- [ ] POS page renders without error

---

## Dependency Graph

```
6.1.1 ──┐
6.1.2 ──┤
6.1.3 ──┼──▶ 6.2.1 ──▶ 6.2.2 ──▶ 6.2.3 ──▶ 6.2.4
6.1.4 ──┤                                    │
6.1.5 ──┘                                    │
                                             ▼
                              6.3.1   6.3.2   6.3.3
                                │        │        │
                                ▼        ▼        ▼
                              6.4.1   6.4.2   6.4.3
                                │        │        │
                                └────────┴────────┘
                                         │
                                         ▼
                                  6.4.4 (shortcuts)
                                         │
                                         ▼
                                  6.5.1   6.5.2   6.5.3
                                         │
                                         ▼
                                   6.6.1 - 6.6.5
```

## Backlog (dipindahkan ke Sprint berikutnya)

| Item | Sprint | Notes |
|------|--------|-------|
| Tax Module | Sprint Finance | tax_rate config, perhitungan server-side |
| PWA / Offline | Sprint 7+ | Service worker, IndexedDB |
| Silent Printing (ESC/POS) | Sprint 7+ | WebUSB, printer config |
| Receipt QR Code | Sprint 7+ | QR digital reference |
| Numpad Virtual | Sprint 7+ | Touchscreen POS support |
