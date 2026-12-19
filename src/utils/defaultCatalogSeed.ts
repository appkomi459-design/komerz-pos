import { supabase } from '@/integrations/supabase/client';
import { normalizeBusinessKind, type NormalizedBusinessKind } from '@/utils/businessUnits';

interface DemoProductTemplate {
  name: string;
  description: string;
  category: string;
  unit: string;
  usdPrice: number;
  usdCost: number;
  stock: number;
  minStock: number;
  emoji: string;
  bgFrom: string;
  bgTo: string;
}

const CURRENCY_MULTIPLIER: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  BOB: 6.96,
  Bs: 6.96,
  PEN: 3.75,
  CLP: 950,
  ARS: 1000,
  MXN: 18.5,
  COP: 4200,
  BRL: 5.5,
  PYG: 7600,
  UYU: 41,
  DOP: 60,
  GTQ: 7.75,
  CRC: 515,
  HNL: 25,
  NIO: 36.8,
};

function convertPrice(usd: number, currency: string): number {
  const rate = CURRENCY_MULTIPLIER[currency] ?? CURRENCY_MULTIPLIER.BOB;
  const raw = usd * rate;
  if (rate >= 500) {
    return Math.max(100, Math.round(raw / 100) * 100);
  }
  if (rate >= 20) {
    return Math.max(1, Math.round(raw));
  }
  return Math.max(0.5, Math.round(raw * 2) / 2);
}

function buildProductImageDataUrl(
  title: string,
  category: string,
  emoji: string,
  bgFrom: string,
  bgTo: string
): string {
  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 26);
  const safeCat = category.replace(/&/g, '&amp;').replace(/</g, '&lt;').toUpperCase().slice(0, 20);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgFrom}"/>
        <stop offset="100%" stop-color="${bgTo}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" rx="36" fill="url(#g)"/>
    <circle cx="200" cy="165" r="84" fill="rgba(255,255,255,0.88)"/>
    <text x="200" y="192" font-size="86" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
    <rect x="44" y="274" width="312" height="32" rx="16" fill="rgba(255,255,255,0.22)"/>
    <text x="200" y="295" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="middle">${safeCat}</text>
    <text x="200" y="342" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#ffffff" text-anchor="middle">${safeTitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const TEMPLATES_BY_KIND: Record<NormalizedBusinessKind, DemoProductTemplate[]> = {
  hardware: [
    { name: 'Cemento Portland 50kg', description: 'Bolsa de cemento de alta resistencia para obra gruesa y acabados.', category: 'Construcción', unit: 'Bolsa / Saco', usdPrice: 8.5, usdCost: 6.8, stock: 30, minStock: 8, emoji: '🧱', bgFrom: '#0284c7', bgTo: '#1e3a8a' },
    { name: 'Martillo Carpintero 16oz', description: 'Mango ergonómico antideslizante y cabeza de acero forjado.', category: 'Herramientas', unit: 'Pieza / UND', usdPrice: 6.5, usdCost: 4.5, stock: 18, minStock: 5, emoji: '🔨', bgFrom: '#ea580c', bgTo: '#9a3412' },
    { name: 'Taladro Percutor 650W', description: 'Taladro eléctrico con velocidad variable y maletín de brocas.', category: 'Eléctricos', unit: 'Pieza / UND', usdPrice: 42, usdCost: 31, stock: 8, minStock: 2, emoji: '🔌', bgFrom: '#2563eb', bgTo: '#1e40af' },
    { name: 'Pintura Látex Blanca 4L', description: 'Pintura lavable interior/exterior de alto rendimiento y secado rápido.', category: 'Pinturas', unit: 'Litro', usdPrice: 16, usdCost: 11.5, stock: 15, minStock: 4, emoji: '🎨', bgFrom: '#0d9488', bgTo: '#115e59' },
    { name: 'Juego de Destornilladores x6', description: 'Set de puntas imantadas planas y estrella de acero cromo-vanadio.', category: 'Herramientas', unit: 'Caja', usdPrice: 9, usdCost: 6, stock: 20, minStock: 5, emoji: '🪛', bgFrom: '#4f46e5', bgTo: '#312e81' },
  ],
  restaurant: [
    { name: 'Pollo a la Brasa (1/4)', description: 'Cuarto de pollo dorado al carbón con papas fritas y ensalada fresca.', category: 'Platos Fuertes', unit: 'Plato', usdPrice: 4.5, usdCost: 2.3, stock: 40, minStock: 10, emoji: '🍗', bgFrom: '#f97316', bgTo: '#c2410c' },
    { name: 'Hamburguesa Clásica Doble', description: 'Doble carne a la parrilla, queso cheddar, tocino y salsa especial.', category: 'Comida Rápida', unit: 'Porción', usdPrice: 5.5, usdCost: 2.8, stock: 35, minStock: 8, emoji: '🍔', bgFrom: '#ef4444', bgTo: '#991b1b' },
    { name: 'Pizza Artesanal Mediana', description: 'Masa crocante, salsa de tomate natural, mozzarella y pepperoni.', category: 'Pizzas', unit: 'Porción', usdPrice: 9, usdCost: 4.2, stock: 20, minStock: 5, emoji: '🍕', bgFrom: '#eab308', bgTo: '#b45309' },
    { name: 'Jugo Natural de Frutas', description: 'Vaso grande de jugo recién exprimido de naranja, maracuyá o piña.', category: 'Bebidas', unit: 'Vaso', usdPrice: 2, usdCost: 0.8, stock: 50, minStock: 10, emoji: '🥤', bgFrom: '#10b981', bgTo: '#047857' },
    { name: 'Café Espresso / Capuchino', description: 'Café molido al instante con leche cremada y cacao espolvoreado.', category: 'Cafetería', unit: 'Vaso', usdPrice: 2.5, usdCost: 0.9, stock: 45, minStock: 10, emoji: '☕', bgFrom: '#78350f', bgTo: '#451a03' },
  ],
  pharmacy: [
    { name: 'Paracetamol 500mg (Caja x20)', description: 'Analgésico y antipirético para alivio rápido de fiebre y dolor.', category: 'Analgésicos', unit: 'Caja', usdPrice: 2.5, usdCost: 1.4, stock: 50, minStock: 10, emoji: '💊', bgFrom: '#0ea5e9', bgTo: '#0369a1' },
    { name: 'Vitamina C + Zinc Efervescente', description: 'Tubo con 10 tabletas efervescentes para reforzar defensas.', category: 'Vitaminas', unit: 'Unidad', usdPrice: 5, usdCost: 3.1, stock: 30, minStock: 8, emoji: '🍊', bgFrom: '#f97316', bgTo: '#c2410c' },
    { name: 'Jarabe Antigripal Adultos', description: 'Alivio de congestión nasal, tos seca y malestar general.', category: 'Respiratorio', unit: 'Frasco', usdPrice: 6.5, usdCost: 4.2, stock: 25, minStock: 6, emoji: '🧴', bgFrom: '#14b8a6', bgTo: '#0f766e' },
    { name: 'Alcohol Antiséptico 70% 500ml', description: 'Solución desinfectante de uso médico y limpieza de heridas.', category: 'Primeros Auxilios', unit: 'Frasco', usdPrice: 2, usdCost: 1.1, stock: 40, minStock: 10, emoji: '🩹', bgFrom: '#3b82f6', bgTo: '#1d4ed8' },
    { name: 'Suero Oral Hidratante 500ml', description: 'Reposición rápida de electrolitos sabor manzana o fresa.', category: 'Hidratación', unit: 'Unidad', usdPrice: 2.5, usdCost: 1.5, stock: 35, minStock: 8, emoji: '💧', bgFrom: '#6366f1', bgTo: '#4338ca' },
  ],
  dermocosmetics: [
    { name: 'Sérum Vitamina C 15% + Hialurónico 30ml', description: 'Antioxidante iluminador de uso diario, atenúa manchas y líneas de expresión.', category: 'Sérums y Activos', unit: 'Frasco', usdPrice: 18, usdCost: 9.5, stock: 28, minStock: 6, emoji: '✨', bgFrom: '#f43f5e', bgTo: '#be123c' },
    { name: 'Protector Solar Toque Seco FPS 50+ 50ml', description: 'Protección UVA/UVB de amplio espectro sin efecto graso para piel mixta o grasa.', category: 'Protectores Solares', unit: 'Tubo', usdPrice: 16, usdCost: 8.5, stock: 35, minStock: 8, emoji: '☀️', bgFrom: '#f59e0b', bgTo: '#b45309' },
    { name: 'Gel Limpiador Facial Suave 200ml', description: 'Limpieza profunda libre de sulfatos y parabenos, respeta la barrera cutánea.', category: 'Limpieza Facial', unit: 'Frasco', usdPrice: 12, usdCost: 6.2, stock: 40, minStock: 10, emoji: '🫧', bgFrom: '#06b6d4', bgTo: '#0e7490' },
    { name: 'Crema Hidratante con Ceramidas 50ml', description: 'Hidratación intensiva reparadora para piel sensible, seca o irritada.', category: 'Hidratantes y Cremas', unit: 'Frasco', usdPrice: 15, usdCost: 7.8, stock: 30, minStock: 6, emoji: '🧴', bgFrom: '#ec4899', bgTo: '#9d174d' },
    { name: 'Agua Micelar Piel Sensible 400ml', description: 'Desmaquilla y tonifica rostro, ojos y labios sin enjuague ni irritación.', category: 'Limpieza Facial', unit: 'Frasco', usdPrice: 10, usdCost: 5.0, stock: 45, minStock: 10, emoji: '💧', bgFrom: '#8b5cf6', bgTo: '#6d28d9' },
  ],
  electronics: [
    { name: 'Cargador Rápido USB-C 20W PD', description: 'Adaptador de carga rápida compatible con iPhone, Samsung y Android.', category: 'Cargadores y Cables', unit: 'Unidad', usdPrice: 12, usdCost: 6.0, stock: 40, minStock: 10, emoji: '🔌', bgFrom: '#2563eb', bgTo: '#1d4ed8' },
    { name: 'Cable Reforzado USB-C a USB-C 1.5m', description: 'Cable mallado de alta resistencia para carga rápida y transferencia de datos.', category: 'Cargadores y Cables', unit: 'Unidad', usdPrice: 6, usdCost: 2.5, stock: 60, minStock: 15, emoji: '⚡', bgFrom: '#0ea5e9', bgTo: '#0369a1' },
    { name: 'Audífonos Bluetooth Inalámbricos TWS', description: 'Estuche de carga portátil, micrófono integrado y sonido estéreo HD.', category: 'Audio y Audífonos', unit: 'Unidad', usdPrice: 18, usdCost: 9.5, stock: 25, minStock: 6, emoji: '🎧', bgFrom: '#6366f1', bgTo: '#4338ca' },
    { name: 'Mouse Inalámbrico Óptico Recargable', description: 'Diseño ergonómico silencioso con receptor USB y batería recargable.', category: 'Computadoras y Periféricos', unit: 'Unidad', usdPrice: 11, usdCost: 5.5, stock: 30, minStock: 8, emoji: '🖱️', bgFrom: '#334155', bgTo: '#0f172a' },
    { name: 'Power Bank 10.000 mAh Carga Rápida', description: 'Batería portátil compacta con doble salida USB y USB-C.', category: 'Accesorios de Celular', unit: 'Unidad', usdPrice: 20, usdCost: 11.0, stock: 20, minStock: 5, emoji: '🔋', bgFrom: '#059669', bgTo: '#047857' },
  ],
  minimarket: [
    { name: 'Arroz Grano Largo 1kg', description: 'Arroz seleccionado de primera calidad, grano entero y suelto.', category: 'Abarrotes', unit: 'Unidad', usdPrice: 1.6, usdCost: 1.1, stock: 45, minStock: 10, emoji: '🍚', bgFrom: '#0ea5e9', bgTo: '#0284c7' },
    { name: 'Aceite Vegetal 900ml', description: 'Aceite comestible refinado ideal para freír y cocinar.', category: 'Abarrotes', unit: 'Botella', usdPrice: 2.5, usdCost: 1.8, stock: 36, minStock: 8, emoji: '🌻', bgFrom: '#eab308', bgTo: '#ca8a04' },
    { name: 'Leche Entera UHT 1 Litro', description: 'Leche fresca pasteurizada en envase tetra pak larga vida.', category: 'Lácteos', unit: 'Unidad', usdPrice: 1.3, usdCost: 0.9, stock: 40, minStock: 12, emoji: '🥛', bgFrom: '#38bdf8', bgTo: '#0369a1' },
    { name: 'Gaseosa Cola 2 Litros', description: 'Bebida refrescante familiar bien fría.', category: 'Bebidas', unit: 'Botella', usdPrice: 2.2, usdCost: 1.5, stock: 30, minStock: 8, emoji: '🥤', bgFrom: '#dc2626', bgTo: '#991b1b' },
    { name: 'Galletas Rellenas Pack', description: 'Paquete crujiente de galletas con crema de chocolate o vainilla.', category: 'Snacks', unit: 'Paquete', usdPrice: 1, usdCost: 0.6, stock: 60, minStock: 15, emoji: '🍪', bgFrom: '#8b5cf6', bgTo: '#5b21b6' },
  ],
  butchery: [
    { name: 'Punta de S / Picaña Especial', description: 'Corte tierno y jugoso ideal para parrilla o sartén.', category: 'Res', unit: 'Kg', usdPrice: 8.5, usdCost: 6.2, stock: 25, minStock: 5, emoji: '🥩', bgFrom: '#dc2626', bgTo: '#7f1d1d' },
    { name: 'Chorizo Parrillero Artesanal', description: 'Embutido especiado de cerdo y res listo para la brasa.', category: 'Embutidos', unit: 'Kg', usdPrice: 6.5, usdCost: 4.5, stock: 30, minStock: 6, emoji: '🌭', bgFrom: '#ea580c', bgTo: '#9a3412' },
    { name: 'Pechuga de Pollo Fresca', description: 'Filete de pechuga sin hueso, limpio y refrigerado.', category: 'Aves', unit: 'Kg', usdPrice: 4.2, usdCost: 3.0, stock: 35, minStock: 8, emoji: '🍗', bgFrom: '#f59e0b', bgTo: '#b45309' },
    { name: 'Costilla de Cerdo', description: 'Costillar fresco de cerdo para horno o barbacoa.', category: 'Cerdo', unit: 'Kg', usdPrice: 5.8, usdCost: 4.1, stock: 20, minStock: 5, emoji: '🍖', bgFrom: '#e11d48', bgTo: '#9f1239' },
    { name: 'Carne Molida Especial', description: 'Carne de res magra recién molida del día.', category: 'Res', unit: 'Kg', usdPrice: 6.0, usdCost: 4.3, stock: 22, minStock: 5, emoji: '🥩', bgFrom: '#b91c1c', bgTo: '#7f1d1d' },
  ],
  bakery: [
    { name: 'Pan Marraqueta / Francés x6', description: 'Pan crocante recién horneado de la mañana.', category: 'Panes', unit: 'Paquete', usdPrice: 1, usdCost: 0.5, stock: 50, minStock: 10, emoji: '🥖', bgFrom: '#d97706', bgTo: '#92400e' },
    { name: 'Torta Tres Leches (Porción)', description: 'Bizcocho esponjoso bañado en tres leches con merengue.', category: 'Pastelería', unit: 'Porción', usdPrice: 2.8, usdCost: 1.3, stock: 24, minStock: 6, emoji: '🍰', bgFrom: '#ec4899', bgTo: '#9d174d' },
    { name: 'Croissant de Mantequilla', description: 'Hojaldre francés dorado y suave, relleno opcional.', category: 'Bollería', unit: 'Pieza / UND', usdPrice: 1.5, usdCost: 0.7, stock: 30, minStock: 8, emoji: '🥐', bgFrom: '#f59e0b', bgTo: '#b45309' },
    { name: 'Empanada de Queso Horneada', description: 'Masa suave rellena de queso fundido recién salida del horno.', category: 'Salados', unit: 'Pieza / UND', usdPrice: 1.2, usdCost: 0.55, stock: 40, minStock: 10, emoji: '🥟', bgFrom: '#eab308', bgTo: '#a16207' },
    { name: 'Torta Entera Chocolate 15p', description: 'Torta húmeda de chocolate con ganache y decoración clásica.', category: 'Tortas', unit: 'Pieza / UND', usdPrice: 18, usdCost: 9, stock: 6, minStock: 2, emoji: '🎂', bgFrom: '#7c2d12', bgTo: '#431407' },
  ],
  icecream: [
    { name: 'Cono Simple Artesanal', description: 'Una bocha cremosa a elección en cono crocante de barquillo.', category: 'Conos', unit: 'Cono Simple', usdPrice: 1.8, usdCost: 0.7, stock: 60, minStock: 15, emoji: '🍦', bgFrom: '#ec4899', bgTo: '#be185d' },
    { name: 'Cono Doble Combinado', description: 'Dos sabores artesanales con salsa de chocolate o frutilla.', category: 'Conos', unit: 'Cono Doble', usdPrice: 2.8, usdCost: 1.1, stock: 50, minStock: 10, emoji: '🍨', bgFrom: '#8b5cf6', bgTo: '#5b21b6' },
    { name: 'Pote Helado 1/2 Kg', description: 'Envase térmico de medio kilo con hasta 3 sabores a elección.', category: 'Para Llevar', unit: 'Pote ½ kg', usdPrice: 6.5, usdCost: 2.8, stock: 25, minStock: 5, emoji: '🧁', bgFrom: '#06b6d4', bgTo: '#0e7490' },
    { name: 'Milkshake Oreo / Vainilla', description: 'Batido cremoso de helado con crema chantilly y trozos de galleta.', category: 'Batidos', unit: 'Vaso Mediano', usdPrice: 3.5, usdCost: 1.4, stock: 35, minStock: 8, emoji: '🥤', bgFrom: '#3b82f6', bgTo: '#1d4ed8' },
    { name: 'Paleta Frutal Natural', description: 'Paleta refrescante hecha con pulpa de fruta natural.', category: 'Paletas', unit: 'Unidad', usdPrice: 1.5, usdCost: 0.6, stock: 45, minStock: 10, emoji: '🍧', bgFrom: '#f43f5e', bgTo: '#be123c' },
  ],
  clothing: [
    { name: 'Polera Oversize Algodón', description: 'Polera 100% algodón peinado, corte moderno y cómodo.', category: 'Poleras', unit: 'Prenda', usdPrice: 12, usdCost: 6.5, stock: 24, minStock: 5, emoji: '👕', bgFrom: '#0284c7', bgTo: '#1e3a8a' },
    { name: 'Jean Clásico Slim Fit', description: 'Pantalón denim elástico de alta durabilidad y calce perfecto.', category: 'Pantalones', unit: 'Prenda', usdPrice: 24, usdCost: 14, stock: 18, minStock: 4, emoji: '👖', bgFrom: '#1d4ed8', bgTo: '#1e3a8a' },
    { name: 'Zapatillas Urbanas Blancas', description: 'Calzado liviano con suela antideslizante para uso diario.', category: 'Calzado', unit: 'Par', usdPrice: 35, usdCost: 21, stock: 12, minStock: 3, emoji: '👟', bgFrom: '#0f172a', bgTo: '#334155' },
    { name: 'Chaqueta / Hoodie Abrigado', description: 'Sudadera con capucha y bolsillo canguro, felpa suave.', category: 'Abrigos', unit: 'Prenda', usdPrice: 22, usdCost: 12.5, stock: 15, minStock: 4, emoji: '🧥', bgFrom: '#6366f1', bgTo: '#3730a3' },
    { name: 'Gorra Deportiva Ajustable', description: 'Gorra clásica respirable con visera curva.', category: 'Accesorios', unit: 'Unidad', usdPrice: 8, usdCost: 4, stock: 25, minStock: 5, emoji: '🧢', bgFrom: '#14b8a6', bgTo: '#0f766e' },
  ],
  liquor: [
    { name: 'Cerveza Rubia Pack x6', description: 'Six-pack de cerveza lager en lata 355ml bien fría.', category: 'Cervezas', unit: 'Six-Pack', usdPrice: 6.5, usdCost: 4.5, stock: 40, minStock: 8, emoji: '🍺', bgFrom: '#f59e0b', bgTo: '#b45309' },
    { name: 'Vino Tinto Reserva 750ml', description: 'Vino tinto de cuerpo medio ideal para carnes y reuniones.', category: 'Vinos', unit: 'Botella', usdPrice: 11, usdCost: 7.2, stock: 24, minStock: 5, emoji: '🍷', bgFrom: '#9f1239', bgTo: '#4c0519' },
    { name: 'Fernet / Licor Herbal 750ml', description: 'Botella clásica para preparar tragos con gaseosa cola.', category: 'Licores', unit: 'Botella', usdPrice: 14, usdCost: 9.5, stock: 20, minStock: 4, emoji: '🥃', bgFrom: '#334155', bgTo: '#0f172a' },
    { name: 'Ron Añejo 750ml', description: 'Ron suave añejado en barrica de roble.', category: 'Destilados', unit: 'Botella', usdPrice: 13, usdCost: 8.8, stock: 18, minStock: 4, emoji: '🍾', bgFrom: '#b45309', bgTo: '#78350f' },
    { name: 'Hielo en Cubos Bolsa 3kg', description: 'Bolsa de hielo purificado listo para tus bebidas.', category: 'Complementos', unit: 'Unidad', usdPrice: 1.5, usdCost: 0.7, stock: 30, minStock: 6, emoji: '🧊', bgFrom: '#0ea5e9', bgTo: '#0369a1' },
  ],
  general: [
    { name: 'Producto Estrella 1', description: 'Artículo de ejemplo listo para vender, editar o personalizar.', category: 'Destacados', unit: 'Unidad', usdPrice: 8, usdCost: 5, stock: 25, minStock: 5, emoji: '🛍️', bgFrom: '#0284c7', bgTo: '#1d4ed8' },
    { name: 'Producto Popular 2', description: 'Producto de muestra con stock inicial y precio en tu moneda.', category: 'General', unit: 'Unidad', usdPrice: 12, usdCost: 7.5, stock: 20, minStock: 5, emoji: '📦', bgFrom: '#10b981', bgTo: '#047857' },
    { name: 'Combo Especial 3', description: 'Paquete promocional de prueba para tu Pantalla Cliente y POS.', category: 'Combos', unit: 'Paquete', usdPrice: 18, usdCost: 11, stock: 15, minStock: 4, emoji: '🎁', bgFrom: '#8b5cf6', bgTo: '#5b21b6' },
    { name: 'Artículo Esencial 4', description: 'Puedes cambiar su foto, precio o eliminarlo cuando quieras.', category: 'General', unit: 'Unidad', usdPrice: 5, usdCost: 3, stock: 30, minStock: 5, emoji: '⭐', bgFrom: '#f59e0b', bgTo: '#b45309' },
    { name: 'Accesorio Práctico 5', description: 'Artículo de ejemplo con código SKU generado automáticamente.', category: 'Accesorios', unit: 'Unidad', usdPrice: 9.5, usdCost: 5.5, stock: 20, minStock: 5, emoji: '🏷️', bgFrom: '#ec4899', bgTo: '#9d174d' },
  ],
};

export async function seedDefaultProductsForBusiness(params: {
  businessId: string;
  businessType?: string | null;
  currency?: string | null;
}): Promise<number> {
  const { businessId, businessType, currency } = params;
  if (!businessId) return 0;

  // Verificar si ya tiene productos para nunca duplicar
  const { count } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', businessId);

  if ((count ?? 0) > 0) return 0;

  const kind = normalizeBusinessKind(businessType);
  const templates = TEMPLATES_BY_KIND[kind] || TEMPLATES_BY_KIND.general;
  const curr = currency || 'BOB';

  // Crear categorías únicas del rubro si no existen
  const categoryNames = Array.from(new Set(templates.map((t) => t.category)));
  const categoryMap = new Map<string, string>();

  const { data: existingCats } = await supabase
    .from('categories')
    .select('id, name')
    .eq('business_id', businessId);

  (existingCats || []).forEach((c: { id: string; name: string }) => {
    categoryMap.set(c.name.toLowerCase(), c.id);
  });

  const missingCats = categoryNames.filter((name) => !categoryMap.has(name.toLowerCase()));
  if (missingCats.length > 0) {
    const { data: insertedCats } = await supabase
      .from('categories')
      .insert(
        missingCats.map((name) => ({
          business_id: businessId,
          name,
          is_active: true,
        }))
      )
      .select('id, name');

    (insertedCats || []).forEach((c: { id: string; name: string }) => {
      categoryMap.set(c.name.toLowerCase(), c.id);
    });
  }

  const rows = templates.map((tpl, idx) => ({
    business_id: businessId,
    category_id: categoryMap.get(tpl.category.toLowerCase()) || null,
    name: tpl.name,
    description: tpl.description,
    unit: tpl.unit,
    sku: `DEMO-${kind.slice(0, 3).toUpperCase()}-${String(idx + 1).padStart(2, '0')}`,
    sale_price: convertPrice(tpl.usdPrice, curr),
    cost_price: convertPrice(tpl.usdCost, curr),
    stock: tpl.stock,
    min_stock: tpl.minStock,
    image_url: buildProductImageDataUrl(tpl.name, tpl.category, tpl.emoji, tpl.bgFrom, tpl.bgTo),
    is_active: true,
  }));

  const { error } = await supabase.from('products').insert(rows);
  if (error) {
    console.error('Error seeding default products:', error);
    return 0;
  }

  return rows.length;
}
