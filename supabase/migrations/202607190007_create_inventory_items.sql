-- ============================================
-- Create inventory_items table
-- Each physical item has its own QR code
-- ============================================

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
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_inventory_items_inventory_id ON public.inventory_items(inventory_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_product_variant_id ON public.inventory_items(product_variant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_items_sku ON public.inventory_items(sku);
CREATE INDEX IF NOT EXISTS idx_inventory_items_qr_code ON public.inventory_items(qr_code);
CREATE INDEX IF NOT EXISTS idx_inventory_items_status ON public.inventory_items(status);

-- RLS
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "inventory_items_select_authenticated" ON public.inventory_items
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "inventory_items_insert_admin_or_owner" ON public.inventory_items
  FOR INSERT TO authenticated WITH CHECK (is_admin_or_owner());

CREATE POLICY "inventory_items_update_admin_or_owner" ON public.inventory_items
  FOR UPDATE TO authenticated USING (is_admin_or_owner()) WITH CHECK (is_admin_or_owner());

CREATE POLICY "inventory_items_delete_admin_or_owner" ON public.inventory_items
  FOR DELETE TO authenticated USING (is_admin_or_owner());
