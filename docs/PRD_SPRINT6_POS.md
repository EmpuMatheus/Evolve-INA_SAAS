# Sprint 6 — POS Module: Product Requirements Document (Revised)

## 1. Overview

POS (Point of Sale) Module adalah sistem kasir yang terintegrasi penuh dengan Inventory Management (Sprint 5). Setiap transaksi POS mengurangi inventory_items secara real-time dengan mengubah status item dari AVAILABLE menjadi SOLD.

## 2. Business Rules

### 2.1 Item Selection (QR-Based Individual Item)
- **Source of truth**: `inventory_items` — setiap baris adalah SATU item fisik dengan QR code unik.
- Hanya `inventory_items` dengan status **AVAILABLE** yang dapat dijual.
- Item dipilih melalui **QR Code scanner** (webcam/keyboard wedge) atau **pencarian manual**.
- Setiap scan/search menghasilkan **1 inventory_item**.
- Cart berisi daftar **inventory_item individual** — TIDAK ada agregasi per variant.
- Customer bersifat opsional (walk-in customer tanpa input data).
- Item dapat ditambahkan/dihapus dari keranjang selama transaksi belum selesai.

### 2.2 Checkout Flow
- Cart → hitung subtotal (SUM selling_price dari setiap item).
- Diskon dalam bentuk **NOMINAL** (bukan persen), input manual oleh Owner/Admin.
- Tidak ada perhitungan Pajak di Sprint 6 (dipindahkan ke Sprint Finance).
- Ubah status inventory_items dari AVAILABLE → **SOLD**.
- Buat record: `sales`, `sale_items` (1 row per inventory_item), `payments`.
- `item_history` trigger otomatis mencatat perubahan status.
- Cetak struk via **browser printing** (ESC/POS dan silent printing masuk backlog).
- Hanya Owner/Admin yang bisa memberikan diskon.

### 2.3 Void Transaction
- Void transaksi hanya oleh **Owner atau Admin** (bukan Cashier).
- Void mengembalikan status inventory_items dari SOLD → **AVAILABLE**.
- Void dibuat sebagai UPDATE (bukan DELETE) — `voided_at` diisi timestamp.
- Double-void dicegah (validasi di RPC).
- Activity log wajib dibuat saat void.

### 2.4 Payment
- Metode pembayaran: Cash, QRIS, Transfer, Debit Card, Credit Card.
- Support split payment (multi metode dalam satu transaksi).
- Payment status: `Paid` (lunas), `Partial` (kurang bayar — diperbolehkan).
- Cash: hitung kembalian otomatis.

### 2.5 Receipt Printing
- Struk ukuran 58mm thermal via **jsPDF + browser print dialog**.
- Informasi: nama toko, tanggal, kasir, item (SKU, nama, harga), subtotal, diskon, total, pembayaran, kembalian.
- QR Code receipt opsional (masuk backlog).
- Reprint dari halaman History.
- **Silent printing / ESC/POS / WebUSB** masuk backlog Sprint berikutnya.

### 2.6 Discount Rules
| Aspek | Aturan |
|-------|--------|
| Format | Nominal Rupiah (bukan persen) |
| Cashier | Tidak boleh memberikan diskon |
| Admin | Unlimited nominal |
| Owner | Unlimited nominal |
| Policy | Cashier -> diskon disabled. Admin/Owner -> input bebas |

### 2.7 Roles & Permissions

| Feature | Owner | Admin | Cashier |
|---------|-------|-------|---------|
| Create Transaction | ✅ | ✅ | ✅ |
| Apply Discount | ✅ | ✅ | ❌ |
| Select Customer | ✅ | ✅ | ✅ |
| Split Payment | ✅ | ✅ | ✅ |
| Void Transaction | ✅ | ✅ | ❌ |
| View All Transactions | ✅ | ✅ | ❌ (own only) |
| Reprint Receipt | ✅ | ✅ | ❌ |
| View Sales History | ✅ | ✅ | ✅ (own only) |

## 3. User Stories

### US-POS-01 — Scan QR Code
Sebagai Cashier, saya ingin memindai QR Code pada barang menggunakan kamera webcam atau scanner agar item cepat masuk ke keranjang.

**Acceptance Criteria:**
- Kamera mendeteksi QR Code secara real-time
- QR Code tidak dikenal → toast "QR tidak dikenal"
- QR Code item sudah SOLD → toast "Barang sudah terjual"
- QR Code item DAMAGED/LOST → toast "Barang tidak tersedia"
- Setelah scan, item langsung masuk ke cart

### US-POS-02 — Manual Item Search
Sebagai Cashier, saya ingin mencari barang berdasarkan SKU atau nama produk.

**Acceptance Criteria:**
- Search mencakup SKU, nama produk, dan nama vendor
- Hasil search hanya menampilkan item AVAILABLE
- Setiap hasil adalah SATU inventory_item (bukan variant)
- Pilih item dari dropdown → masuk ke cart

### US-POS-03 — Cart Management
Sebagai Cashier, saya ingin melihat dan mengelola keranjang belanja.

**Acceptance Criteria:**
- Tampilkan daftar item di cart (SKU, nama, harga per item)
- Hapus item dari cart
- Tampilkan subtotal (SUM harga item)
- Tampilkan diskon (jika ada, hanya Owner/Admin)
- Tampilkan grand total

### US-POS-04 — Checkout
Sebagai Cashier, saya ingin menyelesaikan transaksi.

**Acceptance Criteria:**
- Pilih metode pembayaran
- Cash: input jumlah bayar → hitung kembalian
- QRIS/Transfer/Debit/Credit: input reference number opsional
- Setelah bayar → struk tercetak via browser print
- Semua item berubah status menjadi SOLD

### US-POS-05 — Void Transaction
Sebagai Admin/Owner, saya ingin membatalkan transaksi.

**Acceptance Criteria:**
- Pilih transaksi dari riwayat
- Klik "Void" dengan konfirmasi
- Hanya Owner/Admin yang bisa void
- Semua item kembali AVAILABLE
- Double-void dicegah

### US-POS-06 — Transaction History
Sebagai user, saya ingin melihat riwayat transaksi.

**Acceptance Criteria:**
- Cashier: melihat transaksi sendiri
- Admin/Owner: melihat semua transaksi
- Filter tanggal
- Detail transaksi (items, payment, cashier)
- Reprint struk
- Void button (Owner/Admin only)

## 4. Non-Functional Requirements

- QR scan response < 500ms
- Checkout process < 2 seconds
- Support concurrent transactions (multi kasir)
- Keyboard shortcuts: F2 (checkout), F3 (search), ESC (tutup modal), ENTER (konfirmasi)

## 5. Backlog (dipindahkan dari Sprint 6)

| Item | Sprint Target | Alasan |
|------|---------------|--------|
| Tax Module | Sprint Finance | Perlu konfigurasi rate, laporan pajak |
| PWA / Offline Mode | Sprint 7+ | Service worker, IndexedDB, sync queue |
| Silent Printing (ESC/POS) | Sprint 7+ | WebUSB, printer config |
| Receipt QR Code | Sprint 7+ | QR digital reference |
| Multi-store / Multi-outlet | TBD | Store config, inventory isolation |

## 6. Integration Points

| Integration | Source | Direction | Description |
|-------------|--------|-----------|-------------|
| Inventory Items | Sprint 5 | Read | Get AVAILABLE items for sale |
| Inventory Items | Sprint 5 | Write | Update status to SOLD on checkout |
| Item History | Sprint 5 | Write | Log each item status change (trigger) |
| Inventory Transaction | Sprint 5 | Write | Record stock movement |
| Inventory Qty | Sprint 5 | Auto | Trigger sync after status change |
| Users / Roles | Sprint 2 | Read | Get cashier identity, check permissions |
| Activity Logs | Sprint 5 | Write | Log void transactions |
| Receipt Printing | Sprint 6 | New | Browser print via jsPDF |
