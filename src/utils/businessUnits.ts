export type NormalizedBusinessKind =
  | 'hardware'
  | 'restaurant'
  | 'pharmacy'
  | 'dermocosmetics'
  | 'electronics'
  | 'minimarket'
  | 'butchery'
  | 'bakery'
  | 'icecream'
  | 'clothing'
  | 'liquor'
  | 'general';

export interface BusinessUnitConfig {
  kind: NormalizedBusinessKind;
  label: string;
  units: string[];
  defaultUnit: string;
  namePlaceholder: string;
}

export function normalizeBusinessKind(raw?: string | null): NormalizedBusinessKind {
  const s = (raw || '').toLowerCase().trim();
  if (s === 'hardware' || s.includes('ferreter') || s.includes('construc')) return 'hardware';
  if (s === 'restaurant' || s.includes('restaur') || s.includes('caf') || s.includes('comida') || s.includes('food')) return 'restaurant';
  if (s === 'dermocosmetics' || s.includes('dermo') || s.includes('cosmet') || s.includes('belleza') || s.includes('skincare') || s.includes('estet')) return 'dermocosmetics';
  if (s === 'electronics' || s.includes('tecnolog') || s.includes('celular') || s.includes('comput') || s.includes('cargador') || s.includes('electr') || s.includes('informatic')) return 'electronics';
  if (s === 'pharmacy' || s.includes('farmac') || s.includes('botica') || s.includes('droguer') || s.includes('salud')) return 'pharmacy';
  if (s === 'butchery' || s.includes('carnic') || s.includes('carnis') || s.includes('frigorif')) return 'butchery';
  if (s === 'bakery' || s.includes('panad') || s.includes('pastel')) return 'bakery';
  if (s === 'icecream' || s.includes('helad') || s.includes('postre') || s.includes('gelat')) return 'icecream';
  if (s === 'clothing' || s === 'shoes' || s.includes('ropa') || s.includes('boutique') || s.includes('calzado') || s.includes('zapat') || s.includes('moda')) return 'clothing';
  if (s === 'liquor' || s.includes('licor') || s.includes('bebida')) return 'liquor';
  if (s === 'minimarket' || s.includes('mini') || s.includes('tienda') || s.includes('abarrote') || s.includes('super')) return 'minimarket';
  return 'general';
}

export function getBusinessUnitConfig(businessType?: string | null): BusinessUnitConfig {
  const kind = normalizeBusinessKind(businessType);
  switch (kind) {
    case 'hardware':
      return {
        kind,
        label: 'Ferretería / Construcción',
        units: ['Pieza / UND', 'Metros (m)', 'Kilos (kg)', 'Bolsa / Saco', 'Caja', 'm²', 'Litro', 'Rollo'],
        defaultUnit: 'Pieza / UND',
        namePlaceholder: 'ej. Cerámica 60x60 Beige / Cemento 50kg',
      };
    case 'clothing':
      return {
        kind,
        label: 'Tienda de Ropa & Calzado',
        units: ['Prenda', 'Par', 'Unidad', 'Caja', 'Docena'],
        defaultUnit: 'Prenda',
        namePlaceholder: 'ej. Polera Oversize / Jean Clásico',
      };
    case 'pharmacy':
      return {
        kind,
        label: 'Farmacia / Droguería',
        units: ['Caja', 'Blíster', 'Unidad', 'Frasco', 'Sobre', 'ml'],
        defaultUnit: 'Caja',
        namePlaceholder: 'ej. Paracetamol 500mg / Jarabe Tos',
      };
    case 'dermocosmetics':
      return {
        kind,
        label: 'Dermocosmética / Belleza',
        units: ['Frasco', 'Unidad', 'Tubo', 'Caja', 'ml', 'Pack'],
        defaultUnit: 'Frasco',
        namePlaceholder: 'ej. Sérum Vitamina C 30ml / Protector Solar FPS 50+',
      };
    case 'electronics':
      return {
        kind,
        label: 'Tecnología / Celulares y Computación',
        units: ['Unidad', 'Caja', 'Pack', 'Par', 'Metro', 'Pieza / UND'],
        defaultUnit: 'Unidad',
        namePlaceholder: 'ej. Cargador Rápido USB-C 20W / Mouse Inalámbrico',
      };
    case 'butchery':
      return {
        kind,
        label: 'Carnicería / Frigorífico',
        units: ['Kg', 'Gramo (g)', 'Unidad', 'Paquete', 'Bandeja'],
        defaultUnit: 'Kg',
        namePlaceholder: 'ej. Punta de S / Chorizo Parrillero',
      };
    case 'bakery':
      return {
        kind,
        label: 'Panadería / Pastelería',
        units: ['Pieza / UND', 'Kg', 'Docena', 'Caja', 'Porción'],
        defaultUnit: 'Pieza / UND',
        namePlaceholder: 'ej. Pan Marraqueta / Torta 3 Leches',
      };
    case 'icecream':
      return {
        kind,
        label: 'Heladería / Postres',
        units: ['Cono Simple', 'Cono Doble', 'Vaso Mediano', 'Pote ¼ kg', 'Pote ½ kg', 'Pote 1 kg', 'Unidad'],
        defaultUnit: 'Unidad',
        namePlaceholder: 'ej. Helado Artesanal Chocolate',
      };
    case 'restaurant':
      return {
        kind,
        label: 'Restaurante / Cafetería',
        units: ['Porción', 'Plato', 'Vaso', 'Botella', 'Combo', 'Unidad'],
        defaultUnit: 'Porción',
        namePlaceholder: 'ej. Pollo a la Brasa / Jugo Natural',
      };
    case 'liquor':
      return {
        kind,
        label: 'Licorería / Bebidas',
        units: ['Botella', 'Lata', 'Six-Pack', 'Caja', 'Unidad'],
        defaultUnit: 'Botella',
        namePlaceholder: 'ej. Cerveza Paceña / Fernet Branca',
      };
    case 'minimarket':
      return {
        kind,
        label: 'Minimarket / Tienda',
        units: ['Unidad', 'Kg', 'Litro', 'Paquete', 'Caja', 'Botella', 'Docena'],
        defaultUnit: 'Unidad',
        namePlaceholder: 'ej. Arroz Grano de Oro 1kg / Coca-Cola 2L',
      };
    default:
      return {
        kind,
        label: 'Comercio General',
        units: ['Unidad', 'Caja', 'Paquete', 'Kg', 'Litro', 'Metro', 'm²', 'Docena'],
        defaultUnit: 'Unidad',
        namePlaceholder: 'ej. Nombre del producto o artículo',
      };
  }
}

export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44'] as const;
export const CLOTHING_COLORS = ['Negro', 'Blanco', 'Azul', 'Rojo', 'Beige', 'Gris', 'Verde'] as const;

export interface SpecializedModuleVisibility {
  kind: NormalizedBusinessKind;
  quotes: boolean;
  credits: boolean;
  kitchen: boolean;
  bakeryOrders: boolean;
  butchery: boolean;
  containers: boolean;
  production: boolean;
}

export function getSpecializedModulesForBusiness(businessType?: string | null): SpecializedModuleVisibility {
  const kind = normalizeBusinessKind(businessType);
  return {
    kind,
    quotes: kind === 'hardware' || kind === 'electronics' || kind === 'general',
    credits: kind === 'hardware' || kind === 'electronics' || kind === 'minimarket' || kind === 'liquor' || kind === 'general',
    kitchen: kind === 'restaurant' || kind === 'icecream' || kind === 'bakery',
    bakeryOrders: kind === 'bakery',
    butchery: kind === 'butchery',
    containers: false,
    production:
      kind === 'bakery' ||
      kind === 'restaurant' ||
      kind === 'icecream' ||
      kind === 'butchery' ||
      kind === 'dermocosmetics' ||
      kind === 'pharmacy' ||
      kind === 'general',
  };
}

export function getCustomUnits(businessId?: string | null, kind?: NormalizedBusinessKind): string[] {
  if (typeof window === 'undefined' || !businessId) return [];
  try {
    const key = `komerz_custom_units_${businessId}_${kind || 'general'}`;
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string' && x.trim()) : [];
  } catch {
    return [];
  }
}

export function saveCustomUnit(businessId: string, kind: NormalizedBusinessKind, unitName: string): string[] {
  const clean = unitName.trim();
  if (!clean || typeof window === 'undefined' || !businessId) return getCustomUnits(businessId, kind);
  const existing = getCustomUnits(businessId, kind);
  if (existing.some((u) => u.toLowerCase() === clean.toLowerCase())) return existing;
  const next = [...existing, clean];
  try {
    window.localStorage.setItem(`komerz_custom_units_${businessId}_${kind}`, JSON.stringify(next));
  } catch {}
  return next;
}

function getCustomList(storageKey: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string' && x.trim()) : [];
  } catch {
    return [];
  }
}

function saveCustomListItem(storageKey: string, value: string): string[] {
  const clean = value.trim();
  if (!clean || typeof window === 'undefined') return getCustomList(storageKey);
  const existing = getCustomList(storageKey);
  if (existing.some((u) => u.toLowerCase() === clean.toLowerCase())) return existing;
  const next = [...existing, clean];
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {}
  return next;
}

export function getCustomSizes(businessId?: string | null): string[] {
  return businessId ? getCustomList(`komerz_custom_sizes_${businessId}`) : [];
}

export function saveCustomSize(businessId: string, size: string): string[] {
  return saveCustomListItem(`komerz_custom_sizes_${businessId}`, size);
}

export function getCustomColors(businessId?: string | null): string[] {
  return businessId ? getCustomList(`komerz_custom_colors_${businessId}`) : [];
}

export function saveCustomColor(businessId: string, color: string): string[] {
  return saveCustomListItem(`komerz_custom_colors_${businessId}`, color);
}
