import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Check, X } from 'lucide-react';
import {
  CLOTHING_SIZES,
  CLOTHING_COLORS,
  getCustomSizes,
  saveCustomSize,
  getCustomColors,
  saveCustomColor,
} from '@/utils/businessUnits';
import { getColorSwatchHex } from '@/utils/clothingVariants';

const TECH_BRANDS = ['Apple', 'Samsung', 'Xiaomi', 'Motorola', 'HP', 'Lenovo', 'Dell', 'Asus', 'Acer', 'Universal'];
const TECH_CAPACITIES = ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB', '8 GB RAM', '16 GB RAM', '20W', '33W', '65W', 'USB-C', 'Lightning'];

interface ClothingVariantsSelectorProps {
  businessId?: string | null;
  kind?: string;
  sizes: string[];
  colors: string[];
  brands?: string[];
  capacities?: string[];
  model?: string;
  onChangeSizes: (next: string[]) => void;
  onChangeColors: (next: string[]) => void;
  onChangeBrands?: (next: string[]) => void;
  onChangeCapacities?: (next: string[]) => void;
  onChangeModel?: (next: string) => void;
}

export const ClothingVariantsSelector: React.FC<ClothingVariantsSelectorProps> = ({
  businessId,
  kind = 'clothing',
  sizes,
  colors,
  brands = [],
  capacities = [],
  model = '',
  onChangeSizes,
  onChangeColors,
  onChangeBrands,
  onChangeCapacities,
  onChangeModel,
}) => {
  const isTech = kind === 'electronics';
  const [customSizes, setCustomSizes] = useState<string[]>(() => getCustomSizes(businessId));
  const [customColors, setCustomColors] = useState<string[]>(() => getCustomColors(businessId));
  const [customBrands, setCustomBrands] = useState<string[]>([]);
  const [customCapacities, setCustomCapacities] = useState<string[]>([]);

  const [addingSize, setAddingSize] = useState(false);
  const [draftSize, setDraftSize] = useState('');

  const [addingColor, setAddingColor] = useState(false);
  const [draftColor, setDraftColor] = useState('');

  const [addingBrand, setAddingBrand] = useState(false);
  const [draftBrand, setDraftBrand] = useState('');

  const [addingCapacity, setAddingCapacity] = useState(false);
  const [draftCapacity, setDraftCapacity] = useState('');

  useEffect(() => {
    setCustomSizes(getCustomSizes(businessId));
    setCustomColors(getCustomColors(businessId));
    setAddingSize(false);
    setAddingColor(false);
  }, [businessId]);

  const allSizes = useMemo(() => {
    const base: string[] = [...CLOTHING_SIZES];
    customSizes.forEach((s) => {
      if (!base.some((b) => b.toLowerCase() === s.toLowerCase())) base.push(s);
    });
    sizes.forEach((sz) => {
      if (sz && !base.some((b) => b.toLowerCase() === sz.toLowerCase())) base.push(sz);
    });
    return base;
  }, [customSizes, sizes]);

  const allColors = useMemo(() => {
    const base: string[] = [...CLOTHING_COLORS];
    customColors.forEach((c) => {
      if (!base.some((b) => b.toLowerCase() === c.toLowerCase())) base.push(c);
    });
    colors.forEach((col) => {
      if (col && !base.some((b) => b.toLowerCase() === col.toLowerCase())) base.push(col);
    });
    return base;
  }, [customColors, colors]);

  const allBrands = useMemo(() => {
    const base: string[] = [...TECH_BRANDS];
    customBrands.forEach((b) => {
      if (!base.some((x) => x.toLowerCase() === b.toLowerCase())) base.push(b);
    });
    brands.forEach((b) => {
      if (b && !base.some((x) => x.toLowerCase() === b.toLowerCase())) base.push(b);
    });
    return base;
  }, [customBrands, brands]);

  const allCapacities = useMemo(() => {
    const base: string[] = [...TECH_CAPACITIES];
    customCapacities.forEach((c) => {
      if (!base.some((x) => x.toLowerCase() === c.toLowerCase())) base.push(c);
    });
    capacities.forEach((c) => {
      if (c && !base.some((x) => x.toLowerCase() === c.toLowerCase())) base.push(c);
    });
    return base;
  }, [customCapacities, capacities]);

  const toggleItem = (list: string[], val: string, setter?: (next: string[]) => void) => {
    if (!setter) return;
    const exists = list.some((x) => x.toLowerCase() === val.toLowerCase());
    setter(exists ? list.filter((x) => x.toLowerCase() !== val.toLowerCase()) : [...list, val]);
  };

  const toggleSize = (sz: string) => toggleItem(sizes, sz, onChangeSizes);
  const toggleColor = (col: string) => toggleItem(colors, col, onChangeColors);

  const confirmBrand = () => {
    const clean = draftBrand.trim();
    if (!clean) return;
    if (!customBrands.some((b) => b.toLowerCase() === clean.toLowerCase())) {
      setCustomBrands((prev) => [...prev, clean]);
    }
    if (onChangeBrands && !brands.some((b) => b.toLowerCase() === clean.toLowerCase())) {
      onChangeBrands([...brands, clean]);
    }
    setDraftBrand('');
    setAddingBrand(false);
  };

  const confirmCapacity = () => {
    const clean = draftCapacity.trim();
    if (!clean) return;
    if (!customCapacities.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setCustomCapacities((prev) => [...prev, clean]);
    }
    if (onChangeCapacities && !capacities.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      onChangeCapacities([...capacities, clean]);
    }
    setDraftCapacity('');
    setAddingCapacity(false);
  };

  const confirmSize = () => {
    const clean = draftSize.trim();
    if (!clean) return;
    if (businessId) {
      setCustomSizes(saveCustomSize(businessId, clean));
    } else if (!customSizes.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setCustomSizes((prev) => [...prev, clean]);
    }
    if (!sizes.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      onChangeSizes([...sizes, clean]);
    }
    setDraftSize('');
    setAddingSize(false);
  };

  const confirmColor = () => {
    const clean = draftColor.trim();
    if (!clean) return;
    if (businessId) {
      setCustomColors(saveCustomColor(businessId, clean));
    } else if (!customColors.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setCustomColors((prev) => [...prev, clean]);
    }
    if (!colors.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      onChangeColors([...colors, clean]);
    }
    setDraftColor('');
    setAddingColor(false);
  };

  return (
    <div className={`p-3.5 rounded-2xl border-2 space-y-3 shadow-xs ${
      isTech
        ? 'bg-gradient-to-br from-blue-50 via-sky-50/40 to-indigo-50/60 dark:from-blue-950/30 dark:to-indigo-950/20 border-blue-300 dark:border-blue-700/60'
        : 'bg-gradient-to-br from-purple-50 via-fuchsia-50/40 to-indigo-50/60 dark:from-purple-950/30 dark:to-indigo-950/20 border-purple-300 dark:border-purple-700/60'
    }`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className={`text-[11px] font-black uppercase tracking-wide ${isTech ? 'text-blue-800 dark:text-blue-200' : 'text-purple-800 dark:text-purple-200'}`}>
          {isTech ? 'Especificaciones (Tecnología / Computación)' : 'Variantes del Modelo (Ropa / Calzado)'}
        </span>
        {(sizes.length > 0 || colors.length > 0 || brands.length > 0 || capacities.length > 0) && (
          <span className={`px-2 py-0.5 rounded-full text-white text-[10px] font-black ${isTech ? 'bg-blue-600' : 'bg-purple-600'}`}>
            {isTech
              ? `${brands.length} marcas · ${capacities.length} cap. · ${colors.length} col.`
              : `${sizes.length} ${sizes.length === 1 ? 'talla' : 'tallas'} · ${colors.length} ${colors.length === 1 ? 'color' : 'colores'}`}
          </span>
        )}
      </div>

      {onChangeModel && (
        <div>
          <span className={`block text-[10px] font-black uppercase mb-1 ${isTech ? 'text-blue-700 dark:text-blue-300' : 'text-purple-700 dark:text-purple-300'}`}>
            Modelo / Diseño (Opcional)
          </span>
          <input
            type="text"
            value={model}
            onChange={(e) => onChangeModel(e.target.value)}
            placeholder={isTech ? 'Ej. IdeaPad 3, Galaxy S24, Carga Rápida PD...' : 'Ej. Urbano Clásico, Corte Slim, Botín...'}
            className={`w-full bg-white dark:bg-zinc-900 text-xs font-bold rounded-lg border px-2.5 py-1.5 focus:outline-none ${isTech ? 'border-blue-300 dark:border-blue-800 focus:border-blue-600' : 'border-purple-300 dark:border-purple-800 focus:border-purple-600'}`}
          />
        </div>
      )}

      {isTech && onChangeBrands && (
        <div>
          <span className="block text-[10px] font-black uppercase text-blue-700 dark:text-blue-300 mb-1.5">
            Marca / Compatibilidad (toca para marcar varias)
          </span>
          <div className="flex flex-wrap gap-1.5 items-center">
            {allBrands.map((br) => {
              const active = brands.some((b) => b.toLowerCase() === br.toLowerCase());
              return (
                <button
                  key={br}
                  type="button"
                  onClick={() => toggleItem(brands, br, onChangeBrands)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-all flex items-center gap-1 ${
                    active
                      ? 'bg-blue-600 text-white border-blue-700 shadow-xs ring-2 ring-blue-300 dark:ring-blue-700'
                      : 'bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-300 dark:border-zinc-700 hover:border-blue-400'
                  }`}
                >
                  {active && <Check className="w-3 h-3 stroke-[3]" />}
                  {br}
                </button>
              );
            })}
            {!addingBrand && (
              <button
                type="button"
                onClick={() => setAddingBrand(true)}
                className="px-2 py-1 rounded-lg text-[10px] font-black border border-dashed border-blue-500/70 text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5" /> Otra
              </button>
            )}
          </div>
          {addingBrand && (
            <div className="mt-1.5 flex items-center gap-1">
              <input
                type="text"
                autoFocus
                value={draftBrand}
                onChange={(e) => setDraftBrand(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); confirmBrand(); }
                  else if (e.key === 'Escape') { setAddingBrand(false); setDraftBrand(''); }
                }}
                placeholder="Ej. Huawei, Acer, Anker..."
                className="flex-1 bg-white dark:bg-zinc-900 text-xs font-bold rounded-md border border-blue-400 px-2 py-1 focus:outline-none"
              />
              <button type="button" onClick={confirmBrand} className="p-1 rounded-md bg-emerald-600 text-white cursor-pointer"><Check className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { setAddingBrand(false); setDraftBrand(''); }} className="p-1 rounded-md bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
        </div>
      )}

      {isTech && onChangeCapacities && (
        <div>
          <span className="block text-[10px] font-black uppercase text-blue-700 dark:text-blue-300 mb-1.5">
            Capacidad / Potencia / Puerto (toca para marcar)
          </span>
          <div className="flex flex-wrap gap-1.5 items-center">
            {allCapacities.map((cap) => {
              const active = capacities.some((c) => c.toLowerCase() === cap.toLowerCase());
              return (
                <button
                  key={cap}
                  type="button"
                  onClick={() => toggleItem(capacities, cap, onChangeCapacities)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-all flex items-center gap-1 ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs ring-2 ring-indigo-300 dark:ring-indigo-700'
                      : 'bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-300 dark:border-zinc-700 hover:border-indigo-400'
                  }`}
                >
                  {active && <Check className="w-3 h-3 stroke-[3]" />}
                  {cap}
                </button>
              );
            })}
            {!addingCapacity && (
              <button
                type="button"
                onClick={() => setAddingCapacity(true)}
                className="px-2 py-1 rounded-lg text-[10px] font-black border border-dashed border-indigo-500/70 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5" /> Otra
              </button>
            )}
          </div>
          {addingCapacity && (
            <div className="mt-1.5 flex items-center gap-1">
              <input
                type="text"
                autoFocus
                value={draftCapacity}
                onChange={(e) => setDraftCapacity(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); confirmCapacity(); }
                  else if (e.key === 'Escape') { setAddingCapacity(false); setDraftCapacity(''); }
                }}
                placeholder="Ej. 2 TB, Core i7, 100W, Micro-USB..."
                className="flex-1 bg-white dark:bg-zinc-900 text-xs font-bold rounded-md border border-indigo-400 px-2 py-1 focus:outline-none"
              />
              <button type="button" onClick={confirmCapacity} className="p-1 rounded-md bg-emerald-600 text-white cursor-pointer"><Check className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { setAddingCapacity(false); setDraftCapacity(''); }} className="p-1 rounded-md bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
        </div>
      )}

      {!isTech && (
      <div>
        <span className="block text-[10px] font-black uppercase text-purple-700 dark:text-purple-300 mb-1.5">
          Tallas Disponibles (toca para marcar varias)
        </span>
        <div className="flex flex-wrap gap-1.5 items-center">
          {allSizes.map((sz) => {
            const active = sizes.some((s) => s.toLowerCase() === sz.toLowerCase());
            return (
              <button
                key={sz}
                type="button"
                onClick={() => toggleSize(sz)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-all flex items-center gap-1 ${
                  active
                    ? 'bg-purple-600 text-white border-purple-700 shadow-xs ring-2 ring-purple-300 dark:ring-purple-700'
                    : 'bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-300 dark:border-zinc-700 hover:border-purple-400'
                }`}
              >
                {active && <Check className="w-3 h-3 stroke-[3]" />}
                {sz}
              </button>
            );
          })}
          {!addingSize && (
            <button
              type="button"
              onClick={() => setAddingSize(true)}
              className="px-2 py-0.5 rounded-md text-[10px] font-black border border-dashed border-purple-500/70 text-purple-700 dark:text-purple-300 hover:bg-purple-100/70 flex items-center gap-0.5 cursor-pointer"
              title="Agregar otra talla"
            >
              <Plus className="w-2.5 h-2.5" /> Otra
            </button>
          )}
        </div>
        {addingSize && (
          <div className="mt-1.5 flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={draftSize}
              onChange={(e) => setDraftSize(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  confirmSize();
                } else if (e.key === 'Escape') {
                  setAddingSize(false);
                  setDraftSize('');
                }
              }}
              placeholder="Ej. 37, 45, Única..."
              className="flex-1 bg-white dark:bg-zinc-900 text-xs font-bold rounded-md border border-purple-400 px-2 py-1 focus:outline-none"
            />
            <button
              type="button"
              onClick={confirmSize}
              className="p-1 rounded-md bg-emerald-600 text-white cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setAddingSize(false);
                setDraftSize('');
              }}
              className="p-1 rounded-md bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
      )}

      <div>
        <span className={`block text-[10px] font-black uppercase mb-1.5 ${isTech ? 'text-blue-700 dark:text-blue-300' : 'text-purple-700 dark:text-purple-300'}`}>
          Colores Disponibles (toca para marcar varios)
        </span>
        <div className="flex flex-wrap gap-1.5 items-center">
          {allColors.map((col) => {
            const active = colors.some((c) => c.toLowerCase() === col.toLowerCase());
            return (
              <button
                key={col}
                type="button"
                onClick={() => toggleColor(col)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs ring-2 ring-indigo-300 dark:ring-indigo-700'
                    : 'bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-300 dark:border-zinc-700 hover:border-indigo-400'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                  style={{ backgroundColor: getColorSwatchHex(col) }}
                />
                {col}
                {active && <Check className="w-3 h-3 stroke-[3] text-emerald-400" />}
              </button>
            );
          })}
          {!addingColor && (
            <button
              type="button"
              onClick={() => setAddingColor(true)}
              className="px-2 py-0.5 rounded-md text-[10px] font-black border border-dashed border-indigo-500/70 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 flex items-center gap-0.5 cursor-pointer"
              title="Agregar otro color"
            >
              <Plus className="w-2.5 h-2.5" /> Otro
            </button>
          )}
        </div>
        {addingColor && (
          <div className="mt-1.5 flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={draftColor}
              onChange={(e) => setDraftColor(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  confirmColor();
                } else if (e.key === 'Escape') {
                  setAddingColor(false);
                  setDraftColor('');
                }
              }}
              placeholder="Ej. Café, Vino, Dorado..."
              className="flex-1 bg-white dark:bg-zinc-900 text-xs font-bold rounded-md border border-indigo-400 px-2 py-1 focus:outline-none"
            />
            <button
              type="button"
              onClick={confirmColor}
              className="p-1 rounded-md bg-emerald-600 text-white cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setAddingColor(false);
                setDraftColor('');
              }}
              className="p-1 rounded-md bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
