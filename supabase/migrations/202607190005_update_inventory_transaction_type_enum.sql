-- ============================================
-- Update inventory_transaction_type enum to match business flow
-- Old: PURCHASE, SALE, RETURN, ADJUSTMENT, STOCK_OPNAME, TRANSFER, STOCK_IN, STOCK_OUT
-- New: OPENING, STOCK_IN, SALE, ADJUSTMENT, STOCK_OPNAME
-- ============================================

-- 1. Drop function that depends on the old enum
DROP FUNCTION IF EXISTS adjust_inventory;

-- 2. Create new enum type with business flow values
CREATE TYPE inventory_transaction_type_new AS ENUM (
  'OPENING',
  'STOCK_IN',
  'SALE',
  'ADJUSTMENT',
  'STOCK_OPNAME'
);

-- 3. Alter column to use new type (map old values to new)
ALTER TABLE inventory_transactions
  ALTER COLUMN transaction_type TYPE inventory_transaction_type_new
  USING (
    CASE transaction_type::text
      WHEN 'PURCHASE'    THEN 'STOCK_IN'::text
      WHEN 'RETURN'      THEN 'ADJUSTMENT'::text
      WHEN 'TRANSFER'    THEN 'ADJUSTMENT'::text
      WHEN 'STOCK_OUT'   THEN 'ADJUSTMENT'::text
      WHEN 'STOCK_IN'    THEN 'STOCK_IN'::text
      WHEN 'SALE'        THEN 'SALE'::text
      WHEN 'ADJUSTMENT'  THEN 'ADJUSTMENT'::text
      WHEN 'STOCK_OPNAME' THEN 'STOCK_OPNAME'::text
      WHEN 'OPENING'     THEN 'OPENING'::text
      ELSE 'ADJUSTMENT'::text
    END
  )::inventory_transaction_type_new;

-- 4. Drop old type (CASCADE handles any remaining dependencies)
DROP TYPE inventory_transaction_type CASCADE;

-- 5. Rename new type to original name
ALTER TYPE inventory_transaction_type_new RENAME TO inventory_transaction_type;

-- 6. Recreate adjust_inventory function with the new type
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
