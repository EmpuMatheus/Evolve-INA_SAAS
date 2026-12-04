# Architecture — Master Data

## Data Flow

```
Category
   │
   ▼
Vendor ───► Product ──► ProductVariant ──► Inventory
                │                              │
                ▼                              ▼
           Purchase                         POS
```

## Master Data Single Source of Truth

Master Data merupakan **single source of truth** untuk seluruh modul:

| Master Data | Used By |
|-------------|---------|
| Categories | Products, Reports |
| Vendors | Products, Purchases, Reports |
| Customers | Sales, POS, Reports |
| Products | Variants, Inventory, Purchases, POS |
| Product Variants | Inventory, Purchases, POS, Reports |

## Module Architecture

### Folder Structure

```
src/features/<module>/
├── types/          TypeScript interfaces
├── services/       Supabase data access layer
├── hooks/          React Query hooks (useQuery / useMutation)
├── components/     Modal forms, dialogs
├── pages/          Page components
```

### Data Layer

```
Page
  │  useQuery / useMutation
  ▼
Hook
  │  calls service function
  ▼
Service
  │  supabase.from('table').select/insert/update/delete
  ▼
Supabase
  │  RLS policies
  ▼
PostgreSQL
```

### Key Design Decisions

1. **Soft Delete** — All tables use `deleted_at` instead of physical deletion
2. **SKU Auto Generation** — `<CategoryCode>-<VendorCode>-<RunningNumber>` (global running number)
3. **Unique Validation** — Codes validated at service layer before database UNIQUE constraint
4. **React Query Cache** — Mutations invalidate related query keys for cache consistency
5. **Inline Variant Management** — Product variants managed within product form, not separate page
6. **useFieldArray** — React Hook Form's useFieldArray manages variant rows

## RBAC Integration

| Role | Master Data Access |
|------|--------------------|
| Owner | Full CRUD (view, create, edit, delete, export) |
| Admin | Full CRUD (view, create, edit, delete, export) |
| Cashier | No access |

Permission enforcement:
- **Route level:** `RoleGuard roles={['Owner', 'Admin']}`
- **Component level:** `PermissionGuard module="MasterData"`
- **Sidebar:** Dynamic visibility based on role
