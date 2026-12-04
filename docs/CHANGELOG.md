# Changelog

## v0.6.0 (Sprint 6) — 2026-07-23

### Added
- POS Module — full Point of Sale system (QR-Based Individual Item flow)
- Integration with Inventory (AVAILABLE items → SOLD)
- QR code scanner for item selection (webcam)
- Manual item search by SKU/name/vendor
- Shopping cart with individual inventory_items
- Multi-payment method (Cash, QRIS, Transfer, Debit, Credit)
- Split payment support
- Discount nominal (Owner/Admin only)
- Invoice generation with atomic sequence (`INV-YYYYMMDD-NNNNNN`)
- Receipt printing via browser (58mm jsPDF)
- Transaction history with date filter
- Void transaction (Owner/Admin only) with item restoration
- Item-level audit trail via existing `item_history` trigger
- RLS: Cashier sees own transactions only
- Keyboard shortcuts: F2 (checkout), F3 (search), ESC (close), ENTER (confirm)
- Permission actions: POS.view, POS.create, POS.edit, POS.delete

### Changed
- `sales` table: added `voided_at`, `voided_by`, `void_reason`; removed `tax`
- `sale_items` table: added `inventory_item_id` FK (NOT NULL, per-item tracking)
- Route `/pos` now points to POSPage (replaces placeholder)
- Sidebar POS menu item: visible to all roles
- Permissions: Owner/Admin get POS.edit, Owner/Admin get POS.delete

### Backlog (pindah ke Sprint berikutnya)
- Tax Module → Sprint Finance
- PWA / Offline → Sprint 7+
- Silent Printing (ESC/POS) → Sprint 7+

## v0.5.0 (Sprint 5) — 2026-07-22

### Added
- Inventory Management module
- Stock In with QR code generation (atomic per-SKU sequence)
- Inventory Items tracking with AVAILABLE/DAMAGED/LOST status
- QR label printing 54x42mm landscape (single/batch/all)
- Item-based Stock Out with checklist
- Stock Adjustment (qty-based for corrections)
- Item History (trigger-based audit trail on status change)
- Printed count tracking (`printed_count`, `printed_at`)
- QR Detail Modal with full item metadata and history
- Status summary cards (Available, Damaged, Lost, Sold, Returned)
- Search by QR/SKU/Name/Supplier
- Bulk actions (Print Selected, Mark Damaged, Mark Lost)
- Export inventory items to CSV
- Auto-sync inventory qty from COUNT(AVAILABLE items)

### Security
- SECURITY DEFINER RPC validation (`is_admin_or_owner()`)
- RLS: Admin cannot upgrade Cashier to Owner
- RLS: Sales INSERT enforces `auth.uid() = cashier_id`
- RLS: Activity logs restricted to Admin/Owner
- RLS: Inventory INSERT/DELETE policies added
- Auth check on updateBarcode and updateMinimumStock

### Fixed
- QR code duplicate bug (qr_sequences sync migration)
- Stock Out transaction type (was hardcoded ADJUSTMENT)
- Inventory not created on variant creation (auto-create)
- Inventory orphaned on variant soft-delete
- Global SKU sequence → per category-vendor sequence
- SKU race condition (atomic counter via sku_sequences)
- Cache invalidation gaps across all inventory mutations
- Print error handling (try/catch + toast)
- Print loading states (disable buttons while printing)
- TypeScript types synchronized with schema.sql
- Phantom `password_hash` and `brand` fields removed from types
- Missing `deleted_at`/`updated_at` on inventory_items
- Partial `deleted_at` indexes synced to schema.sql
- Stock In form simplified (Reference field removed)

## v0.4.0 (Sprint 4) — 2026-07-19

### Added
- Categories CRUD with Category Code (2 chars, uppercase, unique)
- Vendors CRUD with Vendor Code (3 chars, uppercase, unique)
- Customers CRUD with Member Code validation
- Products CRUD with Category and Vendor relations
- Product Variants CRUD (inline within product form)
- SKU Auto Generation (`<CatCode>-<VenCode>-<RunningNumber>`)
- Shared SKU generation utility (`src/lib/generateSku.ts`)
- Custom ConfirmDialog component (replaces native `confirm()`)
- Phone validation (numeric only, min 8 digits)
- Email validation on vendor form
- Enhanced search (customer: phone/email, product: category/description)
- Partial `deleted_at` indexes for query performance
- `products.vendor_id` database index
- Error logging on all service getList functions

### Changed
- Brand field replaced with Vendor relation on products
- Barcode removed from Master Data UI (moved to Inventory)
- Size removed from Variant UI (column kept in DB for now)
- Variant modals: added overflow-y-auto for small screens
- Edit Variant: product field is now readonly
- React Query: product delete now invalidates variant cache
- All delete actions use custom ConfirmDialog instead of native confirm()

### Security
- RBAC enforced on all Master Data routes (RoleGuard for Owner/Admin)
- PermissionGuard on all CRUD buttons (view/create/edit/delete)
- Cashier has no Master Data access

### Fixed
- Customer `member_code` uniqueness validation (was relying on DB constraint)
- Vendor name missing max length (added max 100)
- Vendor email missing format validation (added .email())
- Duplicate SKU generation logic (extracted to shared utility)
- Variant modal overflow on small viewports
- Edit variant product_id changes silently ignored (now readonly)

## v0.3.0 (Sprint 3) — 2026-07-18

### Added
- Role-based access control (RBAC)
- RoleGuard component for route protection
- PermissionGuard component for UI element protection
- usePermission() hook
- Role-permission mapping configuration
- Dynamic sidebar menu by role
- 403 Forbidden page
- Backend permission check in Edge Functions
- RLS policy review and updates

### Security
- Owner: full access to all modules
- Admin: full access except Settings/Users
- Cashier: Dashboard and POS only

## v0.2.0 (Sprint 2) — 2026-07-17

### Added
- Authentication system (Supabase Auth)
- Login page with form validation
- AuthContext and useAuth hook
- Session management with auto-restore
- Protected route wrapper
- User management CRUD
- Add User modal with Edge Function integration
- Edit User modal with role/status management
- User list with search, filter, pagination
- Desktop table and mobile card views
- Settings page with Users submenu
- User menu in navbar with role display
- Supabase Edge Function: create-user
- JWT verification in Edge Functions
- Default password: Evolve@2026

### Changed
- Auto-create user profile on signup (trigger)

## v0.1.0 (Sprint 1) — 2026-07-16

### Added
- React + Vite + TypeScript project setup
- Tailwind CSS v4 configuration
- Shadcn/UI components (Button, Input, Select, DropdownMenu, Sheet)
- React Router setup with layout
- TanStack Query setup
- React Hook Form + Zod setup
- Sonner toast notifications
- Theme provider (Light/Dark/System)
- Supabase client setup
- Complete database schema (16 tables, enums, RLS, triggers)
- Dashboard layout (Sidebar, Navbar)
- Sidebar navigation with collapsible sections
- Responsive design (Desktop, Tablet, Mobile)
- Mobile sidebar as Sheet drawer
- Theme toggle
- User profile menu
- Dashboard page (static)
