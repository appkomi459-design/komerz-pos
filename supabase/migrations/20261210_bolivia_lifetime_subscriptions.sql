-- ============================================================
-- Migration: Support 'lifetime' billing cycle for Bolivia plans
-- ============================================================

-- 1. Ampliar CHECK en payment_proofs.billing_cycle para aceptar 'lifetime'
ALTER TABLE public.payment_proofs
  DROP CONSTRAINT IF EXISTS payment_proofs_billing_cycle_check;

ALTER TABLE public.payment_proofs
  ADD CONSTRAINT payment_proofs_billing_cycle_check
  CHECK (billing_cycle IN ('monthly', 'yearly', 'lifetime'));

-- 2. Actualizar RPC submit_payment_proof_and_activate para soportar 'lifetime' (100 años)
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
  v_period_end timestamptz;
  v_proof_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión para enviar un comprobante.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.business_members
    WHERE business_id = p_business_id
      AND user_id = v_user_id
  ) AND NOT public.check_is_super_admin(v_user_id) THEN
    RAISE EXCEPTION 'No tienes permisos sobre este negocio.';
  END IF;

  SELECT id INTO v_plan_id
  FROM public.plans
  WHERE code = p_plan_code
  LIMIT 1;

  IF v_plan_id IS NULL THEN
    RAISE EXCEPTION 'No se encontró el plan %', p_plan_code;
  END IF;

  IF p_billing_cycle = 'lifetime' THEN
    v_period_end := now() + interval '100 years';
  ELSIF p_billing_cycle = 'yearly' THEN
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
