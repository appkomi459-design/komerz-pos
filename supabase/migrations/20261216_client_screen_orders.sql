-- Tabla y columnas para Órdenes desde Pantalla Cliente / QR de Mesa o Mostrador

CREATE TABLE IF NOT EXISTS public.client_screen_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    seller_id TEXT NOT NULL,
    order_ref TEXT NOT NULL,
    customer_name TEXT NOT NULL DEFAULT 'Consumidor Final',
    order_mode TEXT NOT NULL DEFAULT 'takeaway',
    table_label TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    total NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.client_screen_orders
  ADD COLUMN IF NOT EXISTS order_mode TEXT NOT NULL DEFAULT 'takeaway',
  ADD COLUMN IF NOT EXISTS table_label TEXT;

ALTER TABLE public.client_screen_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "client_screen_orders_public_insert" ON public.client_screen_orders;
CREATE POLICY "client_screen_orders_public_insert" ON public.client_screen_orders
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "client_screen_orders_public_read" ON public.client_screen_orders;
CREATE POLICY "client_screen_orders_public_read" ON public.client_screen_orders
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "client_screen_orders_auth_update" ON public.client_screen_orders;
CREATE POLICY "client_screen_orders_auth_update" ON public.client_screen_orders
  FOR UPDATE
  USING (public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid()));

DROP POLICY IF EXISTS "client_screen_orders_auth_delete" ON public.client_screen_orders;
CREATE POLICY "client_screen_orders_auth_delete" ON public.client_screen_orders
  FOR DELETE
  USING (public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid()));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'client_screen_orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.client_screen_orders;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
