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

interface ClothingVariantsSelectorProps {
  businessId?: string | null;
  size: string;
  color: string;
  onChangeSize: (next: string) => void;
  onChangeColor: (next: string) => void;
}

export const ClothingVariantsSelector: React.FC<ClothingVariantsSelectorProps> = ({
  businessId,
  size,
  color,
  onChangeSize,
  onChangeColor,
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
    if (size && !base.some((b) => b.toLowerCase() === size.toLowerCase())) base.push(size);
    return base;
  }, [customSizes, size]);

  const allColors = useMemo(() => {
    const base: string[] = [...CLOTHING_COLORS];
    customColors.forEach((c) => {
      if (!base.some((b) => b.toLowerCase() === c.toLowerCase())) base.push(c);
    });
    if (color && !base.some((b) => b.toLowerCase() === color.toLowerCase())) base.push(color);
    return base;
  }, [customColors, color]);

  const confirmSize = () => {
    const clean = draftSize.trim();
    if (!clean) return;
    if (businessId) {
      setCustomSizes(saveCustomSize(businessId, clean));
    } else if (!customSizes.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setCustomSizes((prev) => [...prev, clean]);
    }
    onChangeSize(clean);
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
    onChangeColor(clean);
    setDraftColor('');
    setAddingColor(false);
  };

  return (
    <div className="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800/50 space-y-2.5">
      <div>
        <span className="block text-[10px] font-black uppercase text-purple-700 dark:text-purple-300 mb-1">
          Talla (Ropa / Calzado)
        </span>
        <div className="flex flex-wrap gap-1 items-center">
          {allSizes.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => onChangeSize(size === sz ? '' : sz)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-black border cursor-pointer transition-colors ${
                size === sz
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:border-purple-400'
              }`}
            >
              {sz}
            </button>
          ))}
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
        <span className="block text-[10px] font-black uppercase text-purple-700 dark:text-purple-300 mb-1">
          Color
        </span>
        <div className="flex flex-wrap gap-1 items-center">
          {allColors.map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => onChangeColor(color === col ? '' : col)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-black border cursor-pointer transition-colors ${
                color === col
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:border-indigo-400'
              }`}
            >
              {col}
            </button>
          ))}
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
