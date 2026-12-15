-- Agregar columna description a public.products (idempotente)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS description TEXT;

NOTIFY pgrst, 'reload schema';
