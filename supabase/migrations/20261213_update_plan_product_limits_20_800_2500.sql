-- Actualizar límites de productos en la tabla public.plans:
--   Gratis / Prueba (free):     20 productos
--   Profesional (pro):          800 productos
--   Empresarial (enterprise):   2,500 productos

UPDATE public.plans
SET
  max_products = 20,
  features = '["1 Sucursal", "Hasta 2 usuarios", "20 Productos", "Punto de Venta", "Reportes Básicos"]'::jsonb
WHERE code = 'free';

UPDATE public.plans
SET
  max_products = 800,
  features = '["3 Sucursales", "Hasta 5 usuarios", "800 Productos", "QR Catálogo público", "Escáner código de barras", "Control avanzado de inventario", "Soporte prioritario"]'::jsonb
WHERE code = 'pro';

UPDATE public.plans
SET
  max_products = 2500,
  features = '["10 Sucursales", "Hasta 20 usuarios", "2,500 Productos", "QR Catálogo público", "Escáner código de barras", "Auditoría completa", "API de integración", "Soporte dedicado 24/7"]'::jsonb
WHERE code = 'enterprise';
