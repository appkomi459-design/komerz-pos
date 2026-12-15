-- Migración: Tabla de Envíos y Despachos (Deliveries) por tipo de negocio
CREATE TABLE IF NOT EXISTS public.deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
    sale_id UUID REFERENCES public.sales(id) ON DELETE SET NULL,
    order_id UUID,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    delivery_number TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    delivery_address TEXT NOT NULL,
    transport_type TEXT NOT NULL,
    driver_name TEXT,
    vehicle_plate TEXT,
    items_summary TEXT,
    shipping_cost NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    order_total NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    payment_status TEXT NOT NULL DEFAULT 'paid',
    status TEXT NOT NULL DEFAULT 'pending',
    scheduled_date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    dispatched_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_deliveries_business_status
  ON public.deliveries (business_id, status, scheduled_date DESC);

ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "deliveries_policy" ON public.deliveries;
CREATE POLICY "deliveries_policy" ON public.deliveries
FOR ALL USING (
    public.check_is_super_admin(auth.uid())
    OR public.user_belongs_to_business(business_id, auth.uid())
);

NOTIFY pgrst, 'reload schema';
