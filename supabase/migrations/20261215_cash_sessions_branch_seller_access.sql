-- Control de Caja por Sucursal, Vendedor asignado y Permiso de acceso a Caja

ALTER TABLE public.business_members
  ADD COLUMN IF NOT EXISTS can_access_cash BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.cash_sessions
  ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL;

ALTER TABLE public.cash_sessions
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_cash_sessions_business_branch_user
  ON public.cash_sessions (business_id, branch_id, user_id, status);
