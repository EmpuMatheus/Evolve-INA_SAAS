-- Sprint 5 Phase 2: Item History, Print Count, and Inventory Items Enhancements

-- 1. Add printed_count and printed_at columns to inventory_items
ALTER TABLE public.inventory_items
  ADD COLUMN IF NOT EXISTS printed_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS printed_at TIMESTAMPTZ;

-- 2. Add composite index on sku and qr_code
CREATE INDEX IF NOT EXISTS idx_inventory_items_sku_qr ON public.inventory_items(sku, qr_code);

-- 3. Create item_history table for tracking item-level changes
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

CREATE INDEX IF NOT EXISTS idx_item_history_item_id ON public.item_history(item_id);
CREATE INDEX IF NOT EXISTS idx_item_history_variant_id ON public.item_history(variant_id);
CREATE INDEX IF NOT EXISTS idx_item_history_created_at ON public.item_history(created_at);

-- 4. RLS for item_history
ALTER TABLE public.item_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "item_history_select_authenticated" ON public.item_history
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "item_history_insert_admin_or_owner" ON public.item_history
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

-- 5. Trigger on inventory_items to auto-log status changes to item_history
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

-- 6. Update stock_out_items to set session variable for item_history notes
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

-- 7. Add increment_print_count function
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
