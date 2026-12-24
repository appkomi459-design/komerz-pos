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
  product_id: string;
  product_name: string;
  batches_count: number;
  units_produced: number;
  total_cost: number;
  unit_cost: number;
  ingredients_used: FormulaIngredient[];
  notes?: string;
  created_by_name?: string;
  created_at: string;
}

const FORMULA_BLOCK_REGEX = /\[PROD_FORMULA\]([\s\S]*?)\[\/PROD_FORMULA\]/;
const FORMULA_TAG_LEGACY_REGEX = /\[PROD_FORMULA:(\{.*\})\]/;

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
