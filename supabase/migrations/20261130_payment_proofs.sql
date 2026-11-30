-- Tabla de comprobantes de pago enviados por los clientes
CREATE TABLE IF NOT EXISTS public.payment_proofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  business_name text NOT NULL,
  user_email text,
  plan_code text NOT NULL CHECK (plan_code IN ('pro', 'enterprise')),
  plan_name text NOT NULL,
  billing_cycle text NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
  payment_method text NOT NULL CHECK (payment_method IN ('hotmart', 'binance', 'qr')),
  amount_usd numeric NOT NULL,
  amount_bob numeric,
  proof_data_url text NOT NULL,
  proof_filename text,
  status text NOT NULL DEFAULT 'auto_activated' CHECK (status IN ('auto_activated', 'approved', 'rejected')),
  rejection_reason text,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_proofs_status_created ON public.payment_proofs(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_proofs_business ON public.payment_proofs(business_id);

ALTER TABLE public.payment_proofs ENABLE ROW LEVEL SECURITY;

-- Los usuarios ven sus propios comprobantes y el superadmin ve todos
DROP POLICY IF EXISTS "payment_proofs_select_own_or_admin" ON public.payment_proofs;
CREATE POLICY "payment_proofs_select_own_or_admin"
  ON public.payment_proofs FOR SELECT
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'superadmin'
    )
  );

-- Usuarios autenticados pueden registrar sus propios comprobantes
DROP POLICY IF EXISTS "payment_proofs_insert_own" ON public.payment_proofs;
CREATE POLICY "payment_proofs_insert_own"
  ON public.payment_proofs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Solo superadmin puede actualizar estado de revisión
DROP POLICY IF EXISTS "payment_proofs_update_admin" ON public.payment_proofs;
CREATE POLICY "payment_proofs_update_admin"
  ON public.payment_proofs FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'superadmin'
    )
  );

-- RPC: guarda comprobante y activa la suscripción automáticamente
CREATE OR REPLACE FUNCTION public.submit_payment_proof_and_activate(
  p_business_id uuid,
  p_business_name text,
  p_user_email text,
  p_plan_code text,
  p_plan_name text,
  p_billing_cycle text,
  p_payment_method text,
  p_amount_usd numeric,
  p_amount_bob numeric,
  p_proof_data_url text,
  p_proof_filename text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_plan_id uuid;
  v_proof_id uuid;
  v_period_end timestamptz;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado';
  END IF;

  -- Verificar que el usuario pertenezca al negocio o sea dueño
  IF NOT EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = p_business_id AND b.owner_id = v_user_id
  ) AND NOT EXISTS (
    SELECT 1 FROM public.business_members bm
    WHERE bm.business_id = p_business_id AND bm.user_id = v_user_id AND bm.is_active = true
  ) THEN
    RAISE EXCEPTION 'No tienes permisos sobre este negocio';
  END IF;

  SELECT id INTO v_plan_id
  FROM public.plans
  WHERE code = p_plan_code
  LIMIT 1;

  IF v_plan_id IS NULL THEN
    RAISE EXCEPTION 'No se encontró el plan %', p_plan_code;
  END IF;

  IF p_billing_cycle = 'yearly' THEN
    v_period_end := now() + interval '12 months';
  ELSE
    v_period_end := now() + interval '1 month';
  END IF;

  INSERT INTO public.payment_proofs (
    business_id, user_id, business_name, user_email,
    plan_code, plan_name, billing_cycle, payment_method,
    amount_usd, amount_bob, proof_data_url, proof_filename, status
  )
  VALUES (
    p_business_id, v_user_id, p_business_name, p_user_email,
    p_plan_code, p_plan_name, p_billing_cycle, p_payment_method,
    p_amount_usd, p_amount_bob, p_proof_data_url, p_proof_filename, 'auto_activated'
  )
  RETURNING id INTO v_proof_id;

  IF EXISTS (SELECT 1 FROM public.subscriptions WHERE business_id = p_business_id) THEN
    UPDATE public.subscriptions
    SET
      plan_id = v_plan_id,
      status = 'active',
      current_period_start = now(),
      current_period_end = v_period_end,
      updated_at = now()
    WHERE business_id = p_business_id;
  ELSE
    INSERT INTO public.subscriptions (
      business_id, plan_id, status, current_period_start, current_period_end
    )
    VALUES (
      p_business_id, v_plan_id, 'active', now(), v_period_end
    );
  END IF;

  RETURN v_proof_id;
END;
$$;

-- RPC: Super Admin aprueba ("que siga") o rechaza ("cancelar suscripción")
CREATE OR REPLACE FUNCTION public.review_payment_proof(
  p_proof_id uuid,
  p_action text,
  p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid := auth.uid();
  v_business_id uuid;
  v_free_plan_id uuid;
BEGIN
  IF v_admin_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = v_admin_id AND role = 'superadmin'
  ) THEN
    RAISE EXCEPTION 'Solo el Super Admin puede revisar comprobantes';
  END IF;

  SELECT business_id INTO v_business_id
  FROM public.payment_proofs
  WHERE id = p_proof_id;

  IF v_business_id IS NULL THEN
    RAISE EXCEPTION 'Comprobante no encontrado';
  END IF;

  IF p_action = 'approve' THEN
    UPDATE public.payment_proofs
    SET
      status = 'approved',
      rejection_reason = NULL,
      reviewed_by = v_admin_id,
      reviewed_at = now()
    WHERE id = p_proof_id;

  ELSIF p_action = 'reject' THEN
    UPDATE public.payment_proofs
    SET
      status = 'rejected',
      rejection_reason = COALESCE(NULLIF(trim(p_reason), ''), 'Comprobante inválido o no verificado'),
      reviewed_by = v_admin_id,
      reviewed_at = now()
    WHERE id = p_proof_id;

    SELECT id INTO v_free_plan_id FROM public.plans WHERE code = 'free' LIMIT 1;

    UPDATE public.subscriptions
    SET
      plan_id = COALESCE(v_free_plan_id, plan_id),
      status = 'cancelled',
      current_period_end = now() - interval '1 minute',
      updated_at = now()
    WHERE business_id = v_business_id;
  ELSE
    RAISE EXCEPTION 'Acción inválida: %', p_action;
  END IF;
END;
$$;
