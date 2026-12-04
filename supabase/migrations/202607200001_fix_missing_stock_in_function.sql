-- ============================================
-- Fix: Apply missing stock_in function + dependencies
-- Migration 202607190008 was not applied to Supabase
-- ============================================

-- qr_sequences: Atomic counter per SKU
CREATE TABLE IF NOT EXISTS qr_sequences (
  sku TEXT PRIMARY KEY,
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

-- stock_in: Atomic stock-in (items + inventory + transaction in one tx)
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

  v_next_seq := next_qr_seq(p_sku);

  FOR i IN 0..p_qty - 1 LOOP
    INSERT INTO public.inventory_items (
      inventory_id, product_variant_id, sku, qr_code, serial_number,
      description, vendor_name, selling_price, status, stock_in_date
    ) VALUES (
      v_inv_id, p_variant_id, p_sku, p_sku || '-' || (v_next_seq + i),
      v_next_seq + i, p_notes, p_vendor_name, p_selling_price,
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
