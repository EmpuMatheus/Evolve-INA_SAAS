-- ============================================
-- Sprint 5 QA Fixes (Phase 1)
-- Security, Data Integrity, Performance
-- ============================================

-- 1. Add STOCK_OUT to inventory_transaction_type enum
ALTER TYPE inventory_transaction_type ADD VALUE IF NOT EXISTS 'STOCK_OUT';

-- 2. Add updated_at and deleted_at to inventory_items
ALTER TABLE public.inventory_items
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_inventory_items_deleted_at
  ON public.inventory_items(deleted_at) WHERE deleted_at IS NULL;

-- 3. Add update_updated_at trigger for inventory_items
DROP TRIGGER IF EXISTS trg_inventory_items_updated_at ON public.inventory_items;
CREATE TRIGGER trg_inventory_items_updated_at
  BEFORE UPDATE ON public.inventory_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- 4. Create sku_sequences table for atomic SKU generation
CREATE TABLE IF NOT EXISTS sku_sequences (
  prefix TEXT PRIMARY KEY,
  last_number INTEGER NOT NULL DEFAULT 0
);

-- 5. Create next_sku_seq function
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

-- 6. Add role check to adjust_inventory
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

-- 7. Add role check to stock_in
CREATE OR REPLACE FUNCTION stock_in(
  p_variant_id UUID,
  p_sku TEXT,
  p_qty INTEGER,
  p_reference TEXT,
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
  v_notes := 'Reference: ' || COALESCE(p_reference, '') || ' | Date: ' || p_date::TEXT;
  IF p_notes IS NOT NULL AND p_notes <> '' THEN
    v_notes := v_notes || ' | Remark: ' || p_notes;
  END IF;

  SELECT id, quantity INTO v_inv_id, v_current_qty
  FROM inventory
  WHERE variant_id = p_variant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO inventory (variant_id, quantity)
    VALUES (p_variant_id, 0)
    RETURNING id, quantity INTO v_inv_id, v_current_qty;
  END IF;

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

  UPDATE inventory
  SET quantity = v_current_qty + p_qty
  WHERE id = v_inv_id;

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

-- 8. Update RLS: users_update_admin_cashier — validate role_id in WITH CHECK
DROP POLICY IF EXISTS "users_update_admin_cashier" ON users;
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

-- 9. Update RLS: sales_insert — enforce cashier_id = auth.uid() for Cashier
DROP POLICY IF EXISTS "sales_insert_authenticated" ON sales;
DROP POLICY IF EXISTS "sales_insert_own" ON sales;
CREATE POLICY "sales_insert_own" ON sales
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = cashier_id OR is_admin_or_owner());

-- 10. Update RLS: activity_logs — restrict to admin/owner
DROP POLICY IF EXISTS "activity_logs_select_authenticated" ON activity_logs;
DROP POLICY IF EXISTS "activity_logs_insert_authenticated" ON activity_logs;
CREATE POLICY "activity_logs_select_admin_or_owner" ON activity_logs
  FOR SELECT TO authenticated USING (is_admin_or_owner());
CREATE POLICY "activity_logs_insert_admin_or_owner" ON activity_logs
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

-- 11. Add inventory INSERT/DELETE policies
DROP POLICY IF EXISTS "inventory_insert_admin_or_owner" ON inventory;
DROP POLICY IF EXISTS "inventory_delete_admin_or_owner" ON inventory;
CREATE POLICY "inventory_insert_admin_or_owner" ON inventory
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());
CREATE POLICY "inventory_delete_admin_or_owner" ON inventory
  FOR DELETE TO authenticated USING (is_admin_or_owner());

-- 12. Partial deleted_at indexes for performance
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
