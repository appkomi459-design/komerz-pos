import React, { useState, useEffect } from 'react';
import { Plus, Check, X } from 'lucide-react';
import type { NormalizedBusinessKind } from '@/utils/businessUnits';
import {
  getRubroVariantTheme,
  getColorSwatchHex,
  type VariantGroupDef,
} from '@/utils/clothingVariants';

interface ClothingVariantsSelectorProps {
  businessId?: string | null;
  kind?: NormalizedBusinessKind;
  variants: Record<string, string[]>;
  model?: string;
  onChangeVariants: (next: Record<string, string[]>) => void;
  onChangeModel?: (next: string) => void;
}

const getSavedCustomOptions = (businessId: string | null | undefined, kind: string, groupKey: string): string[] => {
  if (!businessId || typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`komerz_var_opts_${businessId}_${kind}_${groupKey}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string' && x.trim()) : [];
  } catch {
    return [];
  }
};

const saveCustomOption = (
  businessId: string | null | undefined,
  kind: string,
  groupKey: string,
  val: string
): string[] => {
  const prev = getSavedCustomOptions(businessId, kind, groupKey);
  if (prev.some((x) => x.toLowerCase() === val.toLowerCase())) return prev;
  const next = [...prev, val];
  if (businessId && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`komerz_var_opts_${businessId}_${kind}_${groupKey}`, JSON.stringify(next));
    } catch {}
  }
  return next;
};

export const ClothingVariantsSelector: React.FC<ClothingVariantsSelectorProps> = ({
  businessId,
  kind = 'clothing',
  variants,
  model = '',
  onChangeVariants,
  onChangeModel,
}) => {
  const theme = getRubroVariantTheme(kind);
  const [customByGroup, setCustomByGroup] = useState<Record<string, string[]>>({});
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState('');

  useEffect(() => {
    const nextCustom: Record<string, string[]> = {};
    for (const g of theme.groups) {
      nextCustom[g.key] = getSavedCustomOptions(businessId, kind, g.key);
    }
    setCustomByGroup(nextCustom);
    setAddingKey(null);
    setDraftValue('');
  }, [businessId, kind]);

  const totalSelectedCount = theme.groups.reduce(
    (sum, g) => sum + (variants[g.key]?.length || 0),
    0
  );

  const toggleValue = (groupKey: string, val: string) => {
    const current = variants[groupKey] || [];
    const exists = current.some((x) => x.toLowerCase() === val.toLowerCase());
    const nextList = exists
      ? current.filter((x) => x.toLowerCase() !== val.toLowerCase())
      : [...current, val];
    onChangeVariants({ ...variants, [groupKey]: nextList });
  };

  const confirmCustom = (g: VariantGroupDef) => {
    const clean = draftValue.trim();
    if (!clean) return;
    const nextCustomList = saveCustomOption(businessId, kind, g.key, clean);
    setCustomByGroup((prev) => ({ ...prev, [g.key]: nextCustomList }));
    const current = variants[g.key] || [];
    if (!current.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      onChangeVariants({ ...variants, [g.key]: [...current, clean] });
    }
    setDraftValue('');
    setAddingKey(null);
  };

  return (
    <div className={`p-3.5 rounded-2xl border-2 space-y-3 shadow-xs ${theme.boxClass}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className={`text-[11px] font-black uppercase tracking-wide ${theme.titleClass}`}>
          {theme.title}
        </span>
        {totalSelectedCount > 0 && (
          <span className={`px-2 py-0.5 rounded-full text-white text-[10px] font-black ${theme.badgeClass}`}>
            {totalSelectedCount} {totalSelectedCount === 1 ? 'opción' : 'opciones'}
          </span>
        )}
      </div>

      {theme.showModel && onChangeModel && (
        <div>
          <span className={`block text-[10px] font-black uppercase mb-1 ${theme.titleClass}`}>
            Modelo / Diseño (Opcional)
          </span>
          <input
            type="text"
            value={model}
            onChange={(e) => onChangeModel(e.target.value)}
            placeholder={theme.modelPlaceholder || 'Ej. Clásico, Especial...'}
            className={`w-full bg-white dark:bg-zinc-900 text-xs font-bold rounded-lg border px-2.5 py-1.5 focus:outline-none ${theme.inputClass}`}
          />
        </div>
      )}

      {theme.groups.map((g) => {
        const selected = variants[g.key] || [];
        const customOpts = customByGroup[g.key] || [];
        const allOptions: string[] = [...g.presets];
        customOpts.forEach((o) => {
          if (!allOptions.some((x) => x.toLowerCase() === o.toLowerCase())) allOptions.push(o);
        });
        selected.forEach((o) => {
          if (o && !allOptions.some((x) => x.toLowerCase() === o.toLowerCase())) allOptions.push(o);
        });

        return (
          <div key={g.key}>
            <span className={`block text-[10px] font-black uppercase mb-1.5 ${theme.titleClass}`}>
              {g.label} (toca para marcar)
            </span>
            <div className="flex flex-wrap gap-1.5 items-center">
              {allOptions.map((opt) => {
                const active = selected.some((x) => x.toLowerCase() === opt.toLowerCase());
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleValue(g.key, opt)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black border cursor-pointer transition-all flex items-center gap-1.5 ${
                      active
                        ? g.activeBtnClass
                        : 'bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-300 dark:border-zinc-700 hover:border-slate-400'
                    }`}
                  >
                    {g.isColorSwatch && (
                      <span
                        className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                        style={{ backgroundColor: getColorSwatchHex(opt) }}
                      />
                    )}
                    {!g.isColorSwatch && active && <Check className="w-3 h-3 stroke-[3]" />}
                    {opt}
                    {g.isColorSwatch && active && <Check className="w-3 h-3 stroke-[3] text-emerald-400" />}
                  </button>
                );
              })}

              {addingKey !== g.key && (
                <button
                  type="button"
                  onClick={() => {
                    setAddingKey(g.key);
                    setDraftValue('');
                  }}
                  className={`px-2 py-1 rounded-lg text-[10px] font-black border border-dashed flex items-center gap-0.5 cursor-pointer hover:bg-white/60 ${theme.titleClass} border-current/50`}
                  title="Agregar otra opción"
                >
                  <Plus className="w-2.5 h-2.5" /> Otra
                </button>
              )}
            </div>

            {addingKey === g.key && (
              <div className="mt-1.5 flex items-center gap-1">
                <input
                  type="text"
                  autoFocus
                  value={draftValue}
                  onChange={(e) => setDraftValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      confirmCustom(g);
                    } else if (e.key === 'Escape') {
                      setAddingKey(null);
                      setDraftValue('');
                    }
                  }}
                  placeholder={g.placeholder}
                  className={`flex-1 bg-white dark:bg-zinc-900 text-xs font-bold rounded-md border px-2 py-1 focus:outline-none ${theme.inputClass}`}
                />
                <button
                  type="button"
                  onClick={() => confirmCustom(g)}
                  className="p-1 rounded-md bg-emerald-600 text-white cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingKey(null);
                    setDraftValue('');
                  }}
                  className="p-1 rounded-md bg-slate-200 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
