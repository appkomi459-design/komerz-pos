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

interface ClothingVariantsSelectorProps {
  businessId?: string | null;
  sizes: string[];
  colors: string[];
  model?: string;
  onChangeSizes: (next: string[]) => void;
  onChangeColors: (next: string[]) => void;
  onChangeModel?: (next: string) => void;
}

export const ClothingVariantsSelector: React.FC<ClothingVariantsSelectorProps> = ({
  businessId,
  sizes,
  colors,
  model = '',
  onChangeSizes,
  onChangeColors,
  onChangeModel,
}) => {
  const [customSizes, setCustomSizes] = useState<string[]>(() => getCustomSizes(businessId));
  const [customColors, setCustomColors] = useState<string[]>(() => getCustomColors(businessId));

  const [addingSize, setAddingSize] = useState(false);
  const [draftSize, setDraftSize] = useState('');

  const [addingColor, setAddingColor] = useState(false);
  const [draftColor, setDraftColor] = useState('');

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

  const toggleSize = (sz: string) => {
    const exists = sizes.some((s) => s.toLowerCase() === sz.toLowerCase());
    if (exists) {
      onChangeSizes(sizes.filter((s) => s.toLowerCase() !== sz.toLowerCase()));
    } else {
      onChangeSizes([...sizes, sz]);
    }
  };

  const toggleColor = (col: string) => {
    const exists = colors.some((c) => c.toLowerCase() === col.toLowerCase());
    if (exists) {
      onChangeColors(colors.filter((c) => c.toLowerCase() !== col.toLowerCase()));
    } else {
      onChangeColors([...colors, col]);
    }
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
    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-50 via-fuchsia-50/40 to-indigo-50/60 dark:from-purple-950/30 dark:to-indigo-950/20 border-2 border-purple-300 dark:border-purple-700/60 space-y-3 shadow-xs">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-black uppercase tracking-wide text-purple-800 dark:text-purple-200">
          Variantes del Modelo (Ropa / Calzado)
        </span>
        {(sizes.length > 0 || colors.length > 0) && (
          <span className="px-2 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-black">
            {sizes.length} {sizes.length === 1 ? 'talla' : 'tallas'} · {colors.length}{' '}
            {colors.length === 1 ? 'color' : 'colores'}
          </span>
        )}
      </div>

      {onChangeModel && (
        <div>
          <span className="block text-[10px] font-black uppercase text-purple-700 dark:text-purple-300 mb-1">
            Modelo / Diseño (Opcional)
          </span>
          <input
            type="text"
            value={model}
            onChange={(e) => onChangeModel(e.target.value)}
            placeholder="Ej. Urbano Clásico, Corte Slim, Botín..."
            className="w-full bg-white dark:bg-zinc-900 text-xs font-bold rounded-lg border border-purple-300 dark:border-purple-800 px-2.5 py-1.5 focus:outline-none focus:border-purple-600"
          />
        </div>
      )}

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

      <div>
        <span className="block text-[10px] font-black uppercase text-purple-700 dark:text-purple-300 mb-1.5">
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
