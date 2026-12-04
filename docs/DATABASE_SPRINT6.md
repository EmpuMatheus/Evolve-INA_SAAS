# Sprint 6 — POS Database Design (Revised)

## 1. Tables

### 1.1 sales (existing, with new columns)

```sql
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number VARCHAR(100) NOT NULL UNIQUE,
  customer_id UUID REFERENCES customers(id) ON DELETE RESTRICT,
  cashier_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  subtotal DECIMAL(15,2) NOT NULL CHECK (subtotal >= 0),
  discount DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  grand_total DECIMAL(15,2) NOT NULL CHECK (grand_total >= 0),
  payment_status payment_status NOT NULL DEFAULT 'Unpaid',
  voided_at TIMESTAMPTZ,
  voided_by UUID REFERENCES users(id) ON DELETE RESTRICT,
  void_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

**Perubahan dari Sprint 5:**
- ADD `voided_at TIMESTAMPTZ` — timestamp void (NULL = active)
- ADD `voided_by UUID REFERENCES users(id)`
- ADD `void_reason TEXT`
- **REMOVED** `tax` column (tidak dipakai di Sprint 6, akan ditambahkan di Sprint Finance)

### 1.2 sale_items (existing, with new column)

```sql
CREATE TABLE IF NOT EXISTS sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE RESTRICT,
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  inventory_item_id UUID NOT NULL REFERENCES public.inventory_items(id),
  qty INTEGER NOT NULL DEFAULT 1 CHECK (qty > 0),
  selling_price DECIMAL(15,2) NOT NULL CHECK (selling_price >= 0),
  discount DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  subtotal DECIMAL(15,2) NOT NULL CHECK (subtotal >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
```

**Perubahan:**
- ADD `inventory_item_id UUID NOT NULL REFERENCES inventory_items(id)` — setiap row = 1 item fisik
- `qty` selalu = 1 (karena per-item), tapi tetap INTEGER untuk kompatibilitas

### 1.3 payments (existing, no change)

```sql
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
```

### 1.4 invoice_sequences (NEW)

```sql
CREATE TABLE IF NOT EXISTS invoice_sequences (
  prefix TEXT PRIMARY KEY,
  last_number INTEGER NOT NULL DEFAULT 0
);
```

Format: `INV-{YYYYMMDD}-{000001}` — reset per hari.

### 1.5 RPC: `next_invoice_number()`

```sql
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
```

### 1.6 RPC: `checkout_pos()` (FIXED — CR-1 & CR-2)

```sql
CREATE OR REPLACE FUNCTION checkout_pos(
  p_cashier_id UUID,
  p_customer_id UUID DEFAULT NULL,
  p_item_ids UUID[],            -- array of inventory_item IDs (individual items)
  p_discount DECIMAL DEFAULT 0,
  p_payments JSONB              -- [{method, amount, reference?}]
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
  v_item RECORD;
  v_payment JSONB;
  v_qty_before INTEGER;
  v_qty_change INTEGER;
  v_variant_id UUID;
BEGIN
  -- Role check: Cashier cannot apply discount
  IF p_discount > 0 AND NOT is_admin_or_owner() THEN
    RAISE EXCEPTION 'Hanya Owner atau Admin yang dapat memberikan diskon';
  END IF;

  -- Validate all items are AVAILABLE
  IF array_length(p_item_ids, 1) != (
    SELECT COUNT(*) FROM inventory_items
    WHERE id = ANY(p_item_ids) AND status = 'AVAILABLE' AND deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Beberapa item tidak tersedia atau sudah terjual';
  END IF;

  -- Calculate subtotal (SUM of individual item prices)
  SELECT COALESCE(SUM(selling_price), 0) INTO v_subtotal
  FROM inventory_items
  WHERE id = ANY(p_item_ids);

  v_grand_total := v_subtotal - p_discount;

  -- Generate invoice number
  v_invoice := next_invoice_number();

  -- Process payments FIRST (fix CR-1: calculate payment_total before sale INSERT)
  FOR v_payment IN SELECT * FROM jsonb_array_elements(p_payments)
  LOOP
    v_payment_total := v_payment_total + (v_payment->>'amount')::DECIMAL;
  END LOOP;

  -- Create sale
  INSERT INTO sales (
    invoice_number, customer_id, cashier_id, transaction_date,
    subtotal, discount, grand_total, payment_status
  ) VALUES (
    v_invoice, p_customer_id, p_cashier_id, NOW(),
    v_subtotal, p_discount, v_grand_total,
    CASE WHEN v_payment_total >= v_grand_total THEN 'Paid' ELSE 'Partial' END
  ) RETURNING id INTO v_sale_id;

  -- Create sale_items (1 row per inventory_item — individual item)
  INSERT INTO sale_items (sale_id, variant_id, inventory_item_id, qty, selling_price, discount, subtotal)
  SELECT v_sale_id, product_variant_id, id, 1, selling_price, 0, selling_price
  FROM inventory_items WHERE id = ANY(p_item_ids);

  -- Update inventory_items status to SOLD
  UPDATE inventory_items
  SET status = 'SOLD', updated_at = NOW()
  WHERE id = ANY(p_item_ids);

  -- Insert payment records
  FOR v_payment IN SELECT * FROM jsonb_array_elements(p_payments)
  LOOP
    INSERT INTO payments (sale_id, payment_method, payment_amount, reference_number)
    VALUES (
      v_sale_id,
      (v_payment->>'method')::TEXT,
      (v_payment->>'amount')::DECIMAL,
      (v_payment->>'reference')::TEXT
    );
  END LOOP;

  -- Record inventory transactions per variant (FIX CR-2: use actual stock)
  FOR v_item IN
    SELECT DISTINCT product_variant_id,
      COUNT(*) OVER (PARTITION BY product_variant_id) as sold_count
    FROM inventory_items WHERE id = ANY(p_item_ids)
  LOOP
    -- Get actual stock before sale
    SELECT COALESCE(quantity, 0) INTO v_qty_before
    FROM inventory WHERE variant_id = v_item.product_variant_id;

    v_qty_change := v_item.sold_count;

    INSERT INTO inventory_transactions (
      variant_id, transaction_type, reference_type, reference_id,
      qty_before, qty_change, qty_after, notes, created_by
    ) VALUES (
      v_item.product_variant_id, 'SALE', 'SALE', v_sale_id,
      v_qty_before, -v_qty_change, v_qty_before - v_qty_change,
      'POS Sale: ' || v_invoice, p_cashier_id
    );

    -- Sync inventory qty
    PERFORM sync_inventory_qty(v_item.product_variant_id);
  END LOOP;

  RETURN jsonb_build_object(
    'success', TRUE,
    'sale_id', v_sale_id,
    'invoice', v_invoice,
    'subtotal', v_subtotal,
    'discount', p_discount,
    'grand_total', v_grand_total,
    'payment_total', v_payment_total,
    'change', GREATEST(v_payment_total - v_grand_total, 0),
    'items_count', array_length(p_item_ids, 1)
  );
END;
$$;
```

### 1.7 RPC: `void_sale()` (FIXED — add double-void check)

```sql
CREATE OR REPLACE FUNCTION void_sale(
  p_sale_id UUID,
  p_reason TEXT,
  p_voided_by UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invoice TEXT;
  v_item RECORD;
  v_qty_before INTEGER;
  v_qty_change INTEGER;
BEGIN
  IF NOT is_admin_or_owner() THEN
    RAISE EXCEPTION 'Hanya Owner atau Admin yang dapat void transaksi';
  END IF;

  SELECT invoice_number, voided_at INTO v_invoice, v_qty_before
  FROM sales WHERE id = p_sale_id;

  IF v_invoice IS NULL THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan';
  END IF;

  IF v_qty_before IS NOT NULL THEN
    RAISE EXCEPTION 'Transaksi sudah di-void sebelumnya';
  END IF;

  -- Return items to AVAILABLE
  UPDATE inventory_items ii
  SET status = 'AVAILABLE', updated_at = NOW()
  FROM sale_items si
  WHERE si.sale_id = p_sale_id
    AND si.inventory_item_id = ii.id
    AND ii.status = 'SOLD'
    AND ii.deleted_at IS NULL;

  -- Mark sale as voided
  UPDATE sales
  SET voided_at = NOW(),
      voided_by = p_voided_by,
      void_reason = p_reason
  WHERE id = p_sale_id;

  -- Sync inventory qty for affected variants
  FOR v_item IN
    SELECT DISTINCT variant_id FROM sale_items WHERE sale_id = p_sale_id
  LOOP
    PERFORM sync_inventory_qty(v_item.variant_id);
  END LOOP;

  RETURN jsonb_build_object(
    'success', TRUE,
    'sale_id', p_sale_id,
    'invoice', v_invoice
  );
END;
$$;
```

## 2. Indexes

```sql
CREATE INDEX IF NOT EXISTS idx_sales_cashier_id ON sales(cashier_id);
CREATE INDEX IF NOT EXISTS idx_sales_transaction_date ON sales(transaction_date);
CREATE INDEX IF NOT EXISTS idx_sales_payment_status ON sales(payment_status);
CREATE INDEX IF NOT EXISTS idx_sales_voided_at ON sales(voided_at) WHERE voided_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
CREATE INDEX IF NOT EXISTS idx_sale_items_inventory_item_id ON sale_items(inventory_item_id);
CREATE INDEX IF NOT EXISTS idx_payments_sale_id ON payments(sale_id);
```

## 3. RLS Policies

### sales

```sql
-- Cashier sees own transactions; Admin/Owner see all
DROP POLICY IF EXISTS "sales_select_authenticated" ON sales;
CREATE POLICY "sales_select_own" ON sales
  FOR SELECT TO authenticated
  USING (auth.uid() = cashier_id OR is_admin_or_owner());

-- Insert: cashier_id = auth.uid() or admin/owner (existing from Sprint 5)
-- policy: sales_insert_own

-- Void: Admin/Owner only, cannot void already-voided
CREATE POLICY "sales_void_admin_or_owner" ON sales
  FOR UPDATE TO authenticated
  USING (is_admin_or_owner() AND voided_at IS NULL)
  WITH CHECK (is_admin_or_owner());
```

### sale_items

```sql
-- Cashier sees own sale items; Admin/Owner see all
CREATE POLICY "sale_items_select_own" ON sale_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM sales s
      WHERE s.id = sale_id
        AND (s.cashier_id = auth.uid() OR is_admin_or_owner())
    )
  );
```

## 4. Trigger: Auto-log sale void

```sql
CREATE OR REPLACE FUNCTION trgfn_log_sale_void()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.voided_at IS NOT NULL AND OLD.voided_at IS NULL THEN
    INSERT INTO activity_logs (user_id, module, action, reference_table, reference_id, description)
    VALUES (NEW.voided_by, 'POS', 'VOID', 'sales', NEW.id,
            'Void invoice ' || NEW.invoice_number || ': ' || COALESCE(NEW.void_reason, ''));
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_sales_void_audit
  AFTER UPDATE OF voided_at ON sales
  FOR EACH ROW
  WHEN (NEW.voided_at IS NOT NULL AND OLD.voided_at IS NULL)
  EXECUTE FUNCTION trgfn_log_sale_void();
```

## 5. Schema Changes Summary

| Action | Object | Type |
|--------|--------|------|
| ADD | `sales.voided_at` | Column |
| ADD | `sales.voided_by` | Column |
| ADD | `sales.void_reason` | Column |
| DROP | `sales.tax` | Column (pindah ke Sprint Finance) |
| ADD | `sale_items.inventory_item_id` | Column |
| ADD | `invoice_sequences` | Table |
| ADD | `next_invoice_number()` | RPC Function |
| ADD | `checkout_pos()` | RPC Function |
| ADD | `void_sale()` | RPC Function |
| ADD | `trg_sales_void_audit` | Trigger |
| UPDATE | RLS policies for sales/sale_items | Security |
| ADD | Various indexes | Performance |
