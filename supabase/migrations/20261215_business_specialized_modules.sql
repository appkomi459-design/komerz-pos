-- Migración integral: Módulos especializados por tipo de negocio

-- 1. Nuevas columnas opcionales en public.products (Ferretería, Farmacia, Minimarket)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS m2_per_box NUMERIC(10,4),
  ADD COLUMN IF NOT EXISTS active_ingredient TEXT,
  ADD COLUMN IF NOT EXISTS batch_number TEXT,
  ADD COLUMN IF NOT EXISTS wholesale_min_qty NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS wholesale_price NUMERIC(12,2);

-- 2. Cotizaciones / Proformas (Ferretería / General)
CREATE TABLE IF NOT EXISTS public.quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    quote_number TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    customer_nit TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    discount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    valid_until DATE,
    status TEXT NOT NULL DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "quotes_policy" ON public.quotes;
CREATE POLICY "quotes_policy" ON public.quotes FOR ALL USING (
    public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid())
);

-- 3. Cuentas por Cobrar / Fiados (Ferretería / Minimarket / General)
CREATE TABLE IF NOT EXISTS public.credits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    sale_id UUID REFERENCES public.sales(id) ON DELETE SET NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    project_name TEXT,
    total_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    balance NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    due_date DATE,
    status TEXT NOT NULL DEFAULT 'open',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
ALTER TABLE public.credits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "credits_policy" ON public.credits;
CREATE POLICY "credits_policy" ON public.credits FOR ALL USING (
    public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid())
);

CREATE TABLE IF NOT EXISTS public.credit_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_id UUID NOT NULL REFERENCES public.credits(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    payment_method TEXT NOT NULL DEFAULT 'cash',
    notes TEXT,
    created_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
ALTER TABLE public.credit_payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "credit_payments_policy" ON public.credit_payments;
CREATE POLICY "credit_payments_policy" ON public.credit_payments FOR ALL USING (
    public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid())
);

-- 4. Pantalla de Cocina KDS (Restaurante)
CREATE TABLE IF NOT EXISTS public.kitchen_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    order_number TEXT NOT NULL,
    table_label TEXT NOT NULL,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
ALTER TABLE public.kitchen_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "kitchen_orders_policy" ON public.kitchen_orders;
CREATE POLICY "kitchen_orders_policy" ON public.kitchen_orders FOR ALL USING (
    public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid())
);

-- 5. Agenda de Tortas y Pedidos (Panadería / Pastelería)
CREATE TABLE IF NOT EXISTS public.bakery_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    order_number TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    cake_description TEXT NOT NULL,
    dedication TEXT,
    delivery_date DATE NOT NULL DEFAULT CURRENT_DATE,
    delivery_time TEXT,
    total_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    deposit_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    balance NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
ALTER TABLE public.bakery_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "bakery_orders_policy" ON public.bakery_orders;
CREATE POLICY "bakery_orders_policy" ON public.bakery_orders FOR ALL USING (
    public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid())
);

-- 6. Desposte y Producción (Carnicería)
CREATE TABLE IF NOT EXISTS public.butchery_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    batch_number TEXT NOT NULL,
    source_name TEXT NOT NULL,
    source_weight_kg NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    source_cost NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    cuts JSONB NOT NULL DEFAULT '[]'::jsonb,
    waste_kg NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_cuts_kg NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
ALTER TABLE public.butchery_batches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "butchery_batches_policy" ON public.butchery_batches;
CREATE POLICY "butchery_batches_policy" ON public.butchery_batches FOR ALL USING (
    public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid())
);

-- 7. Control de Envases Retornables (Licorería / Bebidas)
CREATE TABLE IF NOT EXISTS public.returnable_containers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    container_type TEXT NOT NULL,
    qty_out INTEGER NOT NULL DEFAULT 1,
    qty_returned INTEGER NOT NULL DEFAULT 0,
    deposit_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);
ALTER TABLE public.returnable_containers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "returnable_containers_policy" ON public.returnable_containers;
CREATE POLICY "returnable_containers_policy" ON public.returnable_containers FOR ALL USING (
    public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid())
);

NOTIFY pgrst, 'reload schema';
