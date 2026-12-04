-- Add missing indexes for Sprint 4 QA fixes
CREATE INDEX IF NOT EXISTS idx_products_vendor_id ON products (vendor_id);

-- Partial indexes for soft-delete performance on frequently queried tables
CREATE INDEX IF NOT EXISTS idx_categories_deleted_at ON categories (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vendors_deleted_at ON vendors (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_customers_deleted_at ON customers (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_deleted_at ON products (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_product_variants_deleted_at ON product_variants (deleted_at) WHERE deleted_at IS NULL;
