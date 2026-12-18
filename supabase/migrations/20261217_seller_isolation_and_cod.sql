-- Aislamiento por vendedor en QR Catálogo, Pedidos WhatsApp y Contraentrega automática

ALTER TABLE public.catalog_orders
  ADD COLUMN IF NOT EXISTS seller_id TEXT;

CREATE INDEX IF NOT EXISTS idx_catalog_orders_business_seller
  ON public.catalog_orders (business_id, seller_id, created_at DESC);

ALTER TABLE public.business_members
  ADD COLUMN IF NOT EXISTS whatsapp_phone TEXT;

-- RPC público para obtener el WhatsApp propio de un vendedor en /c/:businessId/:sellerId
CREATE OR REPLACE FUNCTION public.get_public_seller_whatsapp(
  p_business_id UUID,
  p_seller_id TEXT
)
RETURNS TABLE (
  seller_name TEXT,
  whatsapp_phone TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(p.full_name, p.email, 'Vendedor')::TEXT AS seller_name,
    bm.whatsapp_phone::TEXT AS whatsapp_phone
  FROM public.business_members bm
  LEFT JOIN public.profiles p ON p.id = bm.user_id
  WHERE bm.business_id = p_business_id
    AND bm.user_id::TEXT = p_seller_id
    AND bm.is_active = true
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seller_whatsapp(UUID, TEXT) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
