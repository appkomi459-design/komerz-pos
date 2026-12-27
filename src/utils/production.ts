import { supabase } from '@/integrations/supabase/client';

export interface FormulaIngredient {
  id: string;
  name: string;
  qty: number;
  unit?: string;
}

export interface ProductFormulaData {
  yieldQty: number;
  ingredients: FormulaIngredient[];
  notes?: string;
}

export interface ProductionRunRecord {
  id: string;
  business_id: string;
  batch_code: string;
  branch_id?: string | null;
  branch_name?: string | null;
  product_id: string;
  product_name: string;
  batches_count: number;
  units_produced: number;
  total_cost: number;
  unit_cost: number;
  ingredients_used: FormulaIngredient[];
  notes?: string;
  created_by_id?: string | null;
  created_by_name?: string;
  created_at: string;
}

const FORMULA_BLOCK_REGEX = /\[PROD_FORMULA\]([\s\S]*?)\[\/PROD_FORMULA\]/;
const FORMULA_TAG_LEGACY_REGEX = /\[PROD_FORMULA:(\{.*\})\]/;
export const RAW_MATERIAL_TAG = '[RAW_MATERIAL]';

export function isRawMaterialProduct(p?: { description?: string | null } | null): boolean {
  if (!p?.description) return false;
  return p.description.includes(RAW_MATERIAL_TAG);
}

export function markAsRawMaterialDescription(description?: string | null): string {
  const base = (description || '').replace(RAW_MATERIAL_TAG, '').trim();
  return base ? `${base} ${RAW_MATERIAL_TAG}` : RAW_MATERIAL_TAG;
}

export function unmarkRawMaterialDescription(description?: string | null): string {
  if (!description) return '';
  return description.replace(RAW_MATERIAL_TAG, '').trim();
}

export function parseProductFormula(description?: string | null): ProductFormulaData | null {
  if (!description) return null;
  const m = description.match(FORMULA_BLOCK_REGEX) || description.match(FORMULA_TAG_LEGACY_REGEX);
  if (!m || !m[1]) return null;
  try {
    const parsed = JSON.parse(m[1]);
    if (!parsed || !Array.isArray(parsed.ingredients)) return null;
    const ingredients: FormulaIngredient[] = parsed.ingredients
      .filter((x: any) => x && typeof x.id === 'string' && typeof x.name === 'string')
      .map((x: any) => ({
        id: x.id,
        name: x.name,
        qty: Math.max(0.0001, Number(x.qty) || 1),
        unit: typeof x.unit === 'string' ? x.unit : undefined,
      }));
    if (ingredients.length === 0) return null;
    return {
      yieldQty: Math.max(0.01, Number(parsed.yieldQty) || 1),
      ingredients,
      notes: typeof parsed.notes === 'string' ? parsed.notes : undefined,
    };
  } catch {
    return null;
  }
}

export function stripFormulaTag(description?: string | null): string {
  if (!description) return '';
  return description
    .replace(FORMULA_BLOCK_REGEX, '')
    .replace(FORMULA_TAG_LEGACY_REGEX, '')
    .replace(RAW_MATERIAL_TAG, '')
    .trim();
}

export function composeDescriptionWithFormula(
  existingDescription: string | null | undefined,
  formula: ProductFormulaData | null,
): string {
  const cleanBase = stripFormulaTag(existingDescription);
  if (!formula || formula.ingredients.length === 0) {
    return cleanBase;
  }
  const cleanFormula: ProductFormulaData = {
    yieldQty: Math.max(0.01, Number(formula.yieldQty) || 1),
    ingredients: formula.ingredients.map((i) => ({
      id: i.id,
      name: i.name,
      qty: Math.max(0.0001, Number(i.qty) || 1),
      ...(i.unit ? { unit: i.unit } : {}),
    })),
    ...(formula.notes?.trim() ? { notes: formula.notes.trim() } : {}),
  };
  return `${cleanBase} [PROD_FORMULA]${JSON.stringify(cleanFormula)}[/PROD_FORMULA]`.trim();
}

export function loadProductionRuns(businessId: string): ProductionRunRecord[] {
  if (typeof window === 'undefined' || !businessId) return [];
  try {
    const raw = window.localStorage.getItem(`komerz_production_runs_${businessId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProductionRun(businessId: string, record: ProductionRunRecord): ProductionRunRecord[] {
  const existing = loadProductionRuns(businessId);
  const next = [record, ...existing].slice(0, 200);
  if (typeof window !== 'undefined' && businessId) {
    try {
      window.localStorage.setItem(`komerz_production_runs_${businessId}`, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export async function saveProductionRunCloud(
  record: ProductionRunRecord,
  userId?: string | null,
): Promise<void> {
  try {
    await supabase.from('audit_logs').insert({
      business_id: record.business_id,
      user_id: userId || null,
      action: 'PRODUCTION_RUN',
      entity: 'products',
      details: {
        id: record.id,
        batch_code: record.batch_code,
        branch_id: record.branch_id || null,
        branch_name: record.branch_name || 'Sucursal Principal',
        product_id: record.product_id,
        product_name: record.product_name,
        batches_count: record.batches_count,
        units_produced: record.units_produced,
        total_cost: record.total_cost,
        unit_cost: record.unit_cost,
        ingredients_used: record.ingredients_used,
        notes: record.notes || null,
        created_by_id: record.created_by_id || userId || null,
        created_by_name: record.created_by_name || 'Usuario',
      },
    });
  } catch (err) {
    console.warn('No se pudo guardar registro de producción en audit_logs:', err);
  }
}

export async function loadAllProductionRuns(businessId: string): Promise<ProductionRunRecord[]> {
  const localRuns = loadProductionRuns(businessId);
  try {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('id, business_id, details, created_at')
      .eq('business_id', businessId)
      .eq('action', 'PRODUCTION_RUN')
      .order('created_at', { ascending: false })
      .limit(200);

    if (error || !data) return localRuns;

    const cloudRuns: ProductionRunRecord[] = data
      .map((row: any) => {
        const d = row.details || {};
        if (!d.batch_code || !d.product_name) return null;
        return {
          id: d.id || row.id,
          business_id: row.business_id,
          batch_code: d.batch_code,
          branch_id: d.branch_id || null,
          branch_name: d.branch_name || 'Sucursal Principal',
          product_id: d.product_id || '',
          product_name: d.product_name,
          batches_count: Number(d.batches_count) || 1,
          units_produced: Number(d.units_produced) || 0,
          total_cost: Number(d.total_cost) || 0,
          unit_cost: Number(d.unit_cost) || 0,
          ingredients_used: Array.isArray(d.ingredients_used) ? d.ingredients_used : [],
          notes: d.notes || undefined,
          created_by_id: d.created_by_id || null,
          created_by_name: d.created_by_name || 'Usuario',
          created_at: row.created_at,
        } as ProductionRunRecord;
      })
      .filter((x): x is ProductionRunRecord => x !== null);

    const seen = new Set<string>();
    const merged: ProductionRunRecord[] = [];
    for (const r of [...cloudRuns, ...localRuns]) {
      const key = `${r.batch_code}-${r.product_id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(r);
    }
    return merged.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } catch {
    return localRuns;
  }
}
