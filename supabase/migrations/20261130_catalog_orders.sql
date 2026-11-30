-- Tabla de pedidos recibidos desde el Catálogo Público / WhatsApp
CREATE TABLE IF NOT EXISTS public.catalog_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  order_number text NOT NULL,
  customer_name text NOT NULL,
  customer_phone text,
  customer_note text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total numeric NOT NULL DEFAULT 0,
  currency text DEFAULT 'BOB',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'paid', 'cancelled')),
  payment_method text,
  sale_id uuid REFERENCES public.sales(id) ON DELETE SET NULL,
  handled_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  handled_by_name text,
  confirmed_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_catalog_orders_business_created
  ON public.catalog_orders (business_id, created_at DESC);

ALTER TABLE public.catalog_orders ENABLE ROW LEVEL SECURITY;

-- Cualquier visitante del catálogo público puede registrar su pedido
DROP POLICY IF EXISTS "catalog_orders_public_insert" ON public.catalog_orders;
CREATE POLICY "catalog_orders_public_insert"
  ON public.catalog_orders FOR INSERT
  WITH CHECK (business_id IS NOT NULL AND total >= 0);

-- Solo dueño o miembros (vendedores/cajeros) del negocio pueden ver sus pedidos
DROP POLICY IF EXISTS "catalog_orders_business_select" ON public.catalog_orders;
CREATE POLICY "catalog_orders_business_select"
  ON public.catalog_orders FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = catalog_orders.business_id AND b.owner_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.business_members bm
      WHERE bm.business_id = catalog_orders.business_id AND bm.user_id = auth.uid()
    )
  );

-- Solo dueño o miembros (vendedores/cajeros) del negocio pueden actualizar estado/cobro
DROP POLICY IF EXISTS "catalog_orders_business_update" ON public.catalog_orders;
CREATE POLICY "catalog_orders_business_update"
  ON public.catalog_orders FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = catalog_orders.business_id AND b.owner_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.business_members bm
      WHERE bm.business_id = catalog_orders.business_id AND bm.user_id = auth.uid()
    )
  );

-- Habilitar Realtime para que aparezcan al instante en Admin y Vendedor
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.catalog_orders;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
