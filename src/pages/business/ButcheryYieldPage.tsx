import React, { useEffect, useState, useMemo } from 'react';
import { Scale, Plus, Trash2, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { appNotify } from '@/utils/appNotify';
import { formatCurrency } from '@/utils/formatters';

interface CutRow {
  name: string;
  weight_kg: number;
  seller_id?: string;
}

interface ButcheryBatch {
  id: string;
  business_id: string;
  batch_number: string;
  source_name: string;
  source_weight_kg: number;
  source_cost: number;
  cuts: CutRow[];
  waste_kg: number;
  total_cuts_kg: number;
  created_at: string;
}

export const ButcheryYieldPage: React.FC = () => {
  const { activeBusiness, currentRole } = useBusiness();
  const { user } = useAuth();
  const [batches, setBatches] = useState<ButcheryBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [sourceName, setSourceName] = useState('');
  const [sourceWeight, setSourceWeight] = useState('');
  const [sourceCost, setSourceCost] = useState('');
  const [cuts, setCuts] = useState<CutRow[]>([
    { name: 'Corte de primera / Lomo', weight_kg: 0 },
    { name: 'Molida / Segunda', weight_kg: 0 },
  ]);
  const [saving, setSaving] = useState(false);

  const currency = activeBusiness?.currency || 'BOB';

  const loadBatches = async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('butchery_batches')
        .select('*')
        .eq('business_id', activeBusiness.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const rawBatches = (data || []) as ButcheryBatch[];
      let localIds: string[] = [];
      if (currentRole === 'cashier' && user?.id) {
        try {
          localIds = JSON.parse(localStorage.getItem(`komerz_seller_butchery_${activeBusiness.id}_${user.id}`) || '[]');
        } catch {}
      }
      const scopedBatches =
        currentRole === 'cashier' && user?.id
          ? rawBatches.filter(
              (b) =>
                (Array.isArray(b.cuts) && b.cuts.some((c) => c.seller_id === user.id)) ||
                localIds.includes(b.id)
            )
          : rawBatches.filter(
              (b) => !Array.isArray(b.cuts) || !b.cuts.some((c) => Boolean(c.seller_id))
            );
      setBatches(scopedBatches);
    } catch (err: any) {
      appNotify(err?.message || 'Error al cargar lotes de desposte', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBatches();
  }, [activeBusiness?.id]);

  const totalCutsKg = useMemo(
    () => cuts.reduce((s, c) => s + (Number(c.weight_kg) || 0), 0),
    [cuts]
  );
  const wasteKg = Math.max(0, Number(((Number(sourceWeight) || 0) - totalCutsKg).toFixed(2)));
  const realCostPerKg = totalCutsKg > 0 ? (Number(sourceCost) || 0) / totalCutsKg : 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    const sw = Number(sourceWeight) || 0;
    const sc = Number(sourceCost) || 0;
    if (!sourceName.trim() || sw <= 0) {
      appNotify('Ingresa el nombre de la pieza/res y su peso inicial', 'warning');
      return;
    }
    setSaving(true);
    try {
      const batchNumber = `DSP-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const cleanCuts = cuts
        .filter((c) => c.name.trim() && c.weight_kg > 0)
        .map((c) =>
          currentRole === 'cashier' && user?.id ? { ...c, seller_id: user.id } : c
        );
      const { data: inserted, error } = await supabase
        .from('butchery_batches')
        .insert({
          business_id: activeBusiness.id,
          batch_number: batchNumber,
          source_name: sourceName.trim(),
          source_weight_kg: sw,
          source_cost: sc,
          cuts: cleanCuts,
          waste_kg: wasteKg,
          total_cuts_kg: Number(totalCutsKg.toFixed(2)),
        })
        .select('id')
        .maybeSingle();
      if (error) throw error;
      if (currentRole === 'cashier' && user?.id && inserted?.id) {
        try {
          const key = `komerz_seller_butchery_${activeBusiness.id}_${user.id}`;
          const prev: string[] = JSON.parse(localStorage.getItem(key) || '[]');
          localStorage.setItem(key, JSON.stringify([inserted.id, ...prev]));
        } catch {}
      }
      appNotify(`Lote ${batchNumber} registrado`, 'success', 'Desposte');
      setIsModalOpen(false);
      setSourceName('');
      setSourceWeight('');
      setSourceCost('');
      setCuts([
        { name: 'Corte de primera / Lomo', weight_kg: 0 },
        { name: 'Molida / Segunda', weight_kg: 0 },
      ]);
      loadBatches();
    } catch (err: any) {
      appNotify(err?.message || 'Error al guardar desposte', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteBatch = async (id: string) => {
    try {
      const { error } = await supabase.from('butchery_batches').delete().eq('id', id);
      if (error) throw error;
      setBatches((prev) => prev.filter((b) => b.id !== id));
    } catch (err: any) {
      appNotify(err?.message || 'Error al eliminar', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-rose-600 to-red-700 text-white shadow-lg shadow-rose-500/20">
              <Scale className="w-6 h-6" />
            </span>
            Desposte y Rendimiento
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Calcula el rendimiento real por corte, la merma (hueso/grasa) y el costo real por kilogramo útil.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="bg-rose-600 hover:bg-rose-700 text-white">
          <Plus className="w-4 h-4 mr-2" /> Nuevo Desposte
        </Button>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-slate-400">Cargando lotes...</Card>
      ) : batches.length === 0 ? (
        <Card className="p-10 text-center">
          <Scale className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-700">Sin lotes de desposte registrados</p>
          <p className="text-xs text-slate-400 mt-1">Registra el peso bruto de media res o caja y desglosa los cortes obtenidos.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {batches.map((b) => {
            const yieldPct = b.source_weight_kg > 0 ? (b.total_cuts_kg / b.source_weight_kg) * 100 : 0;
            const costKg = b.total_cuts_kg > 0 ? b.source_cost / b.total_cuts_kg : 0;
            return (
              <Card key={b.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-black text-rose-600">{b.batch_number}</span>
                    <h3 className="text-base font-extrabold text-slate-900">{b.source_name}</h3>
                    <p className="text-xs text-slate-400">{new Date(b.created_at).toLocaleDateString('es-BO')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                      Rend. {yieldPct.toFixed(1)}%
                    </span>
                    <button onClick={() => deleteBatch(b.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-2.5 text-center text-xs">
                  <div>
                    <span className="text-slate-400 block">Peso Bruto</span>
                    <span className="font-bold text-slate-800">{b.source_weight_kg} kg</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Merma</span>
                    <span className="font-bold text-rose-600">{b.waste_kg} kg</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Costo/kg útil</span>
                    <span className="font-black text-slate-900">{formatCurrency(costKg, currency)}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  {b.cuts.map((c, idx) => (
                    <div key={idx} className="flex justify-between text-xs text-slate-700 bg-white border border-slate-100 px-2.5 py-1.5 rounded-lg">
                      <span className="font-semibold">{c.name}</span>
                      <span className="font-bold">{c.weight_kg} kg</span>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Registrar Desposte / Transformación">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">Pieza o Lote de Ingreso *</label>
              <input
                type="text"
                required
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="Ej. Media Res Novillo / Caja Pollo 20kg"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Peso Inicial (kg) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={sourceWeight}
                onChange={(e) => setSourceWeight(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Costo Total ({currency})</label>
              <input
                type="number"
                step="0.01"
                value={sourceCost}
                onChange={(e) => setSourceCost(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-2 text-center flex flex-col justify-center">
              <span className="text-[10px] font-bold text-rose-700">COSTO/KG ÚTIL</span>
              <span className="text-sm font-black text-rose-900">{formatCurrency(realCostPerKg, currency)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-700">Cortes Obtenidos (kg)</span>
              <button
                type="button"
                onClick={() => setCuts((prev) => [...prev, { name: '', weight_kg: 0 }])}
                className="text-xs font-bold text-rose-600 hover:underline"
              >
                + Agregar corte
              </button>
            </div>
            {cuts.map((c, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={c.name}
                  onChange={(e) =>
                    setCuts((prev) => prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)))
                  }
                  placeholder="Nombre del corte"
                  className="col-span-7 px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                />
                <input
                  type="number"
                  step="0.01"
                  value={c.weight_kg}
                  onChange={(e) =>
                    setCuts((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, weight_kg: Number(e.target.value) || 0 } : row))
                    )
                  }
                  placeholder="kg"
                  className="col-span-4 px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setCuts((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 text-rose-500 flex justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="bg-slate-50 rounded-xl p-3 flex justify-between text-xs font-bold">
            <span>Total Cortes: {totalCutsKg.toFixed(2)} kg</span>
            <span className="text-rose-600">Merma calculada: {wasteKg} kg</span>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="bg-rose-600 hover:bg-rose-700 text-white">
              {saving ? 'Guardando...' : 'Guardar Lote'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
