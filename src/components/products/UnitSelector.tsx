import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { getBusinessUnitConfig, getCustomUnits, saveCustomUnit } from '@/utils/businessUnits';

interface UnitSelectorProps {
  businessId?: string | null;
  businessType?: string | null;
  value: string;
  onChange: (unit: string) => void;
}

export const UnitSelector: React.FC<UnitSelectorProps> = ({
  businessId,
  businessType,
  value,
  onChange,
}) => {
  const unitConfig = useMemo(() => getBusinessUnitConfig(businessType), [businessType]);
  const [customUnits, setCustomUnits] = useState<string[]>(() =>
    getCustomUnits(businessId, unitConfig.kind)
  );
  const [isAdding, setIsAdding] = useState(false);
  const [draftUnit, setDraftUnit] = useState('');

  useEffect(() => {
    setCustomUnits(getCustomUnits(businessId, unitConfig.kind));
    setIsAdding(false);
    setDraftUnit('');
  }, [businessId, unitConfig.kind]);

  const allUnits = useMemo(() => {
    const merged = [...unitConfig.units];
    customUnits.forEach((u) => {
      if (!merged.some((m) => m.toLowerCase() === u.toLowerCase())) {
        merged.push(u);
      }
    });
    if (value && !merged.some((m) => m.toLowerCase() === value.toLowerCase())) {
      merged.push(value);
    }
    return merged;
  }, [unitConfig.units, customUnits, value]);

  const handleConfirmAdd = () => {
    const clean = draftUnit.trim();
    if (!clean) return;
    if (businessId) {
      setCustomUnits(saveCustomUnit(businessId, unitConfig.kind, clean));
    } else if (!customUnits.some((u) => u.toLowerCase() === clean.toLowerCase())) {
      setCustomUnits((prev) => [...prev, clean]);
    }
    onChange(clean);
    setDraftUnit('');
    setIsAdding(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="block text-xs font-black text-slate-800 dark:text-zinc-200">
          Unidad de Venta
        </label>
        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
          {unitConfig.label}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 items-center">
        {allUnits.map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => onChange(u)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all cursor-pointer ${
              value === u
                ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                : 'bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:border-amber-400'
            }`}
          >
            {u}
          </button>
        ))}

        {!isAdding && (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="px-2.5 py-1 rounded-lg text-[11px] font-black border border-dashed border-amber-500/70 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 flex items-center gap-1 cursor-pointer transition-colors"
            title="Agregar otra unidad de venta"
          >
            <Plus className="w-3 h-3" /> Otra
          </button>
        )}
      </div>

      {isAdding && (
        <div className="mt-2 flex items-center gap-1.5">
          <input
            type="text"
            autoFocus
            value={draftUnit}
            onChange={(e) => setDraftUnit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleConfirmAdd();
              } else if (e.key === 'Escape') {
                setIsAdding(false);
                setDraftUnit('');
              }
            }}
            placeholder="Ej. Botella Retornable, Rollo, Bandeja..."
            className="flex-1 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-lg border border-amber-400 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            type="button"
            onClick={handleConfirmAdd}
            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            title="Guardar unidad"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAdding(false);
              setDraftUnit('');
            }}
            className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 cursor-pointer"
            title="Cancelar"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
