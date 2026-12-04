-- Agregar fecha de vencimiento opcional a products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS expiration_date DATE;
