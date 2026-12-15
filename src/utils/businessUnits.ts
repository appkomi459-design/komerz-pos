export interface BusinessUnitConfig {
  label: string;
  units: string[];
  defaultUnit: string;
}

function normalizeBusinessType(raw?: string | null): string {
  const s = (raw || '').toLowerCase();
  if (s.includes('ferreter') || s.includes('construc') || s.includes('hardware')) return 'hardware';
  if (s.includes('farmac') || s.includes('botica') || s.includes('salud')) return 'pharmacy';
  if (s.includes('helad') || s.includes('postre') || s.includes('ice')) return 'icecream';
  if (s.includes('restaur') || s.includes('caf') || s.includes('comida') || s.includes('food')) return 'restaurant';
  if (s.includes('ropa') || s.includes('boutique') || s.includes('calzado') || s.includes('moda')) return 'clothing';
  if (s.includes('licor') || s.includes('bebida')) return 'liquor';
  if (s.includes('mini') || s.includes('tienda') || s.includes('abarrote') || s.includes('super')) return 'minimarket';
  return 'general';
}

export function getBusinessUnitConfig(businessType?: string | null): BusinessUnitConfig {
  const kind = normalizeBusinessType(businessType);
  switch (kind) {
    case 'hardware':
      return {
        label: 'Ferretería / Construcción',
        units: ['Pieza / UND', 'Metros (m)', 'Kilos (kg)', 'Bolsa / Saco', 'Caja', 'm²', 'Litro', 'Rollo'],
        defaultUnit: 'Pieza / UND',
      };
    case 'pharmacy':
      return {
        label: 'Farmacia / Salud',
        units: ['Caja', 'Blíster', 'Unidad', 'Frasco', 'Sobre', 'ml'],
        defaultUnit: 'Caja',
      };
    case 'icecream':
      return {
        label: 'Heladería / Postres',
        units: ['Cono Simple', 'Cono Doble', 'Vaso Mediano', 'Pote ¼ kg', 'Pote ½ kg', 'Pote 1 kg', 'Unidad'],
        defaultUnit: 'Unidad',
      };
    case 'restaurant':
      return {
        label: 'Restaurante / Comida',
        units: ['Porción', 'Plato', 'Vaso', 'Botella', 'Combo', 'Unidad'],
        defaultUnit: 'Porción',
      };
    case 'clothing':
      return {
        label: 'Ropa / Boutique',
        units: ['Prenda', 'Par', 'Unidad', 'Caja', 'Docena'],
        defaultUnit: 'Prenda',
      };
    case 'liquor':
      return {
        label: 'Licorería / Bebidas',
        units: ['Botella', 'Lata', 'Six-Pack', 'Caja', 'Unidad'],
        defaultUnit: 'Botella',
      };
    case 'minimarket':
      return {
        label: 'Minimarket / Tienda',
        units: ['Unidad', 'Kg', 'Litro', 'Paquete', 'Caja', 'Botella', 'Docena'],
        defaultUnit: 'Unidad',
      };
    default:
      return {
        label: 'General',
        units: ['Unidad', 'Caja', 'Paquete', 'Kg', 'Litro', 'Metro', 'm²', 'Docena'],
        defaultUnit: 'Unidad',
      };
  }
}
