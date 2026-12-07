-- ============================================
-- Evolve.ina POS & Inventory System
-- Database Schema for PostgreSQL 17 (Supabase)
-- Version: 1.0
-- ============================================

-- ============================================
-- 1. EXTENSIONS
-- ============================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================
-- 2. ENUMS
-- ============================================

CREATE TYPE purchase_status AS ENUM ('Draft', 'Ordered', 'Received', 'Cancelled');

CREATE TYPE inventory_transaction_type AS ENUM (
  'OPENING',
  'STOCK_IN',
  'SALE',
  'STOCK_OUT',
  'ADJUSTMENT',
  'STOCK_OPNAME'
);

CREATE TYPE payment_method AS ENUM (
  'Cash',
  'QRIS',
  'Transfer',
  'Debit Card',
  'Credit Card'
);

CREATE TYPE payment_status AS ENUM ('Unpaid', 'Paid', 'Partial');

-- ============================================
-- 3. BASE FUNCTIONS
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- adjust_inventory: Atomic stock adjustment with row-level locking
CREATE OR REPLACE FUNCTION adjust_inventory(
  p_variant_id UUID,
  p_qty_change INTEGER,
  p_transaction_type inventory_transaction_type,
  p_reference_type VARCHAR(50),
  p_reference_id UUID,
  p_notes TEXT DEFAULT NULL,
  p_created_by UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_qty INTEGER;
  v_new_qty INTEGER;
  v_inventory_id UUID;
BEGIN
  IF NOT is_admin_or_owner() THEN
    RAISE EXCEPTION 'Permission denied';
  END IF;

  SELECT id, quantity INTO v_inventory_id, v_current_qty
  FROM inventory
  WHERE variant_id = p_variant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO inventory (variant_id, quantity)
    VALUES (p_variant_id, 0)
    RETURNING id, quantity INTO v_inventory_id, v_current_qty;
  END IF;

  v_new_qty := v_current_qty + p_qty_change;

  IF v_new_qty < 0 THEN
    RAISE EXCEPTION 'Insufficient stock for variant %: current %, change %',
      p_variant_id, v_current_qty, p_qty_change;
  END IF;

  UPDATE inventory
  SET quantity = v_new_qty
  WHERE id = v_inventory_id;

  INSERT INTO inventory_transactions (
    variant_id, transaction_type, reference_type, reference_id,
    qty_before, qty_change, qty_after, notes, created_by
  ) VALUES (
    p_variant_id, p_transaction_type, p_reference_type, p_reference_id,
    v_current_qty, p_qty_change, v_new_qty, p_notes, p_created_by
  );

  RETURN jsonb_build_object(
    'success', TRUE,
    'qty_before', v_current_qty,
    'qty_change', p_qty_change,
    'qty_after', v_new_qty
  );
END;
$$;

-- ============================================
-- 4. TABLES
-- ============================================

-- roles
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE roles IS 'User roles for role-based access control';
COMMENT ON COLUMN roles.name IS 'Role name: Owner, Admin, Cashier';
COMMENT ON COLUMN roles.description IS 'Optional description of the role';

-- users (profile table linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE users IS 'User profile table linked to Supabase Auth. Created automatically on signup via trigger.';
COMMENT ON COLUMN users.id IS 'Primary key, references auth.users(id). Value comes from Supabase Auth, not generated locally.';
COMMENT ON COLUMN users.role_id IS 'Foreign key to roles table. Default role is Cashier on signup.';
COMMENT ON COLUMN users.full_name IS 'User display name, synced from auth.users metadata on creation';
COMMENT ON COLUMN users.email IS 'Email from Supabase Auth. Uniqueness enforced by auth.users.';
COMMENT ON COLUMN users.phone IS 'Optional contact number';
COMMENT ON COLUMN users.is_active IS 'Whether the user account is active';

-- categories
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_code VARCHAR(2) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE categories IS 'Product categories for organization and filtering';
COMMENT ON COLUMN categories.category_code IS 'Unique 2-letter category code for internal references';
COMMENT ON COLUMN categories.name IS 'Category name';

-- vendors
CREATE TABLE IF NOT EXISTS vendors (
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

COMMENT ON TABLE vendors IS 'Suppliers and vendors for purchase orders';
COMMENT ON COLUMN vendors.vendor_code IS 'Unique 3-letter vendor code for internal references';
COMMENT ON COLUMN vendors.contact_person IS 'Primary contact person name';
COMMENT ON COLUMN vendors.name IS 'Vendor company or individual name';

-- customers
CREATE TABLE IF NOT EXISTS customers (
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

COMMENT ON TABLE customers IS 'Customer information for sales transactions';
COMMENT ON COLUMN customers.member_code IS 'Optional unique membership code for loyalty program';

-- products
CREATE TABLE IF NOT EXISTS products (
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

COMMENT ON TABLE products IS 'Master product catalog. Stock is stored per variant, not here.';
COMMENT ON COLUMN products.category_id IS 'Foreign key to categories table';
COMMENT ON COLUMN products.vendor_id IS 'Foreign key to vendors table - the product supplier';
COMMENT ON COLUMN products.status IS 'Product status: active, inactive, etc.';

-- product_variants
CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  sku VARCHAR(100) NOT NULL UNIQUE,
  barcode VARCHAR(100) UNIQUE,
  color VARCHAR(100),
  size VARCHAR(50),
  cost_price DECIMAL(15,2) NOT NULL CHECK (cost_price >= 0),
  selling_price DECIMAL(15,2) NOT NULL CHECK (selling_price >= 0),
  image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE product_variants IS 'Product variants (size, color combinations). Each variant has its own SKU.';
COMMENT ON COLUMN product_variants.product_id IS 'Foreign key to products table';
COMMENT ON COLUMN product_variants.sku IS 'Stock Keeping Unit, must be unique';
COMMENT ON COLUMN product_variants.barcode IS 'Optional barcode for scanner';
COMMENT ON COLUMN product_variants.cost_price IS 'Purchase cost per unit';
COMMENT ON COLUMN product_variants.selling_price IS 'Retail selling price per unit';
COMMENT ON COLUMN product_variants.is_active IS 'Whether this variant is available for sale';

-- inventory
CREATE TABLE IF NOT EXISTS inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL UNIQUE REFERENCES product_variants(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  minimum_stock INTEGER NOT NULL DEFAULT 0 CHECK (minimum_stock >= 0),
  maximum_stock INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE inventory IS 'Current stock levels per variant. Only updated via inventory_transactions.';
COMMENT ON COLUMN inventory.variant_id IS 'Foreign key to product_variants (one inventory record per variant)';
COMMENT ON COLUMN inventory.quantity IS 'Current stock quantity';
COMMENT ON COLUMN inventory.minimum_stock IS 'Low stock threshold for alerts';
COMMENT ON COLUMN inventory.maximum_stock IS 'Optional overstock threshold';

-- inventory_transactions
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  transaction_type inventory_transaction_type NOT NULL,
  reference_type VARCHAR(50) NOT NULL,
  reference_id UUID NOT NULL,
  qty_before INTEGER NOT NULL,
  qty_change INTEGER NOT NULL,
  qty_after INTEGER NOT NULL,
  notes TEXT,
  created_by UUID REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE inventory_transactions IS 'Audit trail for all stock changes. Every stock mutation must have a record here.';
COMMENT ON COLUMN inventory_transactions.variant_id IS 'Foreign key to product_variants';
COMMENT ON COLUMN inventory_transactions.transaction_type IS 'Type: OPENING, STOCK_IN, SALE, ADJUSTMENT, STOCK_OPNAME';
COMMENT ON COLUMN inventory_transactions.reference_type IS 'Source document type (e.g., purchase, sale)';
COMMENT ON COLUMN inventory_transactions.reference_id IS 'UUID of the source document';
COMMENT ON COLUMN inventory_transactions.qty_before IS 'Stock quantity before this transaction';
COMMENT ON COLUMN inventory_transactions.qty_change IS 'Quantity change (positive for in, negative for out)';
COMMENT ON COLUMN inventory_transactions.qty_after IS 'Stock quantity after this transaction';
COMMENT ON COLUMN inventory_transactions.created_by IS 'User who performed this transaction';

-- inventory_items: individual trackable items with QR codes
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id UUID REFERENCES public.inventory(id),
  product_variant_id UUID REFERENCES public.product_variants(id),
  sku TEXT NOT NULL,
  qr_code TEXT UNIQUE NOT NULL,
  serial_number INTEGER NOT NULL,
  description TEXT,
  vendor_name TEXT,
  selling_price NUMERIC(15,2),
  status TEXT NOT NULL DEFAULT 'AVAILABLE',
  stock_in_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  printed_count INTEGER NOT NULL DEFAULT 0,
  printed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_inventory_items_inventory_id ON public.inventory_items(inventory_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_product_variant_id ON public.inventory_items(product_variant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_sku ON public.inventory_items(sku);
CREATE INDEX IF NOT EXISTS idx_inventory_items_qr_code ON public.inventory_items(qr_code);
CREATE INDEX IF NOT EXISTS idx_inventory_items_status ON public.inventory_items(status);
CREATE INDEX IF NOT EXISTS idx_inventory_items_deleted_at ON public.inventory_items(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_inventory_items_sku_qr ON public.inventory_items(sku, qr_code);

-- qr_sequences: Atomic QR sequence counter per SKU (prevents race condition)
CREATE TABLE IF NOT EXISTS qr_sequences (
  sku TEXT PRIMARY KEY,
  last_number INTEGER NOT NULL DEFAULT 0
);

-- item_history: audit trail for individual inventory_items status changes
CREATE TABLE IF NOT EXISTS public.item_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES public.users(id) ON DELETE RESTRICT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- sku_sequences: Atomic SKU running number per category-vendor prefix
CREATE TABLE IF NOT EXISTS sku_sequences (
  prefix TEXT PRIMARY KEY,
  last_number INTEGER NOT NULL DEFAULT 0
);

-- next_qr_seq: Atomically get next sequence number for a SKU
CREATE OR REPLACE FUNCTION next_qr_seq(p_sku TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next INTEGER;
BEGIN
  INSERT INTO qr_sequences (sku, last_number)
  VALUES (p_sku, 1)
  ON CONFLICT (sku) DO UPDATE
    SET last_number = qr_sequences.last_number + 1
    RETURNING last_number INTO v_next;
  RETURN v_next;
END;
$$;

-- next_sku_seq: Atomically get next SKU running number for a category-vendor prefix
CREATE OR REPLACE FUNCTION next_sku_seq(p_prefix TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next INTEGER;
BEGIN
  INSERT INTO sku_sequences (prefix, last_number)
  VALUES (p_prefix, 1)
  ON CONFLICT (prefix) DO UPDATE
    SET last_number = sku_sequences.last_number + 1
    RETURNING last_number INTO v_next;
  RETURN v_next;
END;
$$;

-- sync_inventory_qty: Recalculate inventory.qty from COUNT of AVAILABLE items
CREATE OR REPLACE FUNCTION sync_inventory_qty(p_variant_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE inventory
  SET quantity = (
    SELECT COUNT(*)
    FROM public.inventory_items
    WHERE product_variant_id = p_variant_id
      AND status = 'AVAILABLE'
      AND deleted_at IS NULL
  )
  WHERE variant_id = p_variant_id;
END;
$$;

-- stock_in: Atomic stock-in operation (items + inventory + transaction in one tx)
CREATE OR REPLACE FUNCTION stock_in(
  p_variant_id UUID,
  p_sku TEXT,
  p_qty INTEGER,
  p_notes TEXT,
  p_date DATE,
  p_vendor_name TEXT,
  p_selling_price NUMERIC,
  p_created_by UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv_id UUID;
  v_current_qty INTEGER;
  v_next_seq INTEGER;
  v_ref_id UUID;
  v_notes TEXT;
  i INTEGER;
BEGIN
  IF NOT is_admin_or_owner() THEN
    RAISE EXCEPTION 'Permission denied';
  END IF;

  v_ref_id := gen_random_uuid();
  v_notes := 'Stock In | Date: ' || p_date::TEXT;
  IF p_notes IS NOT NULL AND p_notes <> '' THEN
    v_notes := v_notes || ' | Remark: ' || p_notes;
  END IF;

  -- Lock inventory row (or create if not exists)
  SELECT id, quantity INTO v_inv_id, v_current_qty
  FROM inventory
  WHERE variant_id = p_variant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO inventory (variant_id, quantity)
    VALUES (p_variant_id, 0)
    RETURNING id, quantity INTO v_inv_id, v_current_qty;
  END IF;

  -- Insert inventory_items (next_qr_seq called per-item for atomic increment)
  FOR i IN 0..p_qty - 1 LOOP
    v_next_seq := next_qr_seq(p_sku);
    INSERT INTO public.inventory_items (
      inventory_id, product_variant_id, sku, qr_code, serial_number,
      description, vendor_name, selling_price, status, stock_in_date
    ) VALUES (
      v_inv_id, p_variant_id, p_sku, p_sku || '-' || v_next_seq,
      v_next_seq, p_notes, p_vendor_name, p_selling_price,
      'AVAILABLE', p_date
    );
  END LOOP;

  -- Recalculate inventory qty from AVAILABLE items
  PERFORM sync_inventory_qty(p_variant_id);

  -- Insert transaction record
  INSERT INTO inventory_transactions (
    variant_id, transaction_type, reference_type, reference_id,
    qty_before, qty_change, qty_after, notes, created_by
  ) VALUES (
    p_variant_id, 'STOCK_IN', 'STOCK_IN', v_ref_id,
    v_current_qty, p_qty, v_current_qty + p_qty,
    v_notes, p_created_by
  );

  RETURN jsonb_build_object(
    'success', TRUE,
    'qty_before', v_current_qty,
    'qty_change', p_qty,
    'qty_after', v_current_qty + p_qty
  );
END;
$$;

-- stock_out_items: Item-level stock out (set status to DAMAGED or LOST)
CREATE OR REPLACE FUNCTION stock_out_items(
  p_variant_id UUID,
  p_item_ids UUID[],
  p_reason TEXT,
  p_notes TEXT DEFAULT NULL,
  p_created_by UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_status TEXT;
  v_qty_change INT;
  v_current_qty INT;
  v_ref_id UUID;
BEGIN
  IF NOT is_admin_or_owner() THEN
    RAISE EXCEPTION 'Permission denied';
  END IF;

  IF p_reason = 'RUSAK' THEN
    v_new_status := 'DAMAGED';
  ELSIF p_reason = 'HILANG' THEN
    v_new_status := 'LOST';
  ELSE
    RAISE EXCEPTION 'Invalid reason: %', p_reason;
  END IF;

  v_ref_id := gen_random_uuid();

  -- Get current available count before update
  SELECT COUNT(*) INTO v_current_qty
  FROM public.inventory_items
  WHERE product_variant_id = p_variant_id
    AND status = 'AVAILABLE'
    AND deleted_at IS NULL;

  -- Set session variable for item_history notes (consumed by trgfn_log_item_status_change)
  PERFORM set_config('app.item_history_notes', COALESCE(p_notes, 'Items marked as ' || v_new_status), true);

  -- Update selected items to new status
  UPDATE public.inventory_items
  SET status = v_new_status, updated_at = NOW()
  WHERE id = ANY(p_item_ids)
    AND product_variant_id = p_variant_id
    AND status = 'AVAILABLE'
    AND deleted_at IS NULL;

  GET DIAGNOSTICS v_qty_change = ROW_COUNT;

  IF v_qty_change = 0 THEN
    RAISE EXCEPTION 'Tidak ada item yang dapat diubah (mungkin status sudah berubah)';
  END IF;

  -- Reset session variable
  PERFORM set_config('app.item_history_notes', '', true);

  -- Recalculate inventory qty from remaining AVAILABLE items
  PERFORM sync_inventory_qty(p_variant_id);

  -- Insert transaction record
  INSERT INTO inventory_transactions (
    variant_id, transaction_type, reference_type, reference_id,
    qty_before, qty_change, qty_after, notes, created_by
  ) VALUES (
    p_variant_id, 'STOCK_OUT', 'ADJUSTMENT', v_ref_id,
    v_current_qty, -v_qty_change, v_current_qty - v_qty_change,
    COALESCE(p_notes, 'Items marked as ' || v_new_status),
    p_created_by
  );

  RETURN jsonb_build_object(
    'success', TRUE,
    'items_updated', v_qty_change,
    'qty_before', v_current_qty,
    'qty_after', v_current_qty - v_qty_change
  );
END;
$$;

-- increment_print_count: Increment print count for inventory items
CREATE OR REPLACE FUNCTION increment_print_count(p_item_ids UUID[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.inventory_items
  SET printed_count = printed_count + 1, printed_at = NOW()
  WHERE id = ANY(p_item_ids)
    AND status = 'AVAILABLE'
    AND deleted_at IS NULL;
END;
$$;

-- purchases
CREATE TABLE IF NOT EXISTS purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES vendors(id) ON DELETE RESTRICT,
  invoice_number VARCHAR(100) NOT NULL UNIQUE,
  purchase_date DATE NOT NULL,
  status purchase_status NOT NULL DEFAULT 'Draft',
  total_amount DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  created_by UUID REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE purchases IS 'Purchase order headers for stock procurement';
COMMENT ON COLUMN purchases.vendor_id IS 'Foreign key to vendors table';
COMMENT ON COLUMN purchases.invoice_number IS 'Unique purchase invoice number';
COMMENT ON COLUMN purchases.purchase_date IS 'Date of purchase order';
COMMENT ON COLUMN purchases.status IS 'Current status: Draft, Ordered, Received, Cancelled';
COMMENT ON COLUMN purchases.total_amount IS 'Total purchase amount';
COMMENT ON COLUMN purchases.created_by IS 'User who created the purchase order';

-- purchase_items
CREATE TABLE IF NOT EXISTS purchase_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id UUID NOT NULL REFERENCES purchases(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  qty INTEGER NOT NULL CHECK (qty > 0),
  unit_cost DECIMAL(15,2) NOT NULL CHECK (unit_cost >= 0),
  subtotal DECIMAL(15,2) NOT NULL CHECK (subtotal >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE purchase_items IS 'Line items within a purchase order';
COMMENT ON COLUMN purchase_items.purchase_id IS 'Foreign key to purchases table';
COMMENT ON COLUMN purchase_items.variant_id IS 'Foreign key to product_variants';
COMMENT ON COLUMN purchase_items.qty IS 'Quantity ordered';
COMMENT ON COLUMN purchase_items.unit_cost IS 'Cost per unit at time of purchase';
COMMENT ON COLUMN purchase_items.subtotal IS 'qty * unit_cost';

-- invoice_sequences: Atomic invoice number counter per day
CREATE TABLE IF NOT EXISTS invoice_sequences (
  prefix TEXT PRIMARY KEY,
  last_number INTEGER NOT NULL DEFAULT 0
);

-- next_invoice_number: Generate unique invoice number atomically
CREATE OR REPLACE FUNCTION next_invoice_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefix TEXT;
  v_seq INTEGER;
BEGIN
  v_prefix := 'INV-' || TO_CHAR(NOW(), 'YYYYMMDD');
  INSERT INTO invoice_sequences (prefix, last_number)
  VALUES (v_prefix, 1)
  ON CONFLICT (prefix) DO UPDATE
    SET last_number = invoice_sequences.last_number + 1
    RETURNING last_number INTO v_seq;
  RETURN v_prefix || '-' || LPAD(v_seq::TEXT, 6, '0');
END;
$$;

-- checkout_pos: Atomic POS checkout
CREATE OR REPLACE FUNCTION checkout_pos(
  p_cashier_id UUID,
  p_customer_id UUID DEFAULT NULL,
  p_item_ids UUID[] DEFAULT '{}',
  p_discount DECIMAL DEFAULT 0,
  p_payments JSONB DEFAULT '[]'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invoice TEXT;
  v_subtotal DECIMAL := 0;
  v_grand_total DECIMAL;
  v_sale_id UUID;
  v_payment_total DECIMAL := 0;
  v_payment JSONB;
  v_item RECORD;
  v_qty_before INTEGER;
  v_qty_after INTEGER;
  v_inv_rec RECORD;
BEGIN
  IF p_discount > 0 AND NOT is_admin_or_owner() THEN
    RAISE EXCEPTION 'Hanya Owner atau Admin yang dapat memberikan diskon';
  END IF;

  IF array_length(p_item_ids, 1) != (
    SELECT COUNT(*) FROM inventory_items
    WHERE id = ANY(p_item_ids) AND status = 'AVAILABLE' AND deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Beberapa item tidak tersedia atau sudah terjual';
  END IF;

  SELECT COALESCE(SUM(selling_price), 0) INTO v_subtotal
  FROM inventory_items WHERE id = ANY(p_item_ids);

  v_grand_total := v_subtotal - p_discount;
  v_invoice := next_invoice_number();

  FOR v_payment IN SELECT * FROM jsonb_array_elements(p_payments)
  LOOP
    v_payment_total := v_payment_total + (v_payment->>'amount')::DECIMAL;
  END LOOP;

  INSERT INTO sales (
    invoice_number, customer_id, cashier_id, transaction_date,
    subtotal, discount, grand_total, payment_status
  ) VALUES (
    v_invoice, p_customer_id, p_cashier_id, NOW(),
    v_subtotal, p_discount, v_grand_total,
    CASE WHEN v_payment_total >= v_grand_total THEN 'Paid'::payment_status ELSE 'Partial'::payment_status END
  ) RETURNING id INTO v_sale_id;

  INSERT INTO sale_items (sale_id, variant_id, inventory_item_id, qty, selling_price, discount, subtotal)
  SELECT v_sale_id, product_variant_id, id, 1, selling_price, 0, selling_price
  FROM inventory_items WHERE id = ANY(p_item_ids);

  UPDATE inventory_items
  SET status = 'SOLD', updated_at = NOW()
  WHERE id = ANY(p_item_ids);

  FOR v_payment IN SELECT * FROM jsonb_array_elements(p_payments)
  LOOP
    INSERT INTO payments (sale_id, payment_method, payment_amount, reference_number)
    VALUES (v_sale_id, ((v_payment->>'method')::TEXT)::payment_method, (v_payment->>'amount')::DECIMAL, (v_payment->>'reference')::TEXT);
  END LOOP;

  FOR v_item IN
    SELECT DISTINCT product_variant_id, COUNT(*)::int as sold_count
    FROM inventory_items WHERE id = ANY(p_item_ids)
    GROUP BY product_variant_id
  LOOP
    SELECT COALESCE(quantity, 0) INTO v_qty_before
    FROM inventory WHERE variant_id = v_item.product_variant_id;
    v_qty_after := v_qty_before - v_item.sold_count;
    INSERT INTO inventory_transactions (
      variant_id, transaction_type, reference_type, reference_id,
      qty_before, qty_change, qty_after, notes, created_by
    ) VALUES (
      v_item.product_variant_id, 'SALE', 'SALE', v_sale_id,
      v_qty_before, -v_item.sold_count, v_qty_after,
      'POS Sale: ' || v_invoice, p_cashier_id
    );
    PERFORM sync_inventory_qty(v_item.product_variant_id);
  END LOOP;

  INSERT INTO activity_logs (user_id, module, action, reference_table, reference_id, description)
  VALUES (p_cashier_id, 'POS', 'CREATE', 'sales', v_sale_id, 'POS sale ' || v_invoice || ': ' || array_length(p_item_ids, 1) || ' items');

  RETURN jsonb_build_object(
    'success', TRUE, 'sale_id', v_sale_id, 'invoice', v_invoice,
    'subtotal', v_subtotal, 'discount', p_discount, 'grand_total', v_grand_total,
    'payment_total', v_payment_total, 'change', GREATEST(v_payment_total - v_grand_total, 0),
    'items_count', array_length(p_item_ids, 1)
  );
END;
$$;

-- void_sale: Void a completed sale (Owner/Admin only)
CREATE OR REPLACE FUNCTION void_sale(
  p_sale_id UUID,
  p_reason TEXT DEFAULT '',
  p_voided_by UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invoice TEXT;
  v_voided_at TIMESTAMPTZ;
  v_item RECORD;
BEGIN
  IF NOT is_admin_or_owner() THEN
    RAISE EXCEPTION 'Hanya Owner atau Admin yang dapat void transaksi';
  END IF;

  SELECT invoice_number, voided_at INTO v_invoice, v_voided_at
  FROM sales WHERE id = p_sale_id;

  IF v_invoice IS NULL THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan';
  END IF;

  IF v_voided_at IS NOT NULL THEN
    RAISE EXCEPTION 'Transaksi sudah di-void sebelumnya';
  END IF;

  UPDATE inventory_items ii
  SET status = 'AVAILABLE', updated_at = NOW()
  FROM sale_items si
  WHERE si.sale_id = p_sale_id
    AND si.inventory_item_id = ii.id
    AND ii.status = 'SOLD'
    AND ii.deleted_at IS NULL;

  UPDATE sales
  SET voided_at = NOW(), voided_by = p_voided_by, void_reason = p_reason
  WHERE id = p_sale_id;

  FOR v_item IN SELECT DISTINCT variant_id FROM sale_items WHERE sale_id = p_sale_id
  LOOP
    PERFORM sync_inventory_qty(v_item.variant_id);
  END LOOP;

  INSERT INTO activity_logs (user_id, module, action, reference_table, reference_id, description)
  VALUES (p_voided_by, 'POS', 'VOID', 'sales', p_sale_id, 'Void ' || v_invoice || ': ' || COALESCE(p_reason, ''));

  RETURN jsonb_build_object('success', TRUE, 'sale_id', p_sale_id, 'invoice', v_invoice);
END;
$$;

-- sales
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number VARCHAR(100) NOT NULL UNIQUE,
  customer_id UUID REFERENCES customers(id) ON DELETE RESTRICT,
  cashier_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  subtotal DECIMAL(15,2) NOT NULL CHECK (subtotal >= 0),
  discount DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  tax DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (tax >= 0),
  grand_total DECIMAL(15,2) NOT NULL CHECK (grand_total >= 0),
  payment_status payment_status NOT NULL DEFAULT 'Unpaid',
  voided_at TIMESTAMPTZ,
  voided_by UUID REFERENCES users(id) ON DELETE RESTRICT,
  void_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE sales IS 'Sales transaction headers';
COMMENT ON COLUMN sales.invoice_number IS 'Unique invoice number for the sale';
COMMENT ON COLUMN sales.customer_id IS 'Foreign key to customers table (nullable for walk-in)';
COMMENT ON COLUMN sales.cashier_id IS 'Foreign key to users table (the cashier who processed the sale)';
COMMENT ON COLUMN sales.transaction_date IS 'Date and time of the transaction';
COMMENT ON COLUMN sales.subtotal IS 'Total before discount and tax';
COMMENT ON COLUMN sales.discount IS 'Discount applied to the sale';
COMMENT ON COLUMN sales.tax IS 'Tax amount (reserved for Sprint Finance)';
COMMENT ON COLUMN sales.grand_total IS 'Final amount after discount and tax';
COMMENT ON COLUMN sales.payment_status IS 'Payment status: Unpaid, Paid, Partial';
COMMENT ON COLUMN sales.voided_at IS 'Timestamp when voided (NULL = active transaction)';
COMMENT ON COLUMN sales.voided_by IS 'User who voided the transaction';
COMMENT ON COLUMN sales.void_reason IS 'Reason for voiding the transaction';

-- sale_items
CREATE TABLE IF NOT EXISTS sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  inventory_item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  qty INTEGER NOT NULL DEFAULT 1 CHECK (qty > 0),
  selling_price DECIMAL(15,2) NOT NULL CHECK (selling_price >= 0),
  discount DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  subtotal DECIMAL(15,2) NOT NULL CHECK (subtotal >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE sale_items IS 'Line items within a sales transaction (1 row per inventory item)';
COMMENT ON COLUMN sale_items.sale_id IS 'Foreign key to sales table';
COMMENT ON COLUMN sale_items.variant_id IS 'Foreign key to product_variants';
COMMENT ON COLUMN sale_items.inventory_item_id IS 'Foreign key to inventory_items (individual item sold)';
COMMENT ON COLUMN sale_items.qty IS 'Quantity sold (always 1 for QR-based POS)';
COMMENT ON COLUMN sale_items.selling_price IS 'Unit price at time of sale';
COMMENT ON COLUMN sale_items.discount IS 'Line item discount';
COMMENT ON COLUMN sale_items.subtotal IS '(selling_price - discount) * qty';

-- payments
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE RESTRICT,
  payment_method payment_method NOT NULL,
  payment_amount DECIMAL(15,2) NOT NULL CHECK (payment_amount > 0),
  reference_number VARCHAR(255),
  payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE payments IS 'Payment records for sales transactions. Supports split payments.';
COMMENT ON COLUMN payments.sale_id IS 'Foreign key to sales table';
COMMENT ON COLUMN payments.payment_method IS 'Payment method: Cash, QRIS, Transfer, Debit Card, Credit Card';
COMMENT ON COLUMN payments.payment_amount IS 'Amount paid in this payment';
COMMENT ON COLUMN payments.reference_number IS 'External reference (e.g., transfer receipt, card transaction ID)';
COMMENT ON COLUMN payments.payment_date IS 'Date and time of payment';

-- stock_opname
CREATE TABLE IF NOT EXISTS stock_opname (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opname_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(50) NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'InProgress', 'Completed', 'Cancelled')),
  notes TEXT,
  created_by UUID REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE stock_opname IS 'Stock opname sessions for physical inventory counting';
COMMENT ON COLUMN stock_opname.opname_date IS 'Date of the stock count';
COMMENT ON COLUMN stock_opname.status IS 'Draft, InProgress, Completed, Cancelled';
COMMENT ON COLUMN stock_opname.created_by IS 'User who initiated the stock opname';

-- stock_opname_items
CREATE TABLE IF NOT EXISTS stock_opname_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_opname_id UUID NOT NULL REFERENCES stock_opname(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  expected_qty INTEGER NOT NULL CHECK (expected_qty >= 0),
  actual_qty INTEGER NOT NULL CHECK (actual_qty >= 0),
  difference INTEGER GENERATED ALWAYS AS (actual_qty - expected_qty) STORED,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE stock_opname_items IS 'Individual variant counts within a stock opname session';
COMMENT ON COLUMN stock_opname_items.stock_opname_id IS 'Foreign key to stock_opname';
COMMENT ON COLUMN stock_opname_items.variant_id IS 'Foreign key to product_variants';
COMMENT ON COLUMN stock_opname_items.expected_qty IS 'System quantity before count';
COMMENT ON COLUMN stock_opname_items.actual_qty IS 'Physical quantity counted';
COMMENT ON COLUMN stock_opname_items.difference IS 'Generated column: actual_qty - expected_qty';

-- activity_logs
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
  module VARCHAR(100) NOT NULL,
  action VARCHAR(100) NOT NULL,
  reference_table VARCHAR(100),
  reference_id UUID,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

COMMENT ON TABLE activity_logs IS 'Audit trail for all user activities across the system';
COMMENT ON COLUMN activity_logs.user_id IS 'Foreign key to users table';
COMMENT ON COLUMN activity_logs.module IS 'Module name (e.g., products, sales, inventory)';
COMMENT ON COLUMN activity_logs.action IS 'Action performed (e.g., CREATE, UPDATE, DELETE)';
COMMENT ON COLUMN activity_logs.reference_table IS 'Table name of the affected record';
COMMENT ON COLUMN activity_logs.reference_id IS 'UUID of the affected record';
COMMENT ON COLUMN activity_logs.description IS 'Human-readable description of the activity';

-- ============================================
-- 5. INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_users_role_id ON users (role_id);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users (is_active);
CREATE INDEX IF NOT EXISTS idx_categories_name ON categories (name);
CREATE INDEX IF NOT EXISTS idx_vendors_name ON vendors (name);
CREATE INDEX IF NOT EXISTS idx_customers_name ON customers (name);
CREATE INDEX IF NOT EXISTS idx_customers_member_code ON customers (member_code);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products (category_id);
CREATE INDEX IF NOT EXISTS idx_products_vendor_id ON products (vendor_id);
CREATE INDEX IF NOT EXISTS idx_products_name ON products (name);
CREATE INDEX IF NOT EXISTS idx_products_status ON products (status);
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON product_variants (product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_color ON product_variants (color);
CREATE INDEX IF NOT EXISTS idx_product_variants_size ON product_variants (size);
CREATE INDEX IF NOT EXISTS idx_product_variants_is_active ON product_variants (is_active);
CREATE INDEX IF NOT EXISTS idx_inventory_variant_id ON inventory (variant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_quantity ON inventory (quantity);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_variant_id ON inventory_transactions (variant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_transaction_type ON inventory_transactions (transaction_type);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_reference ON inventory_transactions (reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_created_by ON inventory_transactions (created_by);
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_created_at ON inventory_transactions (created_at);
CREATE INDEX IF NOT EXISTS idx_purchases_vendor_id ON purchases (vendor_id);
CREATE INDEX IF NOT EXISTS idx_purchases_purchase_date ON purchases (purchase_date);
CREATE INDEX IF NOT EXISTS idx_purchases_status ON purchases (status);
CREATE INDEX IF NOT EXISTS idx_purchases_created_by ON purchases (created_by);
CREATE INDEX IF NOT EXISTS idx_purchase_items_purchase_id ON purchase_items (purchase_id);
CREATE INDEX IF NOT EXISTS idx_purchase_items_variant_id ON purchase_items (variant_id);
CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON sales (customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_cashier_id ON sales (cashier_id);
CREATE INDEX IF NOT EXISTS idx_sales_transaction_date ON sales (transaction_date);
CREATE INDEX IF NOT EXISTS idx_sales_payment_status ON sales (payment_status);
CREATE INDEX IF NOT EXISTS idx_sales_voided_at ON sales (voided_at) WHERE voided_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items (sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_variant_id ON sale_items (variant_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_inventory_item_id ON sale_items (inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_payments_sale_id ON payments (sale_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_method ON payments (payment_method);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments (payment_date);
CREATE INDEX IF NOT EXISTS idx_stock_opname_created_by ON stock_opname (created_by);
CREATE INDEX IF NOT EXISTS idx_stock_opname_status ON stock_opname (status);
CREATE INDEX IF NOT EXISTS idx_stock_opname_opname_date ON stock_opname (opname_date);
CREATE INDEX IF NOT EXISTS idx_stock_opname_items_opname_id ON stock_opname_items (stock_opname_id);
CREATE INDEX IF NOT EXISTS idx_stock_opname_items_variant_id ON stock_opname_items (variant_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_module ON activity_logs (module);
CREATE INDEX IF NOT EXISTS idx_activity_logs_action ON activity_logs (action);
CREATE INDEX IF NOT EXISTS idx_activity_logs_reference ON activity_logs (reference_table, reference_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs (created_at);

-- item_history
CREATE INDEX IF NOT EXISTS idx_item_history_item_id ON public.item_history(item_id);
CREATE INDEX IF NOT EXISTS idx_item_history_variant_id ON public.item_history(variant_id);
CREATE INDEX IF NOT EXISTS idx_item_history_created_at ON public.item_history(created_at);

-- Partial indexes for soft-delete performance
CREATE INDEX IF NOT EXISTS idx_categories_deleted_at ON categories (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vendors_deleted_at ON vendors (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_customers_deleted_at ON customers (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_deleted_at ON products (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_product_variants_deleted_at ON product_variants (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_inventory_deleted_at ON inventory (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_inventory_transactions_deleted_at ON inventory_transactions (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_purchases_deleted_at ON purchases (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_purchase_items_deleted_at ON purchase_items (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sales_deleted_at ON sales (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sale_items_deleted_at ON sale_items (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_payments_deleted_at ON payments (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_stock_opname_deleted_at ON stock_opname (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_stock_opname_items_deleted_at ON stock_opname_items (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_activity_logs_deleted_at ON activity_logs (deleted_at) WHERE deleted_at IS NULL;

-- ============================================
-- 6. TRIGGERS (updated_at)
-- ============================================

CREATE TRIGGER trg_roles_updated_at
  BEFORE UPDATE ON roles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_vendors_updated_at
  BEFORE UPDATE ON vendors
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_product_variants_updated_at
  BEFORE UPDATE ON product_variants
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_inventory_updated_at
  BEFORE UPDATE ON inventory
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_inventory_transactions_updated_at
  BEFORE UPDATE ON inventory_transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_purchases_updated_at
  BEFORE UPDATE ON purchases
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_purchase_items_updated_at
  BEFORE UPDATE ON purchase_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_sales_updated_at
  BEFORE UPDATE ON sales
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_sales_void_audit
  AFTER UPDATE OF voided_at ON sales
  FOR EACH ROW
  WHEN (NEW.voided_at IS NOT NULL AND OLD.voided_at IS NULL)
  EXECUTE FUNCTION trgfn_log_sale_void();

CREATE TRIGGER trg_sale_items_updated_at
  BEFORE UPDATE ON sale_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_stock_opname_updated_at
  BEFORE UPDATE ON stock_opname
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_stock_opname_items_updated_at
  BEFORE UPDATE ON stock_opname_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_activity_logs_updated_at
  BEFORE UPDATE ON activity_logs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_inventory_items_updated_at
  BEFORE UPDATE ON public.inventory_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Trigger: auto-recalculate inventory qty when item status changes
CREATE OR REPLACE FUNCTION trgfn_sync_inventory_qty_on_item_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_variant_id UUID;
BEGIN
  v_variant_id := COALESCE(NEW.product_variant_id, OLD.product_variant_id);
  PERFORM sync_inventory_qty(v_variant_id);
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_inventory_items_sync_qty
  AFTER INSERT OR UPDATE OF status OR DELETE
  ON public.inventory_items
  FOR EACH ROW
  EXECUTE FUNCTION trgfn_sync_inventory_qty_on_item_change();

-- Trigger function: log sale void to activity_logs
CREATE OR REPLACE FUNCTION trgfn_log_sale_void()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO activity_logs (user_id, module, action, reference_table, reference_id, description)
  VALUES (NEW.voided_by, 'POS', 'VOID', 'sales', NEW.id,
          'Void invoice ' || NEW.invoice_number || ': ' || COALESCE(NEW.void_reason, ''));
  RETURN NEW;
END;
$$;

-- Trigger: auto-log to item_history when inventory_items status changes
CREATE OR REPLACE FUNCTION trgfn_log_item_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_notes TEXT;
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    v_notes := NULLIF(current_setting('app.item_history_notes', true), '');
    INSERT INTO public.item_history (item_id, variant_id, old_status, new_status, changed_by, notes)
    VALUES (NEW.id, NEW.product_variant_id, OLD.status, NEW.status, auth.uid(), v_notes);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_inventory_items_status_change ON public.inventory_items;
CREATE TRIGGER trg_inventory_items_status_change
  AFTER UPDATE OF status ON public.inventory_items
  FOR EACH ROW
  EXECUTE FUNCTION trgfn_log_item_status_change();

-- ============================================
-- 7. SEED DATA
-- ============================================

INSERT INTO roles (name, description) VALUES
  ('Owner', 'Full access to all features'),
  ('Admin', 'Operational management access'),
  ('Cashier', 'Limited to POS and own transactions')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- 8. FUNCTION: handle_new_user()
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role_id UUID;
BEGIN
  SELECT id INTO v_role_id
  FROM public.roles
  WHERE name = 'Cashier';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Default role Cashier not found';
  END IF;

  INSERT INTO public.users (id, full_name, email, role_id)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data ->> 'full_name',
      NEW.raw_user_meta_data ->> 'name',
      SPLIT_PART(NEW.email, '@', 1)
    ),
    NEW.email,
    v_role_id
  );

  RETURN NEW;
END;
$$;

-- ============================================
-- 9. TRIGGER: auth.users
-- ============================================

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- 10. FUNCTIONS (RLS helpers)
-- ============================================

-- current_user_role: Returns the role name of the currently authenticated user
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS VARCHAR
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.name
  FROM users u
  JOIN roles r ON r.id = u.role_id
  WHERE u.id = auth.uid()
    AND u.deleted_at IS NULL
    AND u.is_active = TRUE;
$$;

-- is_owner: Returns TRUE if current user is Owner
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT current_user_role() = 'Owner';
$$;

-- is_admin_or_owner: Returns TRUE if current user is Admin or Owner
CREATE OR REPLACE FUNCTION public.is_admin_or_owner()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT current_user_role() IN ('Admin', 'Owner');
$$;

-- ============================================
-- 11. ROW LEVEL SECURITY
-- ============================================

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_opname ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_opname_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_history ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 12. RLS POLICIES
-- ============================================

-- roles
CREATE POLICY "roles_select_authenticated" ON roles
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "roles_modify_owner" ON roles
  FOR ALL TO authenticated USING (is_owner()) WITH CHECK (is_owner());

-- users
CREATE POLICY "users_select_own" ON users
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "users_select_admin_or_owner" ON users
  FOR SELECT TO authenticated USING (is_admin_or_owner());

CREATE POLICY "users_modify_owner" ON users
  FOR ALL TO authenticated USING (is_owner()) WITH CHECK (is_owner());

CREATE POLICY "users_update_admin_cashier" ON users
  FOR UPDATE TO authenticated
  USING (
    is_admin_or_owner()
    AND EXISTS (
      SELECT 1 FROM roles r
      WHERE r.id = role_id AND r.name = 'Cashier'
    )
  )
  WITH CHECK (
    is_admin_or_owner()
    AND EXISTS (
      SELECT 1 FROM roles r
      WHERE r.id = role_id AND r.name = 'Cashier'
    )
  );

-- categories
CREATE POLICY "categories_select_authenticated" ON categories
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "categories_modify_admin_or_owner" ON categories
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "categories_update_admin_or_owner" ON categories
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "categories_delete_admin_or_owner" ON categories
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- vendors
CREATE POLICY "vendors_select_authenticated" ON vendors
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "vendors_modify_admin_or_owner" ON vendors
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "vendors_update_admin_or_owner" ON vendors
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "vendors_delete_admin_or_owner" ON vendors
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- customers
CREATE POLICY "customers_select_authenticated" ON customers
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "customers_insert_authenticated" ON customers
  FOR INSERT TO authenticated WITH CHECK (TRUE);

CREATE POLICY "customers_update_admin_or_owner" ON customers
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "customers_delete_admin_or_owner" ON customers
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- products
CREATE POLICY "products_select_authenticated" ON products
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "products_modify_admin_or_owner" ON products
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "products_update_admin_or_owner" ON products
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "products_delete_admin_or_owner" ON products
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- product_variants
CREATE POLICY "variants_select_authenticated" ON product_variants
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "variants_modify_admin_or_owner" ON product_variants
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "variants_update_admin_or_owner" ON product_variants
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "variants_delete_admin_or_owner" ON product_variants
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- inventory
CREATE POLICY "inventory_select_authenticated" ON inventory
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "inventory_insert_admin_or_owner" ON inventory
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "inventory_update_admin_or_owner" ON inventory
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "inventory_delete_admin_or_owner" ON inventory
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- inventory_transactions
CREATE POLICY "inv_tx_select_authenticated" ON inventory_transactions
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "inv_tx_insert_admin_or_owner" ON inventory_transactions
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

-- purchases
CREATE POLICY "purchases_select_authenticated" ON purchases
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "purchases_insert_admin_or_owner" ON purchases
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "purchases_update_admin_or_owner" ON purchases
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "purchases_delete_admin_or_owner" ON purchases
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- purchase_items
CREATE POLICY "purchase_items_select_authenticated" ON purchase_items
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "purchase_items_insert_admin_or_owner" ON purchase_items
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "purchase_items_update_admin_or_owner" ON purchase_items
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "purchase_items_delete_admin_or_owner" ON purchase_items
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- sales
CREATE POLICY "sales_select_own" ON sales
  FOR SELECT TO authenticated
  USING (auth.uid() = cashier_id OR is_admin_or_owner());

CREATE POLICY "sales_insert_own" ON sales
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = cashier_id OR is_admin_or_owner());

CREATE POLICY "sales_void_admin_or_owner" ON sales
  FOR UPDATE TO authenticated
  USING (is_admin_or_owner() AND voided_at IS NULL)
  WITH CHECK (is_admin_or_owner());

CREATE POLICY "sales_delete_admin_or_owner" ON sales
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- sale_items
CREATE POLICY "sale_items_select_own" ON sale_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM sales s WHERE s.id = sale_id AND (s.cashier_id = auth.uid() OR is_admin_or_owner()))
  );

CREATE POLICY "sale_items_insert_admin_or_owner" ON sale_items
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "sale_items_delete_admin_or_owner" ON sale_items
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- payments
CREATE POLICY "payments_select_own" ON payments
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM sales s WHERE s.id = sale_id AND (s.cashier_id = auth.uid() OR is_admin_or_owner()))
  );

CREATE POLICY "payments_insert_admin_or_owner" ON payments
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "payments_delete_admin_or_owner" ON payments
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- stock_opname
CREATE POLICY "stock_opname_select_authenticated" ON stock_opname
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "stock_opname_insert_admin_or_owner" ON stock_opname
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "stock_opname_update_admin_or_owner" ON stock_opname
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "stock_opname_delete_admin_or_owner" ON stock_opname
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- stock_opname_items
CREATE POLICY "stock_opname_items_select_authenticated" ON stock_opname_items
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "stock_opname_items_insert_admin_or_owner" ON stock_opname_items
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "stock_opname_items_update_admin_or_owner" ON stock_opname_items
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "stock_opname_items_delete_admin_or_owner" ON stock_opname_items
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- activity_logs
CREATE POLICY "activity_logs_select_admin_or_owner" ON activity_logs
  FOR SELECT TO authenticated USING (is_admin_or_owner());

CREATE POLICY "activity_logs_insert_admin_or_owner" ON activity_logs
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

-- inventory_items
CREATE POLICY "inventory_items_select_authenticated" ON public.inventory_items
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "inventory_items_insert_admin_or_owner" ON public.inventory_items
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "inventory_items_update_admin_or_owner" ON public.inventory_items
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "inventory_items_delete_admin_or_owner" ON public.inventory_items
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- item_history
CREATE POLICY "item_history_select_authenticated" ON public.item_history
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "item_history_insert_admin_or_owner" ON public.item_history
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

-- ============================================
-- DASHBOARD PERIOD ANALYTICS
-- Single aggregation RPC for month/year filters.
-- SECURITY INVOKER so RLS policies still apply per role.
-- ============================================

CREATE OR REPLACE FUNCTION public.get_dashboard_period(
  p_start TIMESTAMPTZ,
  p_end TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH sales_in_period AS (
    SELECT id, transaction_date, grand_total, discount
    FROM public.sales
    WHERE voided_at IS NULL
      AND deleted_at IS NULL
      AND transaction_date >= p_start
      AND transaction_date < p_end
  ),
  days AS (
    SELECT generate_series(
      (p_start AT TIME ZONE 'Asia/Jakarta')::date::timestamp,
      ((p_end - INTERVAL '1 day') AT TIME ZONE 'Asia/Jakarta')::date::timestamp,
      INTERVAL '1 day'
    )::date AS day
  ),
  daily_sales AS (
    SELECT (transaction_date AT TIME ZONE 'Asia/Jakarta')::date AS day,
           SUM(grand_total) AS total
    FROM sales_in_period
    GROUP BY 1
  ),
  trend AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'date', to_char(d.day, 'YYYY-MM-DD'),
          'total', COALESCE(ds.total, 0)
        ) ORDER BY d.day
      ), '[]'::jsonb
    ) AS data
    FROM days d
    LEFT JOIN daily_sales ds ON ds.day = d.day
  ),
  period_tx AS (
    SELECT it.transaction_type, it.qty_change,
           (it.created_at AT TIME ZONE 'Asia/Jakarta')::date AS day
    FROM public.inventory_transactions it
    WHERE it.deleted_at IS NULL
      AND it.created_at >= p_start
      AND it.created_at < p_end
      AND NOT (
        it.transaction_type::text = 'SALE'
        AND it.reference_type = 'SALE'
        AND EXISTS (
          SELECT 1 FROM public.sales s
          WHERE s.id = it.reference_id
            AND (s.voided_at IS NOT NULL OR s.deleted_at IS NOT NULL)
        )
      )
  ),
  daily_movement AS (
    SELECT day,
      COALESCE(SUM(ABS(qty_change)) FILTER (
        WHERE transaction_type::text IN ('STOCK_IN', 'OPENING', 'PURCHASE')
      ), 0) AS stock_in,
      COALESCE(SUM(ABS(qty_change)) FILTER (
        WHERE transaction_type::text IN ('SALE', 'STOCK_OUT')
      ), 0) AS stock_out,
      COALESCE(SUM(ABS(qty_change)) FILTER (
        WHERE transaction_type::text IN ('ADJUSTMENT', 'STOCK_OPNAME', 'RETURN', 'TRANSFER')
      ), 0) AS adjustment
    FROM period_tx
    GROUP BY day
  ),
  movement AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'date', to_char(d.day, 'YYYY-MM-DD'),
          'stockIn', COALESCE(dm.stock_in, 0),
          'stockOut', COALESCE(dm.stock_out, 0),
          'adjustment', COALESCE(dm.adjustment, 0)
        ) ORDER BY d.day
      ), '[]'::jsonb
    ) AS data
    FROM days d
    LEFT JOIN daily_movement dm ON dm.day = d.day
  ),
  totals AS (
    SELECT
      COALESCE(SUM(grand_total), 0) AS revenue,
      COALESCE(SUM(discount), 0) AS discount,
      COUNT(*) AS tx_count
    FROM sales_in_period
  ),
  best_selling AS (
    SELECT v.id AS variant_id, p.name AS product_name, v.sku,
           SUM(si.qty) AS qty, SUM(si.subtotal) AS revenue
    FROM public.sale_items si
    JOIN sales_in_period s ON s.id = si.sale_id
    JOIN public.product_variants v ON v.id = si.variant_id
    JOIN public.products p ON p.id = v.product_id
    WHERE si.deleted_at IS NULL
    GROUP BY v.id, p.name, v.sku
    ORDER BY qty DESC, revenue DESC
    LIMIT 5
  ),
  best_selling_json AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'variantId', variant_id,
          'productName', product_name,
          'sku', sku,
          'qty', qty,
          'revenue', revenue
        ) ORDER BY qty DESC, revenue DESC
      ), '[]'::jsonb
    ) AS data
    FROM best_selling
  ),
  payment_summary AS (
    SELECT pay.payment_method::text AS method,
           SUM(pay.payment_amount) AS amount,
           COUNT(*) AS count
    FROM public.payments pay
    JOIN sales_in_period s ON s.id = pay.sale_id
    WHERE pay.deleted_at IS NULL
    GROUP BY pay.payment_method
  ),
  payment_summary_json AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object('method', method, 'amount', amount, 'count', count)
        ORDER BY amount DESC
      ), '[]'::jsonb
    ) AS data
    FROM payment_summary
  )
  SELECT jsonb_build_object(
    'totalRevenue', t.revenue,
    'totalDiscount', t.discount,
    'totalTransactions', t.tx_count,
    'averageTransactionValue',
      CASE WHEN t.tx_count > 0 THEN ROUND(t.revenue / t.tx_count, 2) ELSE 0 END,
    'trend', tr.data,
    'stockMovement', mv.data,
    'bestSelling', bs.data,
    'paymentMethods', pm.data
  )
  FROM totals t, trend tr, movement mv, best_selling_json bs, payment_summary_json pm;
$$;

REVOKE EXECUTE ON FUNCTION public.get_dashboard_period(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_period(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;
