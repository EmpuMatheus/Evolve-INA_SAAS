-- ============================================
-- Item-based Stock Out
-- Stock Out sekarang berbasis tag/item, bukan qty
-- ============================================

-- 1. Create sync_inventory_qty function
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

-- 2. Update stock_in: use sync_inventory_qty instead of manual UPDATE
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

  PERFORM sync_inventory_qty(p_variant_id);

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

-- 3. Create stock_out_items RPC (item-level stock out)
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

  SELECT COUNT(*) INTO v_current_qty
  FROM public.inventory_items
  WHERE product_variant_id = p_variant_id
    AND status = 'AVAILABLE'
    AND deleted_at IS NULL;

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

  PERFORM sync_inventory_qty(p_variant_id);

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

-- 4. Create trigger for auto-sync on item status change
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

DROP TRIGGER IF EXISTS trg_inventory_items_sync_qty ON public.inventory_items;
CREATE TRIGGER trg_inventory_items_sync_qty
  AFTER INSERT OR UPDATE OF status OR DELETE
  ON public.inventory_items
  FOR EACH ROW
  EXECUTE FUNCTION trgfn_sync_inventory_qty_on_item_change();

-- 5. Sync existing inventory qty from actual item counts
UPDATE inventory i
SET quantity = (
  SELECT COUNT(*)
  FROM public.inventory_items ii
  WHERE ii.product_variant_id = i.variant_id
    AND ii.status = 'AVAILABLE'
    AND ii.deleted_at IS NULL
);
