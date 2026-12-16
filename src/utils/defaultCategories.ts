import type { BusinessType } from '@/types';

export interface SuggestedCategory {
  name: string;
  description: string;
}

export const BUSINESS_TYPE_LABELS: Record<string, string> = {
  clothing: 'Tienda de Ropa y Calzado',
  shoes: 'Zapatería / Calzado',
  minimarket: 'Minimarket / Supermercado',
  hardware: 'Ferretería / Construcción',
  pharmacy: 'Farmacia / Droguería',
  restaurant: 'Restaurante / Cafetería',
  bakery: 'Panadería / Pastelería',
  icecream: 'Heladería / Gelatería',
  butchery: 'Carnicería / Frigorífico',
  liquor: 'Licorería / Bebidas',
  retail: 'Comercio General / Retail',
  general: 'Otro Giro Comercial',
};

export const SUGGESTED_CATEGORIES_BY_TYPE: Record<BusinessType | string, SuggestedCategory[]> = {
  clothing: [
    { name: 'Camisas y Poleras', description: 'Prendas superiores para toda ocasión' },
    { name: 'Pantalones y Jeans', description: 'Pantalones casuales, formales y denim' },
    { name: 'Vestidos y Faldas', description: 'Diseños casuales y de fiesta' },
    { name: 'Calzado', description: 'Zapatillas, zapatos y sandalias' },
    { name: 'Accesorios', description: 'Cinturones, gorras, bolsos y más' },
    { name: 'Ropa Deportiva', description: 'Conjuntos y prendas fitness' },
    { name: 'Niños', description: 'Moda infantil y juvenil' },
    { name: 'Ofertas', description: 'Prendas en promoción y liquidación' },
  ],
  shoes: [
    { name: 'Zapatillas / Tenis', description: 'Calzado urbano y deportivo' },
    { name: 'Zapatos Casuales', description: 'Mocasines, oxfords y uso diario' },
    { name: 'Zapatos Formales', description: 'Vestir, tacos y eventos' },
    { name: 'Botas y Botines', description: 'Cuero, sintético e invierno' },
    { name: 'Sandalias y Ojotas', description: 'Verano y descanso' },
    { name: 'Calzado Infantil', description: 'Niños, niñas y escolar' },
    { name: 'Accesorios', description: 'Plantillas, cordones, medias y cremas' },
    { name: 'Ofertas', description: 'Pares en promoción y liquidación' },
  ],
  minimarket: [
    { name: 'Bebidas', description: 'Gaseosas, aguas, jugos y energizantes' },
    { name: 'Abarrotes', description: 'Arroz, fideos, aceites y despensa' },
    { name: 'Lácteos y Huevos', description: 'Leche, quesos, yogures y huevos' },
    { name: 'Snacks y Dulces', description: 'Galletas, papas, chocolates y golosinas' },
    { name: 'Panadería', description: 'Pan fresco, masitas y bollería' },
    { name: 'Limpieza', description: 'Detergentes, desinfectantes y hogar' },
    { name: 'Cuidado Personal', description: 'Higiene diaria, jabones y shampoo' },
    { name: 'Congelados', description: 'Carnes, helados y alimentos congelados' },
  ],
  hardware: [
    { name: 'Herramientas Manuales', description: 'Martillos, llaves, destornilladores' },
    { name: 'Herramientas Eléctricas', description: 'Taladros, amoladoras y sierras' },
    { name: 'Pinturas y Brochas', description: 'Esmaltes, látex, rodillos y solventes' },
    { name: 'Plomería', description: 'Tubos PVC, llaves de paso y grifería' },
    { name: 'Electricidad', description: 'Cables, focos, tomas e interruptores' },
    { name: 'Tornillería y Clavos', description: 'Pernos, tuercas, tarugos y clavos' },
    { name: 'Materiales de Construcción', description: 'Cemento, adhesivos y acabados' },
    { name: 'Seguridad Industrial', description: 'Guantes, cascos, lentes y botas' },
  ],
  pharmacy: [
    { name: 'Medicamentos', description: 'Fármacos de venta libre y con receta' },
    { name: 'Analgésicos y Fiebre', description: 'Alivio rápido para dolor y resfrío' },
    { name: 'Vitaminas y Suplementos', description: 'Multivitamínicos y defensas' },
    { name: 'Cuidado Personal', description: 'Higiene, desodorantes y cuidado bucal' },
    { name: 'Bebé y Maternidad', description: 'Pañales, fórmulas y cuidado infantil' },
    { name: 'Primeros Auxilios', description: 'Vendas, alcohol, gasas y curitas' },
    { name: 'Dermocosmética', description: 'Cuidado facial, bloqueadores y cremas' },
    { name: 'Equipos Médicos', description: 'Termómetros, tensiómetros y más' },
  ],
  restaurant: [
    { name: 'Entradas', description: 'Aperitivos y porciones para compartir' },
    { name: 'Platos Fuertes', description: 'Especialidades de la casa y almuerzos' },
    { name: 'Hamburguesas y Sandwiches', description: 'Opciones rápidas y combos' },
    { name: 'Bebidas Frías', description: 'Jugos naturales, gaseosas y limonadas' },
    { name: 'Cafés y Bebidas Calientes', description: 'Espresso, capuccino, té e infusiones' },
    { name: 'Postres', description: 'Tortas, helados y dulces del día' },
    { name: 'Combos', description: 'Menús armados con bebida incluida' },
    { name: 'Extras', description: 'Guarniciones, salsas y adicionales' },
  ],
  bakery: [
    { name: 'Panes Artesanales', description: 'Pan del día, integral y baguettes' },
    { name: 'Tortas y Pasteles', description: 'Tortas enteras y por porción' },
    { name: 'Masitas y Facturas', description: 'Medialunas, empanadas dulces y rollos' },
    { name: 'Galletas', description: 'Galletas caseras y surtidas' },
    { name: 'Bocaditos Salados', description: 'Empanadas, cuñapés y salteñas' },
    { name: 'Bebidas Calientes', description: 'Café, chocolate caliente y té' },
    { name: 'Jugos y Gaseosas', description: 'Acompañamientos fríos' },
    { name: 'Pedidos Especiales', description: 'Tortas personalizadas y eventos' },
  ],
  icecream: [
    { name: 'Helados en Cono', description: 'Conos simples, dobles y barquillos' },
    { name: 'Helados en Vaso', description: 'Vasos chicos, medianos y grandes' },
    { name: 'Potes por Kilo', description: 'Para llevar: 1/4 kg, 1/2 kg y 1 kg' },
    { name: 'Paletas', description: 'Paletas de crema y de fruta natural' },
    { name: 'Malteadas y Batidos', description: 'Milkshakes y smoothies helados' },
    { name: 'Postres Helados', description: 'Copas especiales, banana split y tortas' },
    { name: 'Toppings y Extras', description: 'Chispas, salsas, frutas y galletas' },
    { name: 'Bebidas', description: 'Agua, gaseosas y cafés' },
  ],
  butchery: [
    { name: 'Carne de Res', description: 'Cortes de primera, molida y para guiso' },
    { name: 'Pollo y Aves', description: 'Pollo entero, pechuga, muslos y alitas' },
    { name: 'Cerdo', description: 'Chuletas, costillas y lomo de cerdo' },
    { name: 'Embutidos', description: 'Chorizos, salchichas y fiambres' },
    { name: 'Cortes Parrilleros', description: 'Bife, tira de asado, picaña y vacío' },
    { name: 'Menudencias', description: 'Hígado, corazón y cortes especiales' },
    { name: 'Carbón y Condimentos', description: 'Carbón, sal parrillera y adobos' },
    { name: 'Congelados', description: 'Hamburguesas, milanesas y nuggets' },
  ],
  liquor: [
    { name: 'Cervezas', description: 'Botellas, latas, packs y cajas' },
    { name: 'Vinos y Espumantes', description: 'Tintos, blancos, rosados y champañas' },
    { name: 'Licores y Destilados', description: 'Whisky, ron, vodka, fernet y singani' },
    { name: 'Gaseosas y Aguas', description: 'Refrescos, energizantes y mezcladores' },
    { name: 'Combos y Promociones', description: 'Paquetes con hielo o mezcladores' },
    { name: 'Hielo y Vasos', description: 'Bolsas de hielo, vasos y descartables' },
    { name: 'Snacks', description: 'Papas, maní, piqueos y cigarros' },
    { name: 'Envases Retornables', description: 'Cajas y botellas sujetas a devolución' },
  ],
  retail: [
    { name: 'Destacados', description: 'Productos más buscados de la tienda' },
    { name: 'Novedades', description: 'Lo último que llegó al catálogo' },
    { name: 'Hogar', description: 'Artículos prácticos para el hogar' },
    { name: 'Tecnología', description: 'Accesorios, cables y gadgets' },
    { name: 'Accesorios', description: 'Complementos y uso diario' },
    { name: 'Regalos', description: 'Detalles listos para obsequiar' },
    { name: 'Papelería', description: 'Cuadernos, útiles y oficina' },
    { name: 'Promociones', description: 'Descuentos y combos especiales' },
  ],
  general: [
    { name: 'Productos Principales', description: 'Artículos principales del negocio' },
    { name: 'Novedades', description: 'Nuevos ingresos al inventario' },
    { name: 'Accesorios', description: 'Complementos y repuestos' },
    { name: 'Servicios', description: 'Servicios adicionales disponibles' },
    { name: 'Combos', description: 'Paquetes con precio especial' },
    { name: 'Ofertas', description: 'Productos en promoción' },
  ],
};

export function getSuggestedCategoriesForBusiness(businessType?: string | null): SuggestedCategory[] {
  const key = (businessType || 'general').toLowerCase();
  return SUGGESTED_CATEGORIES_BY_TYPE[key] || SUGGESTED_CATEGORIES_BY_TYPE.general;
}
