-- ============================================
-- Fix: Sync qr_sequences with existing inventory_items
-- Also ensure no deleted_at filter issues
-- ============================================

-- Sync qr_sequences to existing inventory_items max serial_number
INSERT INTO qr_sequences (sku, last_number)
SELECT sku, MAX(serial_number)
FROM public.inventory_items
GROUP BY sku
ON CONFLICT (sku) DO UPDATE
  SET last_number = GREATEST(qr_sequences.last_number, EXCLUDED.last_number);
