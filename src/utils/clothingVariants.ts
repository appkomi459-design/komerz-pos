import type { NormalizedBusinessKind } from './businessUnits';

export interface VariantGroupDef {
  key: string;
  label: string;
  customerLabel: string;
  cardLabel: string;
  prefixSingular: string;
  prefixPlural: string;
  matchRegex: RegExp;
  presets: string[];
  placeholder: string;
  isColorSwatch?: boolean;
  activeBtnClass: string;
}

export interface RubroVariantTheme {
  title: string;
  boxClass: string;
  titleClass: string;
  badgeClass: string;
  inputClass: string;
  showModel?: boolean;
  modelPlaceholder?: string;
  groups: VariantGroupDef[];
}

export const ALL_VARIANT_GROUPS: VariantGroupDef[] = [
  {
    key: 'brands',
    label: 'Marca / Compatibilidad',
    customerLabel: 'Elige Marca / Compatibilidad',
    cardLabel: 'Marca',
    prefixSingular: 'Marca',
    prefixPlural: 'Marcas',
    matchRegex: /^Marcas?\s*:/i,
    presets: ['Apple', 'Samsung', 'Xiaomi', 'Motorola', 'HP', 'Lenovo', 'Dell', 'Asus', 'Acer', 'Universal'],
    placeholder: 'Ej. Huawei, Anker, Logitech...',
    activeBtnClass: 'bg-blue-600 text-white border-blue-700 shadow-xs ring-2 ring-blue-300 dark:ring-blue-700',
  },
  {
    key: 'capacities',
    label: 'Capacidad / Potencia / Puerto',
    customerLabel: 'Elige Capacidad / Puerto',
    cardLabel: 'Cap.',
    prefixSingular: 'Capacidad',
    prefixPlural: 'Capacidades',
    matchRegex: /^Capacidad(?:es)?\s*:/i,
    presets: ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB', '8 GB RAM', '16 GB RAM', '20W', '33W', '65W', 'USB-C', 'Lightning'],
    placeholder: 'Ej. 2 TB, Core i7, 100W...',
    activeBtnClass: 'bg-indigo-600 text-white border-indigo-700 shadow-xs ring-2 ring-indigo-300 dark:ring-indigo-700',
  },
  {
    key: 'sizes',
    label: 'Tallas Disponibles',
    customerLabel: 'Elige tu Talla',
    cardLabel: 'Tallas',
    prefixSingular: 'Talla',
    prefixPlural: 'Tallas',
    matchRegex: /^Tallas?\s*:/i,
    presets: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44'],
    placeholder: 'Ej. 34, 45, Única...',
    activeBtnClass: 'bg-purple-600 text-white border-purple-700 shadow-xs ring-2 ring-purple-300 dark:ring-purple-700',
  },
  {
    key: 'portions',
    label: 'Tamaño / Porción',
    customerLabel: 'Elige Tamaño / Porción',
    cardLabel: 'Tamaño',
    prefixSingular: 'Tamaño',
    prefixPlural: 'Tamaños',
    matchRegex: /^(?:Tamaño|Tamaños|Porci[oó]n|Porciones)\s*:/i,
    presets: ['Personal', 'Mediano', 'Familiar', 'Combo'],
    placeholder: 'Ej. Doble, Mega, 1/4...',
    activeBtnClass: 'bg-orange-600 text-white border-orange-700 shadow-xs ring-2 ring-orange-300 dark:ring-orange-700',
  },
  {
    key: 'sides',
    label: 'Guarnición / Acompañamiento',
    customerLabel: 'Elige Guarnición',
    cardLabel: 'Guarn.',
    prefixSingular: 'Guarnición',
    prefixPlural: 'Guarniciones',
    matchRegex: /^Guarnici[oó]n(?:es)?\s*:/i,
    presets: ['Papas Fritas', 'Arroz', 'Ensalada', 'Yuca', 'Plátano'],
    placeholder: 'Ej. Puré, Choclo...',
    activeBtnClass: 'bg-amber-600 text-white border-amber-700 shadow-xs ring-2 ring-amber-300 dark:ring-amber-700',
  },
  {
    key: 'prep',
    label: 'Término / Preparación',
    customerLabel: 'Elige Preparación',
    cardLabel: 'Prep.',
    prefixSingular: 'Preparación',
    prefixPlural: 'Preparaciones',
    matchRegex: /^Preparaci[oó]n(?:es)?\s*:/i,
    presets: ['Sin picante', 'Picante suave', 'Con hielo', 'Sin hielo', 'Término medio', 'Bien cocido'],
    placeholder: 'Ej. Sin cebolla, Extra salsa...',
    activeBtnClass: 'bg-rose-600 text-white border-rose-700 shadow-xs ring-2 ring-rose-300 dark:ring-rose-700',
  },
  {
    key: 'flavors',
    label: 'Sabores Disponibles',
    customerLabel: 'Elige Sabor',
    cardLabel: 'Sabores',
    prefixSingular: 'Sabor',
    prefixPlural: 'Sabores',
    matchRegex: /^Sabor(?:es)?\s*:/i,
    presets: ['Chocolate', 'Vainilla', 'Frutilla', 'Dulce de Leche', 'Menta', 'Oreo', 'Limón'],
    placeholder: 'Ej. Maracuyá, Pistacho...',
    activeBtnClass: 'bg-pink-600 text-white border-pink-700 shadow-xs ring-2 ring-pink-300 dark:ring-pink-700',
  },
  {
    key: 'toppings',
    label: 'Toppings / Extras',
    customerLabel: 'Elige Topping / Extra',
    cardLabel: 'Extras',
    prefixSingular: 'Topping',
    prefixPlural: 'Toppings',
    matchRegex: /^Toppings?\s*:/i,
    presets: ['Chispas de Chocolate', 'Leche Condensada', 'Maní', 'Salsa de Frutilla', 'Oreo Triturada'],
    placeholder: 'Ej. Crema chantilly, Gomitas...',
    activeBtnClass: 'bg-fuchsia-600 text-white border-fuchsia-700 shadow-xs ring-2 ring-fuchsia-300 dark:ring-fuchsia-700',
  },
  {
    key: 'cakePortions',
    label: 'Tamaño / Porciones',
    customerLabel: 'Elige Tamaño / Porciones',
    cardLabel: 'Porc.',
    prefixSingular: 'Porción',
    prefixPlural: 'Porciones',
    matchRegex: /^Porci[oó]n(?:es)?\s*:/i,
    presets: ['Porción', '10 personas', '20 personas', '30 personas', 'Mediana', 'Grande'],
    placeholder: 'Ej. 15 personas, Mini...',
    activeBtnClass: 'bg-amber-600 text-white border-amber-700 shadow-xs ring-2 ring-amber-300 dark:ring-amber-700',
  },
  {
    key: 'skinTypes',
    label: 'Tipo de Piel',
    customerLabel: 'Elige Tipo de Piel',
    cardLabel: 'Piel',
    prefixSingular: 'Piel',
    prefixPlural: 'Tipos de Piel',
    matchRegex: /^(?:Tipos? de )?Piel\s*:/i,
    presets: ['Todo Tipo', 'Piel Grasa', 'Piel Mixta', 'Piel Seca', 'Piel Sensible', 'Con Acné'],
    placeholder: 'Ej. Piel Madura, Rosácea...',
    activeBtnClass: 'bg-fuchsia-600 text-white border-fuchsia-700 shadow-xs ring-2 ring-fuchsia-300 dark:ring-fuchsia-700',
  },
  {
    key: 'tones',
    label: 'Tonos Disponibles',
    customerLabel: 'Elige tu Tono',
    cardLabel: 'Tonos',
    prefixSingular: 'Tono',
    prefixPlural: 'Tonos',
    matchRegex: /^Tonos?\s*:/i,
    presets: ['Sin Color', 'Claro', 'Natural', 'Medio', 'Oscuro', 'Rosado'],
    placeholder: 'Ej. Beige Dorado, Bronce...',
    isColorSwatch: true,
    activeBtnClass: 'bg-slate-900 text-white border-slate-900 shadow-xs ring-2 ring-rose-300 dark:ring-rose-700',
  },
  {
    key: 'presentations',
    label: 'Presentación / Tamaño',
    customerLabel: 'Elige Presentación',
    cardLabel: 'Pres.',
    prefixSingular: 'Presentación',
    prefixPlural: 'Presentaciones',
    matchRegex: /^Presentaci[oó]n(?:es)?\s*:/i,
    presets: ['Unidad', 'Blíster', 'Caja', 'Frasco', '30 ml', '50 ml', '200 ml', '400 ml'],
    placeholder: 'Ej. Sobre, 100 ml, Pack x6...',
    activeBtnClass: 'bg-teal-600 text-white border-teal-700 shadow-xs ring-2 ring-teal-300 dark:ring-teal-700',
  },
  {
    key: 'versions',
    label: 'Versión / Concentración',
    customerLabel: 'Elige Versión / Dosis',
    cardLabel: 'Dosis',
    prefixSingular: 'Versión',
    prefixPlural: 'Versiones',
    matchRegex: /^Versi[oó]n(?:es)?\s*:/i,
    presets: ['Adulto', 'Pediátrico', '250 mg', '500 mg', '1 g'],
    placeholder: 'Ej. Forte, Jarabe, Gotas...',
    activeBtnClass: 'bg-cyan-600 text-white border-cyan-700 shadow-xs ring-2 ring-cyan-300 dark:ring-cyan-700',
  },
  {
    key: 'measures',
    label: 'Medida / Diámetro',
    customerLabel: 'Elige Medida',
    cardLabel: 'Medida',
    prefixSingular: 'Medida',
    prefixPlural: 'Medidas',
    matchRegex: /^Medidas?\s*:/i,
    presets: ['1/2"', '3/4"', '1"', '2"', '4 mm', '6 mm', '1 Litro', '4 Litros'],
    placeholder: 'Ej. 3", 5 metros, 20 Litros...',
    activeBtnClass: 'bg-amber-600 text-white border-amber-700 shadow-xs ring-2 ring-amber-300 dark:ring-amber-700',
  },
  {
    key: 'finishes',
    label: 'Material / Acabado',
    customerLabel: 'Elige Material / Acabado',
    cardLabel: 'Acab.',
    prefixSingular: 'Acabado',
    prefixPlural: 'Acabados',
    matchRegex: /^Acabados?\s*:/i,
    presets: ['Mate', 'Brillante', 'Satinado', 'Acero', 'PVC', 'Galvanizado'],
    placeholder: 'Ej. Bronce, Inoxidable...',
    activeBtnClass: 'bg-slate-700 text-white border-slate-800 shadow-xs ring-2 ring-slate-300 dark:ring-slate-700',
  },
  {
    key: 'cuts',
    label: 'Corte / Preparación',
    customerLabel: 'Elige Corte / Preparación',
    cardLabel: 'Corte',
    prefixSingular: 'Corte',
    prefixPlural: 'Cortes',
    matchRegex: /^Cortes?\s*:/i,
    presets: ['Entero para Parrilla', 'Fileteado Fino', 'En Cubos', 'Molida', 'Sin Hueso'],
    placeholder: 'Ej. Corte Mariposa, En Tiras...',
    activeBtnClass: 'bg-rose-600 text-white border-rose-700 shadow-xs ring-2 ring-rose-300 dark:ring-rose-700',
  },
  {
    key: 'weights',
    label: 'Peso Rápido',
    customerLabel: 'Elige Peso',
    cardLabel: 'Peso',
    prefixSingular: 'Peso',
    prefixPlural: 'Pesos',
    matchRegex: /^Pesos?\s*:/i,
    presets: ['1/2 Kg', '1 Kg', '2 Kg', '3 Kg', '5 Kg'],
    placeholder: 'Ej. 250 g, 1.5 Kg...',
    activeBtnClass: 'bg-red-700 text-white border-red-800 shadow-xs ring-2 ring-red-300 dark:ring-red-700',
  },
  {
    key: 'temps',
    label: 'Temperatura',
    customerLabel: 'Elige Temperatura',
    cardLabel: 'Temp.',
    prefixSingular: 'Temperatura',
    prefixPlural: 'Temperaturas',
    matchRegex: /^Temperaturas?\s*:/i,
    presets: ['Bien Fría', 'Al Tiempo'],
    placeholder: 'Ej. Con Hielo...',
    activeBtnClass: 'bg-sky-600 text-white border-sky-700 shadow-xs ring-2 ring-sky-300 dark:ring-sky-700',
  },
  {
    key: 'formats',
    label: 'Formato / Pack',
    customerLabel: 'Elige Formato / Pack',
    cardLabel: 'Pack',
    prefixSingular: 'Formato',
    prefixPlural: 'Formatos',
    matchRegex: /^Formatos?\s*:/i,
    presets: ['Botella / Lata', 'Six-Pack', 'Caja x12', 'Caja x24'],
    placeholder: 'Ej. Pack x4, Barril...',
    activeBtnClass: 'bg-purple-600 text-white border-purple-700 shadow-xs ring-2 ring-purple-300 dark:ring-purple-700',
  },
  {
    key: 'varieties',
    label: 'Sabor / Variedad',
    customerLabel: 'Elige Variedad',
    cardLabel: 'Var.',
    prefixSingular: 'Variedad',
    prefixPlural: 'Variedades',
    matchRegex: /^Variedad(?:es)?\s*:/i,
    presets: ['Original', 'Light / Zero', 'Fresa', 'Chocolate', 'Picante', 'Clásico'],
    placeholder: 'Ej. Vainilla, Sin Sal...',
    activeBtnClass: 'bg-emerald-600 text-white border-emerald-700 shadow-xs ring-2 ring-emerald-300 dark:ring-emerald-700',
  },
  {
    key: 'colors',
    label: 'Colores Disponibles',
    customerLabel: 'Elige un Color',
    cardLabel: 'Color',
    prefixSingular: 'Color',
    prefixPlural: 'Colores',
    matchRegex: /^Colores?\s*:/i,
    presets: ['Negro', 'Blanco', 'Azul', 'Rojo', 'Beige', 'Gris', 'Verde'],
    placeholder: 'Ej. Café, Vino, Dorado...',
    isColorSwatch: true,
    activeBtnClass: 'bg-slate-900 text-white border-slate-900 shadow-xs ring-2 ring-indigo-300 dark:ring-indigo-700',
  },
];

const GROUP_MAP = new Map<string, VariantGroupDef>(ALL_VARIANT_GROUPS.map((g) => [g.key, g]));

export function getVariantGroupDef(key: string): VariantGroupDef | undefined {
  return GROUP_MAP.get(key);
}

const makeCustomGroup = (baseKey: string, overrides: Partial<VariantGroupDef>): VariantGroupDef => {
  const base = GROUP_MAP.get(baseKey)!;
  return { ...base, ...overrides };
};

export function getRubroVariantTheme(kind: NormalizedBusinessKind): RubroVariantTheme {
  switch (kind) {
    case 'clothing':
      return {
        title: 'Variantes del Modelo (Ropa / Calzado)',
        boxClass: 'bg-gradient-to-br from-purple-50 via-fuchsia-50/40 to-indigo-50/60 dark:from-purple-950/30 dark:to-indigo-950/20 border-purple-300 dark:border-purple-700/60',
        titleClass: 'text-purple-800 dark:text-purple-200',
        badgeClass: 'bg-purple-600',
        inputClass: 'border-purple-300 dark:border-purple-800 focus:border-purple-600',
        showModel: true,
        modelPlaceholder: 'Ej. Urbano Clásico, Corte Slim, Botín...',
        groups: [GROUP_MAP.get('sizes')!, GROUP_MAP.get('colors')!],
      };
    case 'electronics':
      return {
        title: 'Especificaciones (Tecnología / Computación)',
        boxClass: 'bg-gradient-to-br from-blue-50 via-sky-50/40 to-indigo-50/60 dark:from-blue-950/30 dark:to-indigo-950/20 border-blue-300 dark:border-blue-700/60',
        titleClass: 'text-blue-800 dark:text-blue-200',
        badgeClass: 'bg-blue-600',
        inputClass: 'border-blue-300 dark:border-blue-800 focus:border-blue-600',
        showModel: true,
        modelPlaceholder: 'Ej. IdeaPad 3, Galaxy S24, Carga Rápida PD...',
        groups: [GROUP_MAP.get('brands')!, GROUP_MAP.get('capacities')!, GROUP_MAP.get('colors')!],
      };
    case 'restaurant':
      return {
        title: 'Opciones de Pedido (Restaurante / Cafetería)',
        boxClass: 'bg-gradient-to-br from-orange-50 via-amber-50/40 to-rose-50/50 dark:from-orange-950/30 dark:to-rose-950/20 border-orange-300 dark:border-orange-700/60',
        titleClass: 'text-orange-800 dark:text-orange-200',
        badgeClass: 'bg-orange-600',
        inputClass: 'border-orange-300 dark:border-orange-800 focus:border-orange-600',
        groups: [GROUP_MAP.get('portions')!, GROUP_MAP.get('sides')!, GROUP_MAP.get('prep')!],
      };
    case 'icecream':
      return {
        title: 'Sabores y Toppings (Heladería)',
        boxClass: 'bg-gradient-to-br from-pink-50 via-fuchsia-50/40 to-rose-50/60 dark:from-pink-950/30 dark:to-fuchsia-950/20 border-pink-300 dark:border-pink-700/60',
        titleClass: 'text-pink-800 dark:text-pink-200',
        badgeClass: 'bg-pink-600',
        inputClass: 'border-pink-300 dark:border-pink-800 focus:border-pink-600',
        groups: [GROUP_MAP.get('flavors')!, GROUP_MAP.get('toppings')!],
      };
    case 'bakery':
      return {
        title: 'Sabores y Porciones (Panadería / Pastelería)',
        boxClass: 'bg-gradient-to-br from-amber-50 via-yellow-50/40 to-orange-50/50 dark:from-amber-950/30 dark:to-orange-950/20 border-amber-300 dark:border-amber-700/60',
        titleClass: 'text-amber-800 dark:text-amber-200',
        badgeClass: 'bg-amber-600',
        inputClass: 'border-amber-300 dark:border-amber-800 focus:border-amber-600',
        groups: [
          makeCustomGroup('flavors', {
            label: 'Sabor / Relleno',
            presets: ['Tres Leches', 'Chocolate', 'Frutilla', 'Dulce de Leche', 'Vainilla', 'Queso'],
            placeholder: 'Ej. Selva Negra, Maracuyá...',
          }),
          GROUP_MAP.get('cakePortions')!,
        ],
      };
    case 'dermocosmetics':
      return {
        title: 'Variantes (Dermocosmética / Belleza)',
        boxClass: 'bg-gradient-to-br from-rose-50 via-fuchsia-50/40 to-pink-50/60 dark:from-rose-950/30 dark:to-fuchsia-950/20 border-rose-300 dark:border-rose-700/60',
        titleClass: 'text-rose-800 dark:text-rose-200',
        badgeClass: 'bg-rose-600',
        inputClass: 'border-rose-300 dark:border-rose-800 focus:border-rose-600',
        groups: [
          GROUP_MAP.get('skinTypes')!,
          GROUP_MAP.get('tones')!,
          makeCustomGroup('presentations', {
            presets: ['15 ml', '30 ml', '50 ml', '100 ml', '200 ml', '400 ml'],
          }),
        ],
      };
    case 'pharmacy':
      return {
        title: 'Presentación y Versión (Farmacia)',
        boxClass: 'bg-gradient-to-br from-cyan-50 via-teal-50/40 to-sky-50/60 dark:from-cyan-950/30 dark:to-teal-950/20 border-cyan-300 dark:border-cyan-700/60',
        titleClass: 'text-cyan-800 dark:text-cyan-200',
        badgeClass: 'bg-cyan-600',
        inputClass: 'border-cyan-300 dark:border-cyan-800 focus:border-cyan-600',
        groups: [
          makeCustomGroup('presentations', {
            label: 'Presentación de Venta',
            presets: ['Unidad', 'Blíster', 'Caja', 'Frasco', 'Sobre'],
          }),
          GROUP_MAP.get('versions')!,
        ],
      };
    case 'hardware':
      return {
        title: 'Medidas, Colores y Acabados (Ferretería)',
        boxClass: 'bg-gradient-to-br from-amber-50 via-stone-50/50 to-orange-50/40 dark:from-amber-950/30 dark:to-stone-950/20 border-amber-300 dark:border-amber-700/60',
        titleClass: 'text-amber-900 dark:text-amber-200',
        badgeClass: 'bg-amber-600',
        inputClass: 'border-amber-300 dark:border-amber-800 focus:border-amber-600',
        groups: [
          GROUP_MAP.get('measures')!,
          makeCustomGroup('colors', {
            presets: ['Blanco', 'Negro', 'Gris', 'Rojo Óxido', 'Azul', 'Verde', 'Amarillo'],
          }),
          GROUP_MAP.get('finishes')!,
        ],
      };
    case 'butchery':
      return {
        title: 'Corte y Pesaje Rápido (Carnicería)',
        boxClass: 'bg-gradient-to-br from-rose-50 via-red-50/40 to-orange-50/40 dark:from-rose-950/30 dark:to-red-950/20 border-rose-300 dark:border-rose-700/60',
        titleClass: 'text-rose-800 dark:text-rose-200',
        badgeClass: 'bg-rose-600',
        inputClass: 'border-rose-300 dark:border-rose-800 focus:border-rose-600',
        groups: [GROUP_MAP.get('cuts')!, GROUP_MAP.get('weights')!],
      };
    case 'liquor':
      return {
        title: 'Temperatura y Formato (Licorería / Bebidas)',
        boxClass: 'bg-gradient-to-br from-violet-50 via-purple-50/40 to-sky-50/50 dark:from-violet-950/30 dark:to-purple-950/20 border-violet-300 dark:border-violet-700/60',
        titleClass: 'text-violet-800 dark:text-violet-200',
        badgeClass: 'bg-violet-600',
        inputClass: 'border-violet-300 dark:border-violet-800 focus:border-violet-600',
        groups: [GROUP_MAP.get('temps')!, GROUP_MAP.get('formats')!],
      };
    case 'minimarket':
      return {
        title: 'Variedad y Presentación (Minimarket)',
        boxClass: 'bg-gradient-to-br from-emerald-50 via-teal-50/40 to-cyan-50/50 dark:from-emerald-950/30 dark:to-teal-950/20 border-emerald-300 dark:border-emerald-700/60',
        titleClass: 'text-emerald-800 dark:text-emerald-200',
        badgeClass: 'bg-emerald-600',
        inputClass: 'border-emerald-300 dark:border-emerald-800 focus:border-emerald-600',
        groups: [
          GROUP_MAP.get('varieties')!,
          makeCustomGroup('presentations', {
            label: 'Presentación',
            presets: ['Unidad', 'Pack x6', 'Fardo x12', 'Bolsa 1 Kg'],
          }),
        ],
      };
    default:
      return {
        title: 'Variantes Opcionales del Producto',
        boxClass: 'bg-gradient-to-br from-slate-50 via-indigo-50/30 to-sky-50/40 dark:from-slate-900/50 dark:to-indigo-950/20 border-slate-300 dark:border-slate-700/60',
        titleClass: 'text-slate-800 dark:text-slate-200',
        badgeClass: 'bg-slate-800',
        inputClass: 'border-slate-300 dark:border-slate-700 focus:border-slate-600',
        showModel: true,
        modelPlaceholder: 'Ej. Edición Especial, Clásico...',
        groups: [GROUP_MAP.get('portions')!, GROUP_MAP.get('colors')!],
      };
  }
}

export interface ParsedProductVariants {
  groups: Record<string, string[]>;
  model: string;
  cleanDescription: string;
}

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
 * Extrae cualquier variante estructurada desde la descripción del producto,
 * manteniendo compatibilidad con formatos anteriores ("Talla: M · Color: Negro — ...").
 */
export function parseProductVariants(description?: string | null): ParsedProductVariants {
  const raw = (description || '').trim();
  if (!raw) {
    return { groups: {}, model: '', cleanDescription: '' };
  }

  const sepIdx = raw.indexOf(' — ');
  const header = sepIdx >= 0 ? raw.slice(0, sepIdx).trim() : raw;
  const tail = sepIdx >= 0 ? raw.slice(sepIdx + 3).trim() : '';

  const groups: Record<string, string[]> = {};
  let model = '';
  let matchedAny = false;
  const extraParts: string[] = [];

  for (const part of header.split('·')) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    if (/^Modelo\s*:/i.test(trimmed)) {
      model = trimmed.replace(/^Modelo\s*:/i, '').trim();
      matchedAny = true;
      continue;
    }

    const matchedGroup = ALL_VARIANT_GROUPS.find((g) => g.matchRegex.test(trimmed));
    if (matchedGroup) {
      const vals = splitList(trimmed.replace(matchedGroup.matchRegex, ''));
      if (vals.length > 0) {
        groups[matchedGroup.key] = [...(groups[matchedGroup.key] || []), ...vals];
      }
      matchedAny = true;
    } else {
      extraParts.push(trimmed);
    }
  }

  if (!matchedAny) {
    return { groups: {}, model: '', cleanDescription: raw };
  }

  const cleanDescription = [extraParts.join(' · '), tail].filter(Boolean).join(' — ');
  return { groups, model, cleanDescription };
}

export function parseClothingVariants(description?: string | null): ParsedClothingVariants {
  const parsed = parseProductVariants(description);
  return {
    sizes: parsed.groups.sizes || [],
    colors: parsed.groups.colors || [],
    brands: parsed.groups.brands || [],
    capacities: parsed.groups.capacities || [],
    model: parsed.model,
    cleanDescription: parsed.cleanDescription,
  };
}

export function composeProductVariantsDescription(opts: {
  groups: Record<string, string[]>;
  model?: string;
  description?: string;
}): string {
  const metaParts: string[] = [];
  for (const g of ALL_VARIANT_GROUPS) {
    const vals = (opts.groups[g.key] || []).map((v) => v.trim()).filter(Boolean);
    if (vals.length > 0) {
      metaParts.push(`${vals.length > 1 ? g.prefixPlural : g.prefixSingular}: ${vals.join(', ')}`);
    }
  }
  const cleanModel = (opts.model || '').trim();
  if (cleanModel) {
    metaParts.push(`Modelo: ${cleanModel}`);
  }
  const cleanDesc = (opts.description || '').trim();
  return [metaParts.join(' · '), cleanDesc].filter(Boolean).join(' — ');
}

export function composeClothingDescription(opts: {
  sizes?: string[];
  colors?: string[];
  brands?: string[];
  capacities?: string[];
  model?: string;
  description?: string;
}): string {
  return composeProductVariantsDescription({
    groups: {
      brands: opts.brands || [],
      capacities: opts.capacities || [],
      sizes: opts.sizes || [],
      colors: opts.colors || [],
    },
    model: opts.model,
    description: opts.description,
  });
}

const COLOR_HEX_MAP: Record<string, string> = {
  negro: '#111827',
  blanco: '#ffffff',
  azul: '#2563eb',
  'azul marino': '#1e3a8a',
  celeste: '#38bdf8',
  rojo: '#dc2626',
  'rojo óxido': '#9a3412',
  'rojo oxido': '#9a3412',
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
  claro: '#fde6d8',
  natural: '#f3d2b3',
  medio: '#d9a987',
  oscuro: '#7c4a2d',
  'sin color': '#f1f5f9',
};

export function getColorSwatchHex(colorName: string): string {
  const key = colorName.trim().toLowerCase();
  if (COLOR_HEX_MAP[key]) return COLOR_HEX_MAP[key];
  for (const [k, hex] of Object.entries(COLOR_HEX_MAP)) {
    if (key.includes(k)) return hex;
  }
  return '#6366f1';
}

export function formatSelectedVariantGroupsLabel(
  selected: Record<string, string>,
  model?: string
): string {
  const parts: string[] = [];
  if (model && model.trim()) {
    parts.push(`Modelo: ${model.trim()}`);
  }
  for (const g of ALL_VARIANT_GROUPS) {
    const val = (selected[g.key] || '').trim();
    if (val) {
      parts.push(`${g.prefixSingular}: ${val}`);
    }
  }
  return parts.join(' · ');
}

export function formatSelectedVariantLabel(
  color?: string,
  size?: string,
  model?: string,
  brand?: string,
  capacity?: string
): string {
  return formatSelectedVariantGroupsLabel(
    {
      brands: brand || '',
      capacities: capacity || '',
      colors: color || '',
      sizes: size || '',
    },
    model
  );
}
