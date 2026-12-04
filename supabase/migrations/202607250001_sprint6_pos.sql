-- ============================================
-- Sprint 6.1 — POS Database & Sales Model
-- invoice_sequences, checkout_pos, void_sale
-- ============================================

-- 1. invoice_sequences table
CREATE TABLE IF NOT EXISTS invoice_sequences (
  prefix TEXT PRIMARY KEY,
  last_number INTEGER NOT NULL DEFAULT 0
);

-- 2. next_invoice_number() RPC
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

-- 3. Add void columns to sales
ALTER TABLE sales
  ADD COLUMN IF NOT EXISTS voided_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS voided_by UUID REFERENCES users(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS void_reason TEXT;

-- 4. Add inventory_item_id to sale_items
ALTER TABLE sale_items
  ADD COLUMN IF NOT EXISTS inventory_item_id UUID REFERENCES public.inventory_items(id) ON DELETE RESTRICT;

-- 5. checkout_pos() RPC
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

-- 6. void_sale() RPC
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

-- 7. Trigger function + trigger for sale void audit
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

DROP TRIGGER IF EXISTS trg_sales_void_audit ON sales;
CREATE TRIGGER trg_sales_void_audit
  AFTER UPDATE OF voided_at ON sales
  FOR EACH ROW
  WHEN (NEW.voided_at IS NOT NULL AND OLD.voided_at IS NULL)
  EXECUTE FUNCTION trgfn_log_sale_void();

-- 8. Indexes for POS
CREATE INDEX IF NOT EXISTS idx_sales_voided_at ON sales (voided_at) WHERE voided_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sale_items_inventory_item_id ON sale_items (inventory_item_id);

-- 9. Update RLS policies
DROP POLICY IF EXISTS "sales_select_authenticated" ON sales;
DROP POLICY IF EXISTS "sales_select_own" ON sales;
CREATE POLICY "sales_select_own" ON sales
  FOR SELECT TO authenticated
  USING (auth.uid() = cashier_id OR is_admin_or_owner());

DROP POLICY IF EXISTS "sales_update_own" ON sales;
DROP POLICY IF EXISTS "sales_update_admin_or_owner" ON sales;
DROP POLICY IF EXISTS "sales_void_admin_or_owner" ON sales;
CREATE POLICY "sales_void_admin_or_owner" ON sales
  FOR UPDATE TO authenticated
  USING (is_admin_or_owner() AND voided_at IS NULL)
  WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "sale_items_select_authenticated" ON sale_items;
DROP POLICY IF EXISTS "sale_items_select_own" ON sale_items;
CREATE POLICY "sale_items_select_own" ON sale_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM sales s WHERE s.id = sale_id AND (s.cashier_id = auth.uid() OR is_admin_or_owner()))
  );

DROP POLICY IF EXISTS "sale_items_insert_authenticated" ON sale_items;
DROP POLICY IF EXISTS "sale_items_insert_admin_or_owner" ON sale_items;
CREATE POLICY "sale_items_insert_admin_or_owner" ON sale_items
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

DROP POLICY IF EXISTS "payments_select_authenticated" ON payments;
DROP POLICY IF EXISTS "payments_select_own" ON payments;
CREATE POLICY "payments_select_own" ON payments
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM sales s WHERE s.id = sale_id AND (s.cashier_id = auth.uid() OR is_admin_or_owner()))
  );

DROP POLICY IF EXISTS "payments_insert_authenticated" ON payments;
DROP POLICY IF EXISTS "payments_insert_admin_or_owner" ON payments;
CREATE POLICY "payments_insert_admin_or_owner" ON payments
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());
