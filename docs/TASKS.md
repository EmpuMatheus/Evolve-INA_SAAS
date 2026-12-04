# TASKS.md

# Evolve.ina POS & Inventory

Version : 1.0

Status: Active Development

---

# Development Workflow

Setiap task harus mengikuti urutan berikut:

```
Todo
    ↓
In Progress
    ↓
Code Review
    ↓
Testing
    ↓
Done
```

Task tidak boleh dikerjakan jika dependency belum selesai.

---

# Sprint 1 — Foundation

Status: ✅ Completed

QA: ✅ Passed

Notes: Foundation project selesai. Aplikasi dapat login dan menampilkan dashboard dasar.

---

## Project Setup

- [x] Create React + Vite Project
- [x] Configure TypeScript
- [x] Install Tailwind CSS
- [x] Install Shadcn/UI
- [x] Configure ESLint
- [x] Configure Prettier
- [x] Configure Import Alias
- [x] Configure Environment Variables
- [x] Setup React Router
- [x] Setup TanStack Query
- [x] Setup React Hook Form
- [x] Setup Sonner
- [x] Setup Theme Provider
- [x] Setup Supabase Client

---

## Application Layout

- [x] Sidebar
- [x] Navbar
- [x] Theme Toggle
- [x] User Profile Menu
- [x] Responsive Layout

---

## Database Schema

- [x] Roles Table
- [x] Users Table (profile linked to Supabase Auth)
- [x] Categories Table
- [x] Vendors Table
- [x] Customers Table
- [x] Products Table
- [x] Product Variants Table
- [x] Inventory Table
- [x] Inventory Transactions Table
- [x] Purchases Table
- [x] Purchase Items Table
- [x] Sales Table
- [x] Sale Items Table
- [x] Payments Table
- [x] Stock Opname Table
- [x] Stock Opname Items Table
- [x] Activity Logs Table
- [x] Row Level Security Policies
- [x] Trigger: handle_new_user()
- [x] Trigger: update_updated_at()

---

## UI Components

- [x] Button
- [x] Input
- [x] Select
- [x] Dropdown Menu
- [x] Sheet (Drawer)

---

# Sprint 2 — Authentication & User Management

Status: ✅ Completed

QA: ✅ Passed

QA Score: 97/100

Notes: Autentikasi dan manajemen pengguna telah selesai. Termasuk integrasi Supabase Auth, Edge Function create-user, dan RLS policies. Terdapat minor issues yang telah dicatat.

Known Minor Issues:
- Cleanup dead code (admin_invite_user function) — ✅ resolved
- Deployment documentation — ✅ resolved
- Optional optimization fetchProfile double call saat mount (tidak memengaruhi fungsionalitas)

---

## Authentication

- [x] Login Page
- [x] Login Form with Validation
- [x] Supabase Auth Integration
- [x] AuthContext Provider
- [x] useAuth Hook
- [x] Auth Service
- [x] Session Management
- [x] Auto Restore Session
- [x] Protected Route
- [x] Auto Redirect (login → dashboard)
- [x] Redirect if Already Logged In
- [x] Logout
- [x] Loading State
- [x] Error Handling
- [x] Toast Notifications

---

## User Management

- [x] User List Page
- [x] DataTable (Desktop)
- [x] Card List (Mobile)
- [x] Search by Name / Email
- [x] Filter by Role (Select)
- [x] Filter by Status (Select)
- [x] Pagination (10 per page)
- [x] Loading Skeleton
- [x] Empty State
- [x] Error State

---

## Add User

- [x] Modal Form
- [x] Full Name Field
- [x] Email Field
- [x] Role Select (Admin / Cashier)
- [x] Zod Validation
- [x] Supabase Edge Function: create-user
- [x] JWT Verification
- [x] Role Authorization
- [x] Default Password: Evolve@2026
- [x] Trigger handle_new_user()
- [x] Success Dialog with Credentials
- [x] Copy Credentials to Clipboard
- [x] Duplicate Email Detection
- [x] Error Handling
- [x] Toast Notifications

---

## Edit User

- [x] Modal Form
- [x] Full Name Field
- [x] Phone Field
- [x] Role Select (Owner / Admin / Cashier)
- [x] Active / Inactive Toggle
- [x] Email Display (read-only)
- [x] Zod Validation
- [x] Direct Database Update via RLS
- [x] Refresh after Update
- [x] Error Handling
- [x] Toast Notifications

---

## Supabase Integration

- [x] Public.users as Profile Table
- [x] Users.id References auth.users(id) ON DELETE CASCADE
- [x] Trigger: on_auth_user_created → handle_new_user()
- [x] RLS: users_select_own
- [x] RLS: users_select_admin_or_owner
- [x] RLS: users_modify_owner
- [x] RLS: users_update_admin_cashier
- [x] Edge Function: create-user
- [x] CORS Support
- [x] Error Handling

---

## Sidebar Navigation

- [x] Settings Collapsible
- [x] Users Submenu
- [x] Chevron Rotate Animation
- [x] Auto-expand on Active Page
- [x] Active Indicator

---

## User Menu (Navbar)

- [x] Dropdown Menu
- [x] User Name Display
- [x] Role Display
- [x] My Profile Link
- [x] Logout Button
- [x] Responsive (mobile name hidden)

---

## Responsive

- [x] Desktop (1024px+)
- [x] Tablet (768px+)
- [x] Mobile (320px+)
- [x] Desktop: Sidebar visible
- [x] Mobile: Sheet drawer
- [x] Desktop: DataTable
- [x] Mobile: Card List

---

## Deployment Documentation

- [x] DEPLOYMENT.md Created
- [x] CLI Login Instructions
- [x] Link Project
- [x] Set Secrets
- [x] Deploy Edge Function
- [x] Deploy Frontend to Vercel
- [x] Rollback Guide
- [x] Troubleshooting

---

# Sprint 3 — Role Based Access Control (RBAC)

Status: ✅ Completed

QA: ✅ Passed

QA Score: 90/100

Notes: RBAC telah diterapkan pada seluruh modul. RoleGuard, PermissionGuard, sidebar dinamis, dan permission mapping telah berjalan. Tidak ada critical issue.

---

## Authentication

- [x] Route Guard by Role
- [x] Permission Guard
- [x] Unauthorized Page

## Roles

- [x] Owner Permissions
- [x] Admin Permissions
- [x] Cashier Permissions

## Sidebar

- [x] Dynamic Menu by Role
- [x] Hide Unauthorized Menu Items
- [x] Menu Permission Mapping

## Permissions

- [x] View Permission
- [x] Create Permission
- [x] Edit Permission
- [x] Delete Permission
- [x] Export Permission

## Backend

- [x] API Permission Middleware
- [x] Edge Function Permission Check
- [x] RLS Policy Review

## Frontend

- [x] usePermission() Hook
- [x] RoleGuard Component
- [x] PermissionGuard Component
- [x] Permission List Constants
- [x] Role–Permission Mapping

## Testing

- [x] QA Sprint 3

---

# Sprint 4 — Master Data

Status: ✅ Completed

QA: ✅ Passed

QA Score: 96/100

Notes: Seluruh modul Master Data (Categories, Vendors, Customers, Products, Product Variants) telah selesai. Termasuk SKU auto-generation, vendor/category relation, RBAC, React Query, dan Zod validation.

---

## Categories

- [x] CRUD Categories
- [x] Category Code (2 huruf, uppercase, unique)
- [x] Category Name (max 100 karakter)
- [x] Search by Code / Name
- [x] Pagination (10 per page)
- [x] Loading / Error / Empty State
- [x] Desktop Table + Mobile Cards
- [x] Delete Confirmation

## Vendors

- [x] CRUD Vendors
- [x] Vendor Code (3 huruf, uppercase, unique)
- [x] Vendor Name (max 100 karakter)
- [x] Email Validation
- [x] Phone Validation (numeric, min 8 digit)
- [x] Search by Code / Name / Contact Person
- [x] Pagination (10 per page)
- [x] Loading / Error / Empty State
- [x] Desktop Table + Mobile Cards
- [x] Delete Confirmation

## Customers

- [x] CRUD Customers
- [x] Member Code (unique validation)
- [x] Search by Name / Member Code / Phone / Email
- [x] Pagination (10 per page)
- [x] Loading / Error / Empty State
- [x] Desktop Table + Mobile Cards
- [x] Delete Confirmation

## Products

- [x] CRUD Products
- [x] Category Relation (dropdown with CODE - Name)
- [x] Vendor Relation (dropdown)
- [x] Product Status (Active / Inactive)
- [x] Search by Name / Vendor / Category / Description
- [x] Pagination (10 per page)
- [x] Loading / Error / Empty State
- [x] Desktop Table + Mobile Cards
- [x] Delete Confirmation (cascade variants)

## Product Variants

- [x] CRUD Variants (inline within product form)
- [x] SKU Auto Generation (<CatCode>-<VenCode>-<RunningNumber>)
- [x] SKU Readonly (tidak bisa diubah)
- [x] Color / Cost Price / Selling Price / Image
- [x] Min 1 variant required
- [x] Search by SKU / Product Name / Color
- [x] Pagination (10 per page)
- [x] Loading / Error / Empty State
- [x] Desktop Table + Mobile Cards
- [x] Delete Confirmation

## QA Sprint 4 Findings

High (Fixed):
- Customer member_code uniqueness validation
- products.vendor_id database index

Medium (Fixed):
- Vendor name max length validation
- Vendor email format validation
- Variant modal overflow on small screens
- Edit variant product_id readonly
- React Query cache invalidation on product delete
- Duplicate SKU logic → shared utility

Low (Fixed):
- Phone numeric validation
- Native confirm() → custom ConfirmDialog
- Inline validation (form data preserved on error)
- Customer search by phone and email
- Product search by category and description
- SKU concurrency comment
- Partial deleted_at indexes

---

## Technical Debt

- SKU generation uses "query max → increment" without DB-level lock. Safe for single-user. For multi-user production, implement PostgreSQL sequence or advisory lock.
- getProductsForSelect called directly via useQuery in modals instead of dedicated hook (inconsequential).
- No getById service function for any module (edit works via full list object).

---

## Sprint 5 — Inventory

Priority: High

- [ ] Inventory Dashboard
- [ ] Current Stock View
- [ ] Stock Transaction History
- [ ] Stock Adjustment
- [ ] Stock Opname
- [ ] Stock History
- [ ] Inventory Export Excel

---

## Sprint 6 — Purchase

Priority: High

- [ ] Purchase List
- [ ] Create Purchase Order
- [ ] Purchase Detail
- [ ] Receive Purchase
- [ ] Cancel Purchase
- [ ] Purchase History

---

## Sprint 7 — POS

Priority: Critical

- [ ] POS Screen Layout
- [ ] Product Search
- [ ] Barcode Scanner
- [ ] Shopping Cart
- [ ] Quantity Update
- [ ] Discount
- [ ] Checkout
- [ ] Payment
- [ ] Receipt Printing
- [ ] Transaction History

---

## Sprint 8 — Sales

Priority: High

- [ ] Sales List
- [ ] Sales Detail
- [ ] Invoice View
- [ ] Payment Status Tracking

---

## Sprint 9 — Dashboard & Reports

Priority: High

### Dashboard

- [ ] Dashboard Cards
- [ ] Sales Chart
- [ ] Inventory Chart
- [ ] Low Stock Widget
- [ ] Recent Transactions

### Reports

- [ ] Daily Sales Report
- [ ] Monthly Sales Report
- [ ] Yearly Sales Report
- [ ] Inventory Report (Current Stock)
- [ ] Stock Movement Report
- [ ] Purchase Report
- [ ] Gross Profit Report
- [ ] Export Excel
- [ ] Export PDF

---

## Sprint 10 — Stock Opname

Priority: Medium

- [ ] Stock Opname Session
- [ ] Create Opname
- [ ] Count Items
- [ ] Verify Difference
- [ ] Approve Adjustment
- [ ] History

---

## Sprint 11 — Settings

Priority: Medium

- [ ] Store Information
- [ ] Tax Configuration
- [ ] Receipt Template
- [ ] User Preferences

---

## Sprint 12 — Optimization

Priority: Medium

- [ ] Code Splitting
- [ ] Lazy Loading
- [ ] Image Optimization
- [ ] Caching Strategy
- [ ] Performance Audit
- [ ] Accessibility Audit
- [ ] SEO Audit

---

## Sprint 13 — Production Release

Priority: High

- [ ] Production Build
- [ ] Environment Configuration
- [ ] Supabase Production Setup
- [ ] Vercel Deployment
- [ ] Smoke Testing
- [ ] Production Release

---

# Definition of Done

Sebuah task dianggap selesai apabila:

- Requirement sesuai PRD
- Mengikuti DATABASE.md
- Mengikuti UI_UX.md
- Mengikuti ARCHITECTURE.md
- Mengikuti CODING_STANDARDS.md
- Build berhasil tanpa error
- TypeScript tanpa error
- ESLint tanpa warning
- Responsive pada Desktop, Tablet, dan Mobile
- Mendukung Light, Dark, dan System Theme
- Telah diuji secara fungsional
- Siap di-deploy ke Vercel

---

# Project Milestone

## Milestone 1

Foundation

- Setup Project
- Authentication
- Layout
- Dashboard

Target: Aplikasi dapat login dan menampilkan dashboard dasar.

Status: ✅ Completed

---

## Milestone 2

User Management

- Authentication
- User Management
- Role Management
- Supabase Integration
- Responsive UI

Target: Owner dan Admin dapat mengelola pengguna sistem.

Status: ✅ Completed

---

## Milestone 3

Master Data

- Product
- Variant
- Category
- Vendor
- Customer
- RBAC

Target: Seluruh data master dapat dikelola dengan kontrol akses berbasis peran.

Status: ✅ Completed

---

## Milestone 4

Inventory

- Stock
- Adjustment
- Stock Opname

Target: Pergerakan stok tercatat dengan benar.

Status: 📋 Backlog

---

## Milestone 5

Purchase

Target: Barang masuk dapat dikelola dan memperbarui stok.

Status: 📋 Backlog

---

## Milestone 6

POS

Target: Kasir dapat melakukan transaksi end-to-end.

Status: 📋 Backlog

---

## Milestone 7

Reporting

Target: Owner dapat melihat laporan bisnis.

Status: 📋 Backlog

---

## Milestone 8

Production

Target: Sistem stabil, terdokumentasi, dan siap digunakan di lingkungan produksi.

Status: 📋 Backlog
