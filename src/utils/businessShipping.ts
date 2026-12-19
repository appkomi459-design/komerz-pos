import { normalizeBusinessKind } from '@/utils/businessUnits';

export interface BusinessShippingConfig {
  label: string;
  methods: string[];
  defaultMethod: string;
  driverLabel: string;
  driverPlaceholder: string;
  vehicleLabel: string;
  vehiclePlaceholder: string;
  addressPlaceholder: string;
  cargoPlaceholder: string;
}

export function getBusinessShippingConfig(businessType?: string | null): BusinessShippingConfig {
  const kind = normalizeBusinessKind(businessType);
  switch (kind) {
    case 'hardware':
      return {
        label: 'Ferretería / Construcción',
        methods: ['Camión', 'Volqueta', 'Camioneta', 'Flete Externo', 'Retiro en Tienda'],
        defaultMethod: 'Camión',
        driverLabel: 'Chofer / Transportista',
        driverPlaceholder: 'Nombre del chofer',
        vehicleLabel: 'Placa / Tipo de Vehículo',
        vehiclePlaceholder: 'Ej. 4521-ABC · Volqueta',
        addressPlaceholder: 'Ej. Obra Av. Cristo Redentor Km 8, Lote 12',
        cargoPlaceholder: 'Ej. 40 cajas cerámica 60x60, 20 bolsas cemento, 500 ladrillos',
      };
    case 'restaurant':
      return {
        label: 'Restaurante / Cafetería',
        methods: ['Moto Delivery', 'Repartidor Propio', 'App Externa', 'Para Llevar / Retiro'],
        defaultMethod: 'Moto Delivery',
        driverLabel: 'Repartidor / Motorizado',
        driverPlaceholder: 'Nombre del repartidor',
        vehicleLabel: 'N° Orden / Moto',
        vehiclePlaceholder: 'Ej. Orden #12 · Moto Roja',
        addressPlaceholder: 'Ej. Calle 5 #24, casa portón negro',
        cargoPlaceholder: 'Ej. 2 Pollos a la brasa, 1 Coca-Cola 2L, cubiertos',
      };
    case 'pharmacy':
      return {
        label: 'Farmacia / Salud',
        methods: ['Moto Express', 'Delivery Programado', 'Retiro en Farmacia'],
        defaultMethod: 'Moto Express',
        driverLabel: 'Repartidor',
        driverPlaceholder: 'Nombre del mensajero',
        vehicleLabel: 'Referencia / Moto',
        vehiclePlaceholder: 'Ej. Bolsa sellada #04',
        addressPlaceholder: 'Ej. Barrio Equipetrol, Calle 3 #18',
        cargoPlaceholder: 'Ej. 2 cajas Paracetamol, 1 Jarabe (cadena fría)',
      };
    case 'dermocosmetics':
      return {
        label: 'Dermocosmética / Belleza',
        methods: ['Moto Express', 'Delivery Programado', 'Retiro en Tienda'],
        defaultMethod: 'Moto Express',
        driverLabel: 'Repartidor',
        driverPlaceholder: 'Nombre del mensajero',
        vehicleLabel: 'Referencia / Pedido',
        vehiclePlaceholder: 'Ej. Bolsa regalo #08',
        addressPlaceholder: 'Ej. Barrio Equipetrol, Calle 3 #18',
        cargoPlaceholder: 'Ej. 1 Sérum Vitamina C, 1 Protector Solar FPS 50+',
      };
    case 'electronics':
      return {
        label: 'Tecnología / Celulares y Computación',
        methods: ['Moto Express', 'Courier / Encomienda', 'Retiro en Tienda'],
        defaultMethod: 'Moto Express',
        driverLabel: 'Repartidor / Mensajero',
        driverPlaceholder: 'Nombre del repartidor',
        vehicleLabel: 'Referencia / Guía',
        vehiclePlaceholder: 'Ej. Paquete sellado #14',
        addressPlaceholder: 'Ej. Av. Central #450, Oficina 3B',
        cargoPlaceholder: 'Ej. 2 Cargadores 20W, 1 Mouse inalámbrico, 1 Cable USB-C',
      };
    case 'minimarket':
      return {
        label: 'Minimarket / Tienda',
        methods: ['Moto Delivery', 'Auto / Furgón', 'Retiro en Tienda'],
        defaultMethod: 'Moto Delivery',
        driverLabel: 'Repartidor',
        driverPlaceholder: 'Nombre del repartidor',
        vehicleLabel: 'Bultos / Vehículo',
        vehiclePlaceholder: 'Ej. 3 bolsas + 1 fardo agua',
        addressPlaceholder: 'Ej. Condominio Las Palmas, Torre B Depto 4',
        cargoPlaceholder: 'Ej. 1 fardo agua, 5 kg arroz, 2 aceites',
      };
    case 'butchery':
      return {
        label: 'Carnicería / Frigorífico',
        methods: ['Moto Delivery', 'Transporte Refrigerado', 'Camioneta', 'Retiro en Local'],
        defaultMethod: 'Moto Delivery',
        driverLabel: 'Repartidor / Chofer',
        driverPlaceholder: 'Nombre del repartidor',
        vehicleLabel: 'Conservadora / Placa',
        vehiclePlaceholder: 'Ej. Conservadora #2',
        addressPlaceholder: 'Ej. Churrasquería / Domicilio Av. Busch',
        cargoPlaceholder: 'Ej. 10 kg Punta de S, 5 kg Chorizo',
      };
    case 'bakery':
      return {
        label: 'Panadería / Pastelería',
        methods: ['Moto Delivery', 'Auto (Tortas)', 'Retiro en Local'],
        defaultMethod: 'Auto (Tortas)',
        driverLabel: 'Repartidor',
        driverPlaceholder: 'Nombre del repartidor',
        vehicleLabel: 'Cuidado / Vehículo',
        vehiclePlaceholder: 'Ej. Frágil - Torta 2 pisos',
        addressPlaceholder: 'Ej. Salón de Eventos Los Tajibos',
        cargoPlaceholder: 'Ej. 1 Torta 3 leches 30 porciones, 50 cuñapés',
      };
    case 'icecream':
      return {
        label: 'Heladería / Postres',
        methods: ['Moto Delivery (Térmico)', 'Repartidor Propio', 'Retiro en Local'],
        defaultMethod: 'Moto Delivery (Térmico)',
        driverLabel: 'Repartidor',
        driverPlaceholder: 'Nombre del motorizado',
        vehicleLabel: 'Mochila Térmica',
        vehiclePlaceholder: 'Ej. Térmica #1 + hielo seco',
        addressPlaceholder: 'Ej. Calle Sucre #110',
        cargoPlaceholder: 'Ej. 2 Potes 1 kg Chocolate/Frutilla, 6 conos',
      };
    case 'clothing':
      return {
        label: 'Ropa / Boutique',
        methods: ['Delivery Urbano', 'Encomienda / Flota', 'Courier Express', 'Retiro en Tienda'],
        defaultMethod: 'Delivery Urbano',
        driverLabel: 'Repartidor / Agencia',
        driverPlaceholder: 'Nombre o empresa (ej. Trans Copacabana)',
        vehicleLabel: 'N° Guía / Tracking',
        vehiclePlaceholder: 'Ej. Guía #004521 · Destino Cochabamba',
        addressPlaceholder: 'Ej. Terminal Bimodal / Dirección cliente',
        cargoPlaceholder: 'Ej. 2 Poleras M negras, 1 Jean talla 40',
      };
    case 'liquor':
      return {
        label: 'Licorería / Bebidas',
        methods: ['Moto Delivery', 'Camioneta (Cajas)', 'Retiro en Local'],
        defaultMethod: 'Moto Delivery',
        driverLabel: 'Repartidor',
        driverPlaceholder: 'Nombre del repartidor',
        vehicleLabel: 'Vehículo / Placa',
        vehiclePlaceholder: 'Ej. Moto #2 / Camioneta',
        addressPlaceholder: 'Ej. Quinta / Domicilio Zona Norte',
        cargoPlaceholder: 'Ej. 3 cajas Paceña, 2 Fernet Branca, 2 bolsas hielo',
      };
    default:
      return {
        label: 'Comercio General',
        methods: ['Moto Delivery', 'Camioneta / Furgón', 'Encomienda / Flota', 'Retiro en Tienda'],
        defaultMethod: 'Moto Delivery',
        driverLabel: 'Chofer / Repartidor',
        driverPlaceholder: 'Nombre de quien entrega',
        vehicleLabel: 'Placa / N° Guía',
        vehiclePlaceholder: 'Ej. Placa o N° guía',
        addressPlaceholder: 'Dirección de entrega o destino',
        cargoPlaceholder: 'Detalle de productos o paquetes a enviar',
      };
  }
}
