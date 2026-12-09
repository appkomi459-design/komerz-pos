-- ============================================================
-- Migration: Update plan product limits
--   Gratis / Prueba (free):       100 productos
--   Profesional (pro):          1,500 productos
--   Empresarial (enterprise):   5,000 productos
-- ============================================================

UPDATE public.plans
SET max_products = 100
WHERE code = 'free';

UPDATE public.plans
SET
  max_products = 1500,
  features = '["3 Sucursales", "Hasta 5 usuarios", "1,500 Productos", "QR Catálogo público", "Escáner código de barras", "Control avanzado de inventario", "Soporte prioritario"]'::jsonb
WHERE code = 'pro';

UPDATE public.plans
SET
  max_products = 5000,
  features = '["10 Sucursales", "Hasta 20 usuarios", "5,000 Productos", "QR Catálogo público", "Escáner código de barras", "Auditoría completa", "API de integración", "Soporte dedicado 24/7"]'::jsonb
WHERE code = 'enterprise';
