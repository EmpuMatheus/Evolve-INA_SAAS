# Database Schema — Master Data

## categories

```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_code VARCHAR(2) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

Indexes:
- `idx_categories_name` ON categories (name)
- `idx_categories_deleted_at` ON categories (deleted_at) WHERE deleted_at IS NULL

---

## vendors

```sql
CREATE TABLE vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_code VARCHAR(3) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255),
  phone VARCHAR(50),
  email VARCHAR(255),
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

Indexes:
- `idx_vendors_name` ON vendors (name)
- `idx_vendors_deleted_at` ON vendors (deleted_at) WHERE deleted_at IS NULL

---

## customers

```sql
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  email VARCHAR(255),
  address TEXT,
  member_code VARCHAR(50) UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

Indexes:
- `idx_customers_name` ON customers (name)
- `idx_customers_member_code` ON customers (member_code)
- `idx_customers_deleted_at` ON customers (deleted_at) WHERE deleted_at IS NULL

---

## products

```sql
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  vendor_id UUID REFERENCES vendors(id) ON DELETE RESTRICT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

Indexes:
- `idx_products_category_id` ON products (category_id)
- `idx_products_vendor_id` ON products (vendor_id)
- `idx_products_name` ON products (name)
- `idx_products_status` ON products (status)
- `idx_products_deleted_at` ON products (deleted_at) WHERE deleted_at IS NULL

---

## product_variants

```sql
CREATE TABLE product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  sku VARCHAR(100) NOT NULL UNIQUE,
  barcode VARCHAR(100) UNIQUE,
  color VARCHAR(100),
  cost_price DECIMAL(15,2) NOT NULL CHECK (cost_price >= 0),
  selling_price DECIMAL(15,2) NOT NULL CHECK (selling_price >= 0),
  image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

> **Note:** `barcode` column exists in the database but is **not used** in Master Data UI.
> Barcode will be managed by the **Inventory module** (Sprint 5).

> **Note:** `size` column was removed from the application UI but **not dropped** from the database.
> Migration to drop `size` can be done after confirming no other module depends on it.

Indexes:
- `idx_product_variants_product_id` ON product_variants (product_id)
- `idx_product_variants_color` ON product_variants (color)
- `idx_product_variants_is_active` ON product_variants (is_active)
- `idx_product_variants_deleted_at` ON product_variants (deleted_at) WHERE deleted_at IS NULL

---

## Relationships

```
categories ──< products >── vendors
                    │
                    └── product_variants
```

- `products.category_id` → `categories.id` (ON DELETE RESTRICT)
- `products.vendor_id` → `vendors.id` (ON DELETE RESTRICT)
- `product_variants.product_id` → `products.id` (ON DELETE RESTRICT)

---

## Soft Delete

All master data tables use soft delete via `deleted_at TIMESTAMPTZ`.
Queries filter with `.is('deleted_at', null)` to exclude soft-deleted records.
