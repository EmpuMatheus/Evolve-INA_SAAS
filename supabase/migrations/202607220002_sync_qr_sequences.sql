-- ============================================
-- Sync qr_sequences dengan inventory_items
-- Memperbaiki qr_sequences.last_number yang
-- tidak sinkron akibat bug counter di stock_in
-- ============================================

-- Sync seluruh SKU: last_number = MAX(serial_number)
INSERT INTO qr_sequences (sku, last_number)
SELECT sku, MAX(serial_number) AS last_number
FROM public.inventory_items
GROUP BY sku
ON CONFLICT (sku) DO UPDATE
  SET last_number = GREATEST(qr_sequences.last_number, EXCLUDED.last_number);
