-- Función RPC pública para consultar una factura digital por su número (sin exponer la tabla sales)
CREATE OR REPLACE FUNCTION public.get_public_invoice(p_invoice_number text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  IF p_invoice_number IS NULL OR length(trim(p_invoice_number)) = 0 THEN
    RETURN NULL;
  END IF;

  SELECT jsonb_build_object(
    'id', s.id,
    'invoice_number', s.invoice_number,
    'created_at', s.created_at,
    'subtotal', s.subtotal,
    'tax', s.tax,
    'total', s.total,
    'payment_method', s.payment_method,
    'status', s.status,
    'customer_name', COALESCE(c.name, 'Consumidor Final'),
    'customer_nit', COALESCE(c.identification, 'S/N'),
    'business', jsonb_build_object(
      'name', b.name,
      'logo_url', b.logo_url,
      'address', b.address,
      'city', b.city,
      'phone', b.phone,
      'currency', b.currency
    ),
    'receipt_footer', bs.receipt_footer,
    'items', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'quantity', si.quantity,
            'unit_price', si.unit_price,
            'total_price', si.total_price,
            'product', jsonb_build_object(
              'name', COALESCE(p.name, 'Producto'),
              'sku', p.sku
            )
          )
        )
        FROM public.sale_items si
        LEFT JOIN public.products p ON p.id = si.product_id
        WHERE si.sale_id = s.id
      ),
      '[]'::jsonb
    )
  )
  INTO v_result
  FROM public.sales s
  LEFT JOIN public.customers c ON c.id = s.customer_id
  LEFT JOIN public.businesses b ON b.id = s.business_id
  LEFT JOIN public.business_settings bs ON bs.business_id = s.business_id
  WHERE s.invoice_number = trim(p_invoice_number)
  ORDER BY s.created_at DESC
  LIMIT 1;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_invoice(text) TO anon, authenticated;
