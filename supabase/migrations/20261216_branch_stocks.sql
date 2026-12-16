-- Stock independiente por sucursal para vendedores y Control Stock del propietario

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.branch_stocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  stock NUMERIC(12,2) NOT NULL DEFAULT 0,
  min_stock NUMERIC(12,2) NOT NULL DEFAULT 5,
  expiration_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (branch_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_branch_stocks_biz_branch ON public.branch_stocks(business_id, branch_id);
CREATE INDEX IF NOT EXISTS idx_branch_stocks_product ON public.branch_stocks(product_id);

ALTER TABLE public.branch_stocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "branch_stocks_select" ON public.branch_stocks;
CREATE POLICY "branch_stocks_select" ON public.branch_stocks
  FOR SELECT
  USING (public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid()));

DROP POLICY IF EXISTS "branch_stocks_insert" ON public.branch_stocks;
CREATE POLICY "branch_stocks_insert" ON public.branch_stocks
  FOR INSERT
  WITH CHECK (public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid()));

DROP POLICY IF EXISTS "branch_stocks_update" ON public.branch_stocks;
CREATE POLICY "branch_stocks_update" ON public.branch_stocks
  FOR UPDATE
  USING (public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid()));

DROP POLICY IF EXISTS "branch_stocks_delete" ON public.branch_stocks;
CREATE POLICY "branch_stocks_delete" ON public.branch_stocks
  FOR DELETE
  USING (public.check_is_super_admin(auth.uid()) OR public.user_belongs_to_business(business_id, auth.uid()));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'branch_stocks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.branch_stocks;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
