-- Add vendor_id to products table
ALTER TABLE products ADD COLUMN IF NOT EXISTS vendor_id UUID REFERENCES vendors(id) ON DELETE RESTRICT;

COMMENT ON COLUMN products.vendor_id IS 'Foreign key to vendors table - the product supplier';
