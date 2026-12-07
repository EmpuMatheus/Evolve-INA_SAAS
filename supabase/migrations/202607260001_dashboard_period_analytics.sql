-- ============================================
-- Dashboard period analytics (month/year filter)
-- Single aggregation RPC, no new tables.
-- SECURITY INVOKER so RLS policies still apply per role.
-- ============================================

CREATE OR REPLACE FUNCTION public.get_dashboard_period(
  p_start TIMESTAMPTZ,
  p_end TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH sales_in_period AS (
    SELECT id, transaction_date, grand_total, discount
    FROM public.sales
    WHERE voided_at IS NULL
      AND deleted_at IS NULL
      AND transaction_date >= p_start
      AND transaction_date < p_end
  ),
  days AS (
    SELECT generate_series(
      (p_start AT TIME ZONE 'Asia/Jakarta')::date::timestamp,
      ((p_end - INTERVAL '1 day') AT TIME ZONE 'Asia/Jakarta')::date::timestamp,
      INTERVAL '1 day'
    )::date AS day
  ),
  daily_sales AS (
    SELECT (transaction_date AT TIME ZONE 'Asia/Jakarta')::date AS day,
           SUM(grand_total) AS total
    FROM sales_in_period
    GROUP BY 1
  ),
  trend AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'date', to_char(d.day, 'YYYY-MM-DD'),
          'total', COALESCE(ds.total, 0)
        ) ORDER BY d.day
      ), '[]'::jsonb
    ) AS data
    FROM days d
    LEFT JOIN daily_sales ds ON ds.day = d.day
  ),
  period_tx AS (
    SELECT it.transaction_type, it.qty_change,
           (it.created_at AT TIME ZONE 'Asia/Jakarta')::date AS day
    FROM public.inventory_transactions it
    WHERE it.deleted_at IS NULL
      AND it.created_at >= p_start
      AND it.created_at < p_end
      AND NOT (
        it.transaction_type::text = 'SALE'
        AND it.reference_type = 'SALE'
        AND EXISTS (
          SELECT 1 FROM public.sales s
          WHERE s.id = it.reference_id
            AND (s.voided_at IS NOT NULL OR s.deleted_at IS NOT NULL)
        )
      )
  ),
  daily_movement AS (
    SELECT day,
      COALESCE(SUM(ABS(qty_change)) FILTER (
        WHERE transaction_type::text IN ('STOCK_IN', 'OPENING', 'PURCHASE')
      ), 0) AS stock_in,
      COALESCE(SUM(ABS(qty_change)) FILTER (
        WHERE transaction_type::text IN ('SALE', 'STOCK_OUT')
      ), 0) AS stock_out,
      COALESCE(SUM(ABS(qty_change)) FILTER (
        WHERE transaction_type::text IN ('ADJUSTMENT', 'STOCK_OPNAME', 'RETURN', 'TRANSFER')
      ), 0) AS adjustment
    FROM period_tx
    GROUP BY day
  ),
  movement AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'date', to_char(d.day, 'YYYY-MM-DD'),
          'stockIn', COALESCE(dm.stock_in, 0),
          'stockOut', COALESCE(dm.stock_out, 0),
          'adjustment', COALESCE(dm.adjustment, 0)
        ) ORDER BY d.day
      ), '[]'::jsonb
    ) AS data
    FROM days d
    LEFT JOIN daily_movement dm ON dm.day = d.day
  ),
  totals AS (
    SELECT
      COALESCE(SUM(grand_total), 0) AS revenue,
      COALESCE(SUM(discount), 0) AS discount,
      COUNT(*) AS tx_count
    FROM sales_in_period
  ),
  best_selling AS (
    SELECT v.id AS variant_id, p.name AS product_name, v.sku,
           SUM(si.qty) AS qty, SUM(si.subtotal) AS revenue
    FROM public.sale_items si
    JOIN sales_in_period s ON s.id = si.sale_id
    JOIN public.product_variants v ON v.id = si.variant_id
    JOIN public.products p ON p.id = v.product_id
    WHERE si.deleted_at IS NULL
    GROUP BY v.id, p.name, v.sku
    ORDER BY qty DESC, revenue DESC
    LIMIT 5
  ),
  best_selling_json AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'variantId', variant_id,
          'productName', product_name,
          'sku', sku,
          'qty', qty,
          'revenue', revenue
        ) ORDER BY qty DESC, revenue DESC
      ), '[]'::jsonb
    ) AS data
    FROM best_selling
  ),
  payment_summary AS (
    SELECT pay.payment_method::text AS method,
           SUM(pay.payment_amount) AS amount,
           COUNT(*) AS count
    FROM public.payments pay
    JOIN sales_in_period s ON s.id = pay.sale_id
    WHERE pay.deleted_at IS NULL
    GROUP BY pay.payment_method
  ),
  payment_summary_json AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object('method', method, 'amount', amount, 'count', count)
        ORDER BY amount DESC
      ), '[]'::jsonb
    ) AS data
    FROM payment_summary
  )
  SELECT jsonb_build_object(
    'totalRevenue', t.revenue,
    'totalDiscount', t.discount,
    'totalTransactions', t.tx_count,
    'averageTransactionValue',
      CASE WHEN t.tx_count > 0 THEN ROUND(t.revenue / t.tx_count, 2) ELSE 0 END,
    'trend', tr.data,
    'stockMovement', mv.data,
    'bestSelling', bs.data,
    'paymentMethods', pm.data
  )
  FROM totals t, trend tr, movement mv, best_selling_json bs, payment_summary_json pm;
$$;

REVOKE EXECUTE ON FUNCTION public.get_dashboard_period(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_period(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;
