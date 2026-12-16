-- Habilitar acceso público en tiempo real para Pantalla de Cocina (KDS) y Pantalla de Turnos / Clientes (sin registro)

DROP POLICY IF EXISTS "kitchen_orders_public_read" ON public.kitchen_orders;
CREATE POLICY "kitchen_orders_public_read" ON public.kitchen_orders
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "kitchen_orders_public_update" ON public.kitchen_orders;
CREATE POLICY "kitchen_orders_public_update" ON public.kitchen_orders
  FOR UPDATE
  USING (true)
  WITH CHECK (status IN ('pending', 'preparing', 'ready', 'delivered'));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'kitchen_orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.kitchen_orders;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
