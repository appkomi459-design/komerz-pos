import React from 'react';
import {
  Scale,
  UtensilsCrossed,
  Shirt,
  Pill,
  ShoppingBag,
  Wrench,
  Croissant,
  IceCream2,
  Store,
  Sparkles,
  Printer,
  Plus,
  Check,
  X,
  Settings2,
  Receipt,
} from 'lucide-react';
import type { BusinessType } from '@/types';

export interface BusinessModeBarProps {
  currentType: BusinessType | string;
  onTypeChange?: (newType: BusinessType) => void;
  // Butcher / Weight state
  selectedWeight: number | null;
  onSelectWeight: (weight: number | null) => void;
  onOpenScaleModal: () => void;
  // Restaurant state
  selectedTable: string;
  onSelectTable: (table: string) => void;
  onPrintKitchenOrder?: () => void;
  onPrintOrderTicket?: () => void;
  hasItemsInCart?: boolean;
  tables?: string[];
  occupiedTables?: Record<string, { count: number; total: number }>;
  onAddTable?: (tableName?: string) => void;
  onRemoveTable?: (tableName: string) => void;
  // Clothing state
  selectedSize: string | null;
  onSelectSize: (size: string | null) => void;
  selectedColor: string | null;
  onSelectColor: (color: string | null) => void;
  // Pharmacy / Category filter
  onQuickFilter?: (term: string) => void;
  // Hardware / Unit
  selectedUnit?: string;
  onSelectUnit?: (unit: string) => void;
  // Minimarket / Pack mode
  packDiscountActive?: boolean;
  onTogglePackDiscount?: () => void;
}

export const BUSINESS_CONFIGS: Record<
  string,
  {
    name: string;
    icon: React.ElementType;
    badgeColor: string;
    description: string;
  }
> = {
  butchery: {
    name: 'Carnicería / Frigorífico',
    icon: Scale,
    badgeColor: 'from-rose-500 to-red-600',
    description: 'Balanza electrónica, cortes por kilo y cálculo exacto de peso.',
  },
  restaurant: {
    name: 'Restaurante / Cafetería',
    icon: UtensilsCrossed,
    badgeColor: 'from-amber-500 to-orange-600',
    description: 'Control de mesas, salón, comandas a cocina y delivery.',
  },
  clothing: {
    name: 'Tienda de Ropa & Calzado',
    icon: Shirt,
    badgeColor: 'from-purple-500 to-indigo-600',
    description: 'Gestión por tallas, colores y variantes de prendas.',
  },
  pharmacy: {
    name: 'Farmacia / Droguería',
    icon: Pill,
    badgeColor: 'from-teal-500 to-emerald-600',
    description: 'Búsqueda por principio activo, control de lote y recetas.',
  },
  minimarket: {
    name: 'Minimarket / Supermercado',
    icon: ShoppingBag,
    badgeColor: 'from-blue-500 to-cyan-600',
    description: 'Escaneo de código de barras rápido y ventas por pack.',
  },
  hardware: {
    name: 'Ferretería / Construcción',
    icon: Wrench,
    badgeColor: 'from-amber-600 to-yellow-600',
    description: 'Venta fraccionada por metros, kilos, bolsas y mayorista.',
  },
  bakery: {
    name: 'Panadería / Pastelería',
    icon: Croissant,
    badgeColor: 'from-orange-500 to-amber-600',
    description: 'Ventas por pieza horneada o por peso en balanza.',
  },
  icecream: {
    name: 'Heladería / Gelatería',
    icon: IceCream2,
    badgeColor: 'from-pink-500 to-rose-500',
    description: 'Presentaciones en cono, vaso y selección de sabores.',
  },
  retail: {
    name: 'Comercio General / Retail',
    icon: Store,
    badgeColor: 'from-emerald-500 to-teal-600',
    description: 'Punto de venta versátil para todo tipo de productos.',
  },
};

export const BusinessModeBar: React.FC<BusinessModeBarProps> = ({
  currentType,
  selectedWeight,
  onSelectWeight,
  onOpenScaleModal,
  selectedTable,
  onSelectTable,
  onPrintKitchenOrder,
  onPrintOrderTicket,
  hasItemsInCart = false,
  selectedSize,
  onSelectSize,
  selectedColor,
  onSelectColor,
  onQuickFilter,
  selectedUnit = 'UND',
  onSelectUnit,
  packDiscountActive = false,
  onTogglePackDiscount,
  tables,
  occupiedTables,
  onAddTable,
  onRemoveTable,
}) => {
  const [manageTables, setManageTables] = React.useState(false);
  const [newTableName, setNewTableName] = React.useState('');

  // Normalizar el tipo de negocio
  const normalizedType =
    currentType in BUSINESS_CONFIGS ? currentType : 'retail';
  const config = BUSINESS_CONFIGS[normalizedType] || BUSINESS_CONFIGS.retail;
  const IconComponent = config.icon;

  return (
    <div className="w-full bg-white dark:bg-[#181615] rounded-2xl border-2 border-slate-200 dark:border-zinc-800 p-3 shadow-sm space-y-2.5 transition-all">
      {/* Cabecera del Modo Activo */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <div
            className={`w-7 h-7 rounded-xl bg-gradient-to-br ${config.badgeColor} text-white flex items-center justify-center shadow-xs`}
          >
            <IconComponent className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black text-slate-900 dark:text-zinc-100 uppercase tracking-wider">
                Modo {config.name}
              </span>
              <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold px-1.5 py-0.2 rounded-md">
                Activo
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium hidden sm:block">
              {config.description}
            </p>
          </div>
        </div>

        {/* Botones especiales para restaurante (Ticket de Orden + Comanda) */}
        {normalizedType === 'restaurant' && (onPrintOrderTicket || onPrintKitchenOrder) && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {onPrintOrderTicket && (
              <button
                type="button"
                onClick={onPrintOrderTicket}
                disabled={!hasItemsInCart}
                className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                  hasItemsInCart
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 active:scale-95'
                    : 'bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed'
                }`}
                title="Imprimir Ticket de Orden con número, pedido y total para el cliente"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Ticket de Orden</span>
              </button>
            )}
            {onPrintKitchenOrder && (
              <button
                type="button"
                onClick={onPrintKitchenOrder}
                disabled={!hasItemsInCart}
                className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                  hasItemsInCart
                    ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/20 active:scale-95'
                    : 'bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed'
                }`}
                title="Imprimir ticket para cocineros (sin precios)"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Comanda Cocina</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* CONTROLES ESPECÍFICOS SEGÚN EL RUBRO                          */}
      {/* ───────────────────────────────────────────────────────────── */}

      {/* 1. CARNICERÍA / PANADERÍA: Selector de Peso y Balanza */}
      {(normalizedType === 'butchery' || normalizedType === 'bakery') && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[11px] font-black uppercase text-slate-500 dark:text-zinc-400 flex items-center gap-1 pr-1">
            <Scale className="w-3.5 h-3.5 text-rose-500" />
            Pesaje:
          </span>

          {[
            { label: '¼ kg (250g)', val: 0.25 },
            { label: '½ kg (500g)', val: 0.5 },
            { label: '¾ kg (750g)', val: 0.75 },
            { label: '1 kg', val: 1.0 },
            { label: '1.5 kg', val: 1.5 },
            { label: '2 kg', val: 2.0 },
          ].map((w) => {
            const isSelected = selectedWeight === w.val;
            return (
              <button
                key={w.val}
                type="button"
                onClick={() => onSelectWeight(isSelected ? null : w.val)}
                className={`px-2.5 py-1 rounded-lg font-black text-[11px] transition-all cursor-pointer active:scale-95 ${
                  isSelected
                    ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/30 ring-2 ring-rose-400'
                    : 'bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200'
                }`}
              >
                {w.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenScaleModal}
            className="px-2.5 py-1 rounded-lg font-black text-[11px] bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100 transition-all cursor-pointer flex items-center gap-1 ml-auto"
          >
            <Plus className="w-3 h-3" />
            <span>Peso Exacto...</span>
          </button>
        </div>
      )}

      {/* 2. RESTAURANTE: Selector de Mesas / Ubicación (con estado Ocupada/Libre y mesas dinámicas) */}
      {normalizedType === 'restaurant' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] font-black uppercase text-slate-500 dark:text-zinc-400 flex items-center gap-1 pr-1">
              <UtensilsCrossed className="w-3.5 h-3.5 text-amber-500" />
              Mesas:
            </span>

            {(tables && tables.length > 0
              ? tables
              : ['Mesa 1', 'Mesa 2', 'Mesa 3', 'Mesa 4', 'Mesa 5', 'Barra', '🛵 Delivery', '🛍️ Para Llevar']
            ).map((tbl) => {
              const isSelected = selectedTable === tbl;
              const occ = occupiedTables?.[tbl];
              const isOccupied = Boolean(occ && occ.count > 0);
              return (
                <div key={tbl} className="inline-flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectTable(tbl)}
                    className={`px-2.5 py-1 rounded-lg font-black text-[11px] transition-all cursor-pointer active:scale-95 inline-flex items-center gap-1.5 border ${
                      isSelected
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/30 ring-2 ring-amber-300'
                        : isOccupied
                        ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700 hover:bg-rose-100'
                        : 'bg-slate-100 dark:bg-zinc-800 border-transparent hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200'
                    }`}
                    title={isOccupied ? `Ocupada (${occ?.count} items)` : 'Mesa libre'}
                  >
                    {isOccupied && (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isSelected ? 'bg-white animate-pulse' : 'bg-rose-500 animate-pulse'
                        }`}
                      />
                    )}
                    <span>{tbl}</span>
                    {isOccupied && (
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono ${
                          isSelected
                            ? 'bg-white/25 text-white'
                            : 'bg-rose-200/80 dark:bg-rose-900 text-rose-800 dark:text-rose-200'
                        }`}
                      >
                        {occ?.count}
                      </span>
                    )}
                  </button>
                  {manageTables && onRemoveTable && !isOccupied && !['Barra', '🛵 Delivery', '🛍️ Para Llevar'].includes(tbl) && (
                    <button
                      type="button"
                      onClick={() => onRemoveTable(tbl)}
                      className="p-1 rounded-md text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      title={`Quitar ${tbl}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}

            {onAddTable && (
              <button
                type="button"
                onClick={() => onAddTable()}
                className="px-2.5 py-1 rounded-lg font-black text-[11px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 cursor-pointer inline-flex items-center gap-1"
                title="Agregar una mesa más"
              >
                <Plus className="w-3 h-3" />
                <span>Mesa</span>
              </button>
            )}

            {(onAddTable || onRemoveTable) && (
              <button
                type="button"
                onClick={() => setManageTables((v) => !v)}
                className={`p-1.5 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                  manageTables
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-slate-50 dark:bg-zinc-800 text-slate-500 border-slate-200 dark:border-zinc-700 hover:text-slate-800'
                }`}
                title="Agregar mesa con nombre o quitar mesas"
              >
                <Settings2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {manageTables && onAddTable && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-100 dark:border-zinc-800">
              <input
                type="text"
                value={newTableName}
                onChange={(e) => setNewTableName(e.target.value)}
                placeholder="Ej. Mesa 10, Terraza, Salón VIP..."
                className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-800 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => {
                  if (newTableName.trim()) {
                    onAddTable(newTableName.trim());
                    setNewTableName('');
                  }
                }}
                className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-black cursor-pointer"
              >
                Agregar
              </button>
              <span className="text-[10px] text-slate-400 font-medium">
                Las mesas con punto rojo están ocupadas con pedido abierto.
              </span>
            </div>
          )}
        </div>
      )}

      {/* 3. TIENDA DE ROPA: Selector de Tallas y Colores */}
      {normalizedType === 'clothing' && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] font-black uppercase text-slate-500 dark:text-zinc-400 flex items-center gap-1 pr-1">
              <Shirt className="w-3.5 h-3.5 text-purple-500" />
              Talla:
            </span>
            {['XS', 'S', 'M', 'L', 'XL', 'XXL', '36', '38', '40', '42'].map(
              (sz) => {
                const isSelected = selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onSelectSize(isSelected ? null : sz)}
                    className={`px-2 py-0.5 rounded-md font-black text-[11px] transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200'
                    }`}
                  >
                    {sz}
                  </button>
                );
              }
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[11px] font-black uppercase text-slate-500 dark:text-zinc-400 flex items-center gap-1 pr-1">
              Color:
            </span>
            {['Negro', 'Blanco', 'Azul', 'Rojo', 'Beige', 'Gris', 'Verde'].map(
              (col) => {
                const isSelected = selectedColor === col;
                return (
                  <button
                    key={col}
                    type="button"
                    onClick={() => onSelectColor(isSelected ? null : col)}
                    className={`px-2 py-0.5 rounded-md font-bold text-[11px] transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200'
                    }`}
                  >
                    {col}
                  </button>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* 4. FARMACIA: Filtro Rápido de Categoría Terapéutica */}
      {normalizedType === 'pharmacy' && onQuickFilter && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[11px] font-black uppercase text-slate-500 dark:text-zinc-400 flex items-center gap-1 pr-1">
            <Pill className="w-3.5 h-3.5 text-teal-500" />
            Acceso Rápido:
          </span>
          {[
            'Analgésicos',
            'Antibióticos',
            'Gripe / Tos',
            'Vitaminas',
            'Cuidado Personal',
            'Inyectables',
          ].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onQuickFilter(cat)}
              className="px-2.5 py-1 rounded-lg font-bold text-[11px] bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-900/60 hover:bg-teal-100 transition-all cursor-pointer"
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* 5. MINIMARKET: Modo Escáner y Packs */}
      {normalizedType === 'minimarket' && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[11px] font-black uppercase text-slate-500 dark:text-zinc-400 flex items-center gap-1 pr-1">
            <ShoppingBag className="w-3.5 h-3.5 text-blue-500" />
            Opciones:
          </span>

          <span className="px-2.5 py-1 rounded-lg font-bold text-[11px] bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-blue-500" />
            Lector de Código de Barras Listo
          </span>

          {onTogglePackDiscount && (
            <button
              type="button"
              onClick={onTogglePackDiscount}
              className={`px-2.5 py-1 rounded-lg font-black text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                packDiscountActive
                  ? 'bg-blue-600 text-white shadow-sm ring-2 ring-blue-300'
                  : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200'
              }`}
            >
              <Check className="w-3 h-3" />
              <span>Precio x Pack / Docena (-10%)</span>
            </button>
          )}
        </div>
      )}

      {/* 6. FERRETERÍA: Unidades Fraccionadas */}
      {normalizedType === 'hardware' && onSelectUnit && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[11px] font-black uppercase text-slate-500 dark:text-zinc-400 flex items-center gap-1 pr-1">
            <Wrench className="w-3.5 h-3.5 text-amber-600" />
            Unidad:
          </span>

          {['Pieza / UND', 'Metros (m)', 'Kilos (kg)', 'Bolsa / Saco'].map(
            (u) => {
              const isSelected = selectedUnit === u;
              return (
                <button
                  key={u}
                  type="button"
                  onClick={() => onSelectUnit(u)}
                  className={`px-2.5 py-1 rounded-lg font-black text-[11px] transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200'
                  }`}
                >
                  {u}
                </button>
              );
            }
          )}
        </div>
      )}

      {/* 7. HELADERÍA: Presentaciones */}
      {normalizedType === 'icecream' && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[11px] font-black uppercase text-slate-500 dark:text-zinc-400 flex items-center gap-1 pr-1">
            <IceCream2 className="w-3.5 h-3.5 text-pink-500" />
            Presentación:
          </span>

          {[
            'Cono Simple',
            'Cono Doble',
            'Vaso Mediano',
            'Pote ¼ kg',
            'Pote ½ kg',
            'Pote 1 kg',
          ].map((pres) => (
            <button
              key={pres}
              type="button"
              onClick={() => onQuickFilter && onQuickFilter(pres)}
              className="px-2.5 py-1 rounded-lg font-bold text-[11px] bg-pink-50 dark:bg-pink-950/40 text-pink-700 dark:text-pink-300 border border-pink-200 dark:border-pink-900/60 hover:bg-pink-100 transition-all cursor-pointer"
            >
              {pres}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
