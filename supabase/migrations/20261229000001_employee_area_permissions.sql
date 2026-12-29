-- Migration: 20261229000001_employee_area_permissions.sql
-- Permisos granulares por empleado (Ventas, Caja, Producción y Combos/Promociones)

ALTER TABLE public.business_members
  ADD COLUMN IF NOT EXISTS can_access_cash BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS can_access_sales BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS can_access_production BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS can_manage_promotions BOOLEAN NOT NULL DEFAULT FALSE;
