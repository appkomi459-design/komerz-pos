export interface ParsedClothingVariants {
  sizes: string[];
  colors: string[];
  brands: string[];
  capacities: string[];
  model: string;
  cleanDescription: string;
}

const splitList = (raw: string): string[] =>
  raw
    .split(/[,/|]+/)
    .map((x) => x.trim())
    .filter(Boolean);

/**
 * Extrae tallas, colores y modelo/diseño desde la descripción del producto,
 * manteniendo compatibilidad con el formato anterior ("Talla: M · Color: Negro — ...").
 */
export function parseClothingVariants(description?: string | null): ParsedClothingVariants {
  const raw = (description || '').trim();
  if (!raw) {
    return { sizes: [], colors: [], brands: [], capacities: [], model: '', cleanDescription: '' };
  }

  const sepIdx = raw.indexOf(' — ');
  const header = sepIdx >= 0 ? raw.slice(0, sepIdx).trim() : raw;
  const tail = sepIdx >= 0 ? raw.slice(sepIdx + 3).trim() : '';

  const hasVariantPrefix = /(?:Tallas?|Colores?|Marcas?|Capacidades?|Modelo)\s*:/i.test(header);
  if (!hasVariantPrefix) {
    return { sizes: [], colors: [], brands: [], capacities: [], model: '', cleanDescription: raw };
  }

  let sizes: string[] = [];
  let colors: string[] = [];
  let brands: string[] = [];
  let capacities: string[] = [];
  let model = '';
  const extraParts: string[] = [];

  for (const part of header.split('·')) {
    const trimmed = part.trim();
    if (/^Tallas?\s*:/i.test(trimmed)) {
      sizes = splitList(trimmed.replace(/^Tallas?\s*:/i, ''));
    } else if (/^Colores?\s*:/i.test(trimmed)) {
      colors = splitList(trimmed.replace(/^Colores?\s*:/i, ''));
    } else if (/^Marcas?\s*:/i.test(trimmed)) {
      brands = splitList(trimmed.replace(/^Marcas?\s*:/i, ''));
    } else if (/^Capacidades?\s*:/i.test(trimmed)) {
      capacities = splitList(trimmed.replace(/^Capacidades?\s*:/i, ''));
    } else if (/^Modelo\s*:/i.test(trimmed)) {
      model = trimmed.replace(/^Modelo\s*:/i, '').trim();
    } else if (trimmed) {
      extraParts.push(trimmed);
    }
  }

  const cleanDescription = [extraParts.join(' · '), tail].filter(Boolean).join(' — ');
  return { sizes, colors, brands, capacities, model, cleanDescription };
}

export function composeClothingDescription(opts: {
  sizes?: string[];
  colors?: string[];
  brands?: string[];
  capacities?: string[];
  model?: string;
  description?: string;
}): string {
  const cleanSizes = (opts.sizes || []).map((s) => s.trim()).filter(Boolean);
  const cleanColors = (opts.colors || []).map((c) => c.trim()).filter(Boolean);
  const cleanBrands = (opts.brands || []).map((b) => b.trim()).filter(Boolean);
  const cleanCapacities = (opts.capacities || []).map((p) => p.trim()).filter(Boolean);
  const cleanModel = (opts.model || '').trim();
  const cleanDesc = (opts.description || '').trim();

  const meta = [
    cleanBrands.length > 0 ? `${cleanBrands.length > 1 ? 'Marcas' : 'Marca'}: ${cleanBrands.join(', ')}` : '',
    cleanCapacities.length > 0 ? `${cleanCapacities.length > 1 ? 'Capacidades' : 'Capacidad'}: ${cleanCapacities.join(', ')}` : '',
    cleanSizes.length > 0 ? `${cleanSizes.length > 1 ? 'Tallas' : 'Talla'}: ${cleanSizes.join(', ')}` : '',
    cleanColors.length > 0 ? `${cleanColors.length > 1 ? 'Colores' : 'Color'}: ${cleanColors.join(', ')}` : '',
    cleanModel ? `Modelo: ${cleanModel}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return [meta, cleanDesc].filter(Boolean).join(' — ');
}

const COLOR_HEX_MAP: Record<string, string> = {
  negro: '#111827',
  blanco: '#ffffff',
  azul: '#2563eb',
  'azul marino': '#1e3a8a',
  celeste: '#38bdf8',
  rojo: '#dc2626',
  vino: '#881337',
  burdeos: '#7f1d1d',
  gris: '#6b7280',
  plomo: '#64748b',
  beige: '#e7d5b8',
  crema: '#fef3c7',
  verde: '#16a34a',
  oliva: '#4d7c0f',
  rosa: '#ec4899',
  rosado: '#f472b6',
  fucsia: '#d946ef',
  café: '#78350f',
  cafe: '#78350f',
  marrón: '#7c2d12',
  marron: '#7c2d12',
  amarillo: '#eab308',
  naranja: '#f97316',
  morado: '#7c3aed',
  lila: '#c084fc',
  turquesa: '#14b8a6',
  dorado: '#d97706',
  plateado: '#94a3b8',
};

export function getColorSwatchHex(colorName: string): string {
  const key = colorName.trim().toLowerCase();
  if (COLOR_HEX_MAP[key]) return COLOR_HEX_MAP[key];
  for (const [k, hex] of Object.entries(COLOR_HEX_MAP)) {
    if (key.includes(k)) return hex;
  }
  return '#6366f1';
}

export function formatSelectedVariantLabel(
  color?: string,
  size?: string,
  model?: string,
  brand?: string,
  capacity?: string
): string {
  return [
    model ? `Modelo: ${model}` : '',
    brand ? `Marca: ${brand}` : '',
    capacity ? `Capacidad: ${capacity}` : '',
    color ? `Color: ${color}` : '',
    size ? `Talla: ${size}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
