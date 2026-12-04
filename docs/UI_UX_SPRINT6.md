# Sprint 6 — POS UI/UX Design (Revised)

## 1. Layout

### 1.1 Main POS Screen

```
┌───────────────────────────────────────────────────────────────┐
│  TOKO NAME                          Kasir: Admin     [Logout] │
├───────────────────────┬───────────────────────────────────────┤
│                       │                                       │
│   ┌───────────────┐   │          KERANJANG BELANJA            │
│   │ [SCAN QR]     │   │                                       │
│   │ [CARI BARANG] │   │  ┌───────────────────────────────┐    │
│   │ [...........] │   │  │ TS-EVO-00002-1         Rp50K  │    │
│   └───────────────┘   │  │ TS-EVO-00002-2         Rp50K  │    │
│                       │  │ JC-EVO-00001-1       Rp100K   │    │
│   (Hasil scan/search  │  │                           [Hapus] │
│    langsung masuk     │  │                               │    │
│    ke cart. Tidak ada │  ├───────────────────────────────┤    │
│    daftar item tetap) │  │ Subtotal:              Rp200K │    │
│                       │  │ Diskon:        [input][Terap] │    │
│                       │  ├───────────────────────────────┤    │
│                       │  │ TOTAL:              Rp200K    │    │
│                       │  │                               │    │
│                       │  │ [Metode Pembayaran]           │    │
│                       │  │ ○ Cash  ○ QRIS  ○ Transfer   │    │
│                       │  │ ○ Debit  ○ Credit            │    │
│                       │  │                               │    │
│                       │  │ Bayar:           [.........]  │    │
│                       │  │ Kembali:              Rp0     │    │
│                       │  │                               │    │
│                       │  │ [BATAL]          [BAYAR F2]   │    │
│                       │  │                               │    │
├───────────────────────┴───────────────────────────────────────┤
│  [History F6] [Laporan]                                       │
└───────────────────────────────────────────────────────────────┘
```

### 1.2 Receipt Layout (58mm via browser print)

```
╔══════════════════════╗
║     TOKO NAME        ║
║   Jl. Contoh No.123  ║
║   Telp: 0812-xxxx    ║
╠══════════════════════╣
║ INV-20260722-000001
║ 22 Jul 2026 14:30
║ Kasir: Admin
╠══════════════════════╣
║ Item                     ║
║──────────────────────────║
║ TS-EVO-00002-1           ║
║ T-Shirt Basic        50K ║
║                          ║
║ TS-EVO-00002-2           ║
║ T-Shirt Basic        50K ║
║                          ║
║ JC-EVO-00001-1           ║
║ Jacket Casual      100K  ║
╠══════════════════════╣
║ Subtotal         Rp200K ║
║ Diskon            Rp0   ║
║──────────────────────────║
║ TOTAL            Rp200K ║
║ Bayar            Rp200K ║
║ Kembali            Rp0  ║
╠══════════════════════╣
║ Cash                    ║
║──────────────────────────║
║ Terima kasih!           ║
╚══════════════════════╝
```

## 2. Components

### 2.1 New Components

| Component | Path | Description |
|-----------|------|-------------|
| `POSPage` | `pages/POSPage.tsx` | Main POS screen |
| `POSCart` | `components/POSCart.tsx` | Shopping cart (individual items) |
| `POSCartItem` | `components/POSCartItem.tsx` | Single cart item with remove |
| `POSScanner` | `components/POSScanner.tsx` | QR scanner (webcam) |
| `POSSearch` | `components/POSSearch.tsx` | Manual item search |
| `POSPayment` | `components/POSPayment.tsx` | Payment method + amount |
| `POSReceipt` | `components/POSReceipt.tsx` | Receipt print via jsPDF |
| `POSHistory` | `components/POSHistory.tsx` | Transaction history list |
| `POSHistoryDetail` | `components/POSHistoryDetail.tsx` | Single transaction detail |
| `POSVoidModal` | `components/POSVoidModal.tsx` | Void confirmation |
| `POSDiscount` | `components/POSDiscount.tsx` | Discount input (Admin/Owner) |

### 2.2 Component States

Every component must handle:

| State | Behavior |
|-------|----------|
| **Loading** | Skeleton placeholder |
| **Empty** | Ilustrasi + pesan |
| **Error** | Toast + retry |
| **Success** | Toast + transisi |
| **Disabled** | Button/input disabled saat processing |

### 2.3 Keyboard Shortcuts

| Key | Action | Component |
|-----|--------|-----------|
| **F2** | Checkout / Bayar | POSPage |
| **F3** | Cari Barang (focus search) | POSSearch |
| **ESC** | Tutup modal / batal | Global |
| **ENTER** | Konfirmasi / scan submit | POSScanner, POSPayment |

### 2.4 Responsive Breakpoints

| Breakpoint | Layout |
|------------|--------|
| < 768px | Full screen cart, search di atas |
| >= 768px | Side-by-side: search (30%) + cart (70%) |

### 2.5 Printing

- Menggunakan **jsPDF** + `pdf.output('dataurlnewwindow')` + `pdf.autoPrint()`
- Browser akan membuka print dialog secara otomatis
- User cukup pilih printer thermal 58mm dan print
- Silent printing / ESC/POS masuk backlog Sprint 7+

## 3. Color Coding

| Element | Color |
|---------|-------|
| Subtotal | Text default |
| Diskon | Text danger (red) |
| Grand Total | Text foreground, bold, larger |
| Bayar / Kembalian | Text success (green) |
| Void indicator | Text danger with badge |
| SOLD status | Muted gray |
| AVAILABLE status | Success green |

## 4. User Flow

```
Start
  │
  ▼
F3: Search / QR Scan
  │
  ▼
Item (inventory_item individual) masuk ke cart
  │
  ▼
[optional] Hapus item dari cart
  │
  ▼
[optional, Admin/Owner only] Input diskon nominal
  │
  ▼
Pilih metode pembayaran
  │
  ▼
Input jumlah bayar
  │
  ▼
F2: Checkout
  │
  ├── Success → Receipt print (browser dialog) → Clear cart
  │
  └── Error → Toast error → Cart tetap
```

## 5. Error Handling

| Scenario | UX |
|----------|-----|
| Scanner tidak aktif | Toast + fallback ke manual search |
| Item tidak ditemukan | Toast "QR tidak dikenal" |
| Item sudah SOLD | Toast "Barang sudah terjual" |
| Item DAMAGED/LOST | Toast "Barang tidak tersedia" |
| Checkout gagal (network) | Toast + cart tetap |
| Void transaksi | Modal konfirmasi |
| Double submit | Button disabled + spinner |
| Cart kosong checkout | Button disabled |
