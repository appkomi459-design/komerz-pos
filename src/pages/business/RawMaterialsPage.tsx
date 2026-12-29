import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Boxes,
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  AlertTriangle,
  ShoppingBag,
  FlaskConical,
  ArrowRightLeft,
  PackagePlus,
  Building2,
  Calendar,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { formatCurrency } from '@/utils/formatters';
import { appNotify } from '@/utils/appNotify';
import {
  isSecondaryBranchSession,
  applyBranchStockOverlay,
  upsertBranchStock,
  type BranchStockRow,
} from '@/utils/branchStock';
import {
  isRawMaterialProduct,
  markAsRawMaterialDescription,
  unmarkRawMaterialDescription,
  stripFormulaTag,
} from '@/utils/production';
import type { Product, Branch } from '@/types';

const RAW_UNITS = [
  'Kilos (kg)',
  'Gramos (g)',
  'Litros (L)',
  'Mililitros (ml)',
  'Unidad',
  'Caja',
  'Paquete',
  'Bolsa / Saco',
  'Metros (m)',
];

export const RawMaterialsPage: React.FC = () => {
  const { activeBusiness, mainBranch, activeMembership, currentRole } = useBusiness();
  const currency = activeBusiness?.currency || 'BOB';
  const isSecondary = isSecondaryBranchSession(currentRole, activeMembership?.branch_id, mainBranch?.id);
  const currentBranchId = activeMembership?.branch_id || mainBranch?.id || null;

  const [branches, setBranches] = useState<Branch[]>([]);
  const currentBranchName =
    branches.find((b) => b.id === currentBranchId)?.name ||
    mainBranch?.name ||
    'Sucursal Principal';

  const [materials, setMaterials] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'low' | 'expiring'>('all');

  // Modal crear/editar materia prima
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('Kilos (kg)');
  const [costPrice, setCostPrice] = useState('');
  const [stock, setStock] = useState('');
  const [minStock, setMinStock] = useState('5');
  const [expirationDate, setExpirationDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal rápido de reposición de stock
  const [restockTarget, setRestockTarget] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState('');
  const [restocking, setRestocking] = useState(false);

  const loadData = async () => {
    if (!activeBusiness?.id) return;
    setLoading(true);
    try {
      const [{ data, error }, { data: branchesData }] = await Promise.all([
        supabase
          .from('products')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .eq('is_active', true)
          .order('name', { ascending: true }),
        supabase
          .from('branches')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .order('is_main', { ascending: false }),
      ]);
      if (error) throw error;
      setBranches((branchesData || []) as Branch[]);

      let loaded = ((data || []) as Product[]).filter((p) => isRawMaterialProduct(p));
      if (isSecondary && currentBranchId) {
        const { data: bsData } = await supabase
          .from('branch_stocks')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .eq('branch_id', currentBranchId);
        loaded = applyBranchStockOverlay(
          loaded,
          (bsData || []) as BranchStockRow[],
          currentBranchId,
          mainBranch?.id,
          true,
        );
      }
      setMaterials(loaded);
    } catch (err) {
      console.error('Error cargando materia prima:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeBusiness?.id, currentBranchId, isSecondary]);

  const getDaysToExpire = (exp?: string | null): number | null => {
    if (!exp) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(`${exp.slice(0, 10)}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((m) => {
      if (statusFilter === 'low' && Number(m.stock) > Number(m.min_stock || 0)) return false;
      if (statusFilter === 'expiring') {
        const d = getDaysToExpire((m as any).expiration_date);
        if (d === null || d > 15) return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        (m.unit || '').toLowerCase().includes(q) ||
        stripFormulaTag(m.description).toLowerCase().includes(q)
      );
    });
  }, [materials, search, statusFilter]);

  const lowStockCount = useMemo(
    () => materials.filter((m) => Number(m.stock) <= Number(m.min_stock || 0)).length,
    [materials],
  );

  const expiringCount = useMemo(
    () =>
      materials.filter((m) => {
        const d = getDaysToExpire((m as any).expiration_date);
        return d !== null && d <= 15;
      }).length,
    [materials],
  );

  const totalInventoryValue = useMemo(
    () =>
      materials.reduce(
        (sum, m) => sum + Number(m.cost_price || 0) * Math.max(0, Number(m.stock || 0)),
        0,
      ),
    [materials],
  );

  const openCreateModal = () => {
    setEditing(null);
    setName('');
    setUnit('Kilos (kg)');
    setCostPrice('');
    setStock('');
    setMinStock('5');
    setExpirationDate('');
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (m: Product) => {
    setEditing(m);
    setName(m.name);
    setUnit(m.unit || 'Kilos (kg)');
    setCostPrice(String(m.cost_price || ''));
    setStock(String(m.stock ?? '0'));
    setMinStock(String(m.min_stock ?? '5'));
    setExpirationDate(((m as any).expiration_date || '').slice(0, 10));
    setNotes(stripFormulaTag(m.description));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness?.id || !name.trim()) return;
    setSaving(true);
    try {
      const costNum = Math.max(0, Number(costPrice) || 0);
      const stockNum = Math.max(0, Number(stock) || 0);
      const minNum = Math.max(0, Number(minStock) || 0);
      const expVal = expirationDate.trim() || null;
      const desc = markAsRawMaterialDescription(notes.trim());

      if (editing) {
        if (isSecondary && currentBranchId) {
          await upsertBranchStock({
            businessId: activeBusiness.id,
            branchId: currentBranchId,
            productId: editing.id,
            stock: stockNum,
            minStock: minNum,
            expirationDate: expVal,
          });
        } else {
          const { error } = await supabase
            .from('products')
            .update({
              name: name.trim(),
              unit: unit.trim() || 'Unidad',
              cost_price: costNum,
              stock: stockNum,
              min_stock: minNum,
              expiration_date: expVal,
              description: desc,
            })
            .eq('id', editing.id);
          if (error) throw error;
        }
        appNotify('Materia prima actualizada', 'success');
      } else {
        const { data: created, error } = await supabase
          .from('products')
          .insert({
            business_id: activeBusiness.id,
            name: name.trim(),
            unit: unit.trim() || 'Unidad',
            sku: `MP-${Math.floor(1000 + Math.random() * 9000)}`,
            cost_price: costNum,
            sale_price: costNum,
            stock: isSecondary ? 0 : stockNum,
            min_stock: minNum,
            expiration_date: isSecondary ? null : expVal,
            description: desc,
            is_active: true,
          })
          .select()
          .single();
        if (error) throw error;

        if (isSecondary && currentBranchId && created) {
          await upsertBranchStock({
            businessId: activeBusiness.id,
            branchId: currentBranchId,
            productId: created.id,
            stock: stockNum,
            minStock: minNum,
            expirationDate: expVal,
          });
        }
        appNotify('Materia prima registrada (oculta de ventas y QR)', 'success');
      }

      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      appNotify(err?.message || 'Error al guardar materia prima', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness?.id || !restockTarget) return;
    const addQty = Number(restockQty);
    if (!addQty || addQty <= 0) {
      appNotify('Ingresa una cantidad válida mayor a 0', 'error');
      return;
    }
    setRestocking(true);
    try {
      const nextStock = Number((Number(restockTarget.stock || 0) + addQty).toFixed(4));
      if (isSecondary && currentBranchId) {
        await upsertBranchStock({
          businessId: activeBusiness.id,
          branchId: currentBranchId,
          productId: restockTarget.id,
          stock: nextStock,
          minStock: restockTarget.min_stock,
        });
      } else {
        const { error } = await supabase
          .from('products')
          .update({ stock: nextStock })
          .eq('id', restockTarget.id);
        if (error) throw error;
      }
      appNotify(`+${addQty} ${restockTarget.unit || ''} sumado a "${restockTarget.name}"`, 'success');
      setRestockTarget(null);
      setRestockQty('');
      await loadData();
    } catch (err: any) {
      appNotify(err?.message || 'No se pudo reponer el stock', 'error');
    } finally {
      setRestocking(false);
    }
  };

  const handleMoveToSellable = async (m: Product) => {
    try {
      const nextDesc = unmarkRawMaterialDescription(m.description);
      const { error } = await supabase
        .from('products')
        .update({ description: nextDesc || null })
        .eq('id', m.id);
      if (error) throw error;
      appNotify(`"${m.name}" movido a Productos en Venta`, 'success');
      await loadData();
    } catch (err: any) {
      appNotify(err?.message || 'No se pudo mover el producto', 'error');
    }
  };

  const handleDelete = async (m: Product) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_active: false })
        .eq('id', m.id);
      if (error) throw error;
      appNotify(`"${m.name}" eliminado`, 'success');
      await loadData();
    } catch (err: any) {
      appNotify(err?.message || 'No se pudo eliminar', 'error');
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#181615] p-5 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xs">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/25 shrink-0">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Stock de Materia Prima
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                Solo uso interno · Oculto en Ventas y QR
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                <Building2 className="w-3 h-3" />
                {currentBranchName}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Registra aquí tus ingredientes e insumos para Fórmulas y Producción. No aparecen en Caja (POS), QR Catálogo ni QR de Mesa.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/app/purchases"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 text-xs font-black transition-all"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
            Compras
          </Link>
          <Link
            to="/app/formulas"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/40 hover:bg-violet-100 text-violet-700 dark:text-violet-300 text-xs font-black transition-all"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Ir a Fórmulas
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-black shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nueva Materia Prima
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
          <p className="text-[11px] font-black uppercase opacity-80">Total Insumos</p>
          <p className="text-2xl font-black mt-1">{materials.length}</p>
          <p className="text-[11px] opacity-80 mt-0.5">Materias primas registradas</p>
        </div>
        <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md">
          <p className="text-[11px] font-black uppercase opacity-80">Stock Bajo</p>
          <p className="text-2xl font-black mt-1">{lowStockCount}</p>
          <p className="text-[11px] opacity-80 mt-0.5">Insumos por reponer</p>
        </div>
        <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md">
          <p className="text-[11px] font-black uppercase opacity-80">Por Vencer / Vencidos</p>
          <p className="text-2xl font-black mt-1">{expiringCount}</p>
          <p className="text-[11px] opacity-80 mt-0.5">Próximos 15 días o vencidos</p>
        </div>
        <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md">
          <p className="text-[11px] font-black uppercase opacity-80">Valor en Insumos</p>
          <p className="text-2xl font-black mt-1">{formatCurrency(totalInventoryValue, currency)}</p>
          <p className="text-[11px] opacity-80 mt-0.5">Costo total acumulado en stock</p>
        </div>
      </div>

      {/* Buscador y Filtros de Alerta */}
      <div className="bg-white dark:bg-[#181615] p-3.5 rounded-2xl border border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
              statusFilter === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'
            }`}
          >
            Todos ({materials.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('low')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
              statusFilter === 'low'
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 dark:bg-rose-950/30 text-rose-600'
            }`}
          >
            ⚠️ Poco Stock ({lowStockCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('expiring')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
              statusFilter === 'expiring'
                ? 'bg-amber-500 text-white'
                : 'bg-amber-50 dark:bg-amber-950/30 text-amber-600'
            }`}
          >
            ⏳ Por Vencer ({expiringCount})
          </button>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar materia prima o unidad..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Listado */}
      {loading ? (
        <div className="p-12 text-center text-xs font-bold text-slate-400">
          Cargando materia prima...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#181615] border border-dashed border-slate-300 dark:border-zinc-700 rounded-3xl p-10 text-center">
          <Boxes className="w-10 h-10 text-emerald-500 mx-auto mb-3 opacity-80" />
          <h3 className="text-sm font-black text-slate-900 dark:text-white">
            Aún no tienes materia prima registrada
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-md mx-auto mt-1">
            Agrega aquí tus insumos (harina, azúcar, frascos, carne, queso, etc.) para usarlos en tus fórmulas sin que aparezcan en el Punto de Venta ni en los catálogos QR.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Registrar primera materia prima
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((m) => {
            const isLow = Number(m.stock) <= Number(m.min_stock || 0);
            const expStr = (m as any).expiration_date as string | null | undefined;
            const daysLeft = getDaysToExpire(expStr);
            const cleanNotes = stripFormulaTag(m.description);
            return (
              <div
                key={m.id}
                className="bg-white dark:bg-[#181615] rounded-2xl border border-slate-200 dark:border-zinc-800 p-4 flex flex-col justify-between gap-3 shadow-2xs"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        {m.unit || 'Unidad'}
                      </span>
                      <h3 className="text-sm font-black text-slate-900 dark:text-white mt-1 truncate">
                        {m.name}
                      </h3>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-xl text-xs font-black shrink-0 ${
                        isLow
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300'
                      }`}
                    >
                      Stock: {m.stock}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400">
                    <span>Costo: {formatCurrency(m.cost_price, currency)}</span>
                    <span>Mínimo: {m.min_stock}</span>
                  </div>

                  {isLow && (
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-600">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Stock bajo, conviene reponer insumo
                    </div>
                  )}

                  {daysLeft !== null && (
                    <div
                      className={`flex items-center gap-1.5 text-[11px] font-bold ${
                        daysLeft < 0
                          ? 'text-rose-600'
                          : daysLeft <= 15
                          ? 'text-amber-600'
                          : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      {daysLeft < 0
                        ? `Vencido hace ${Math.abs(daysLeft)} día${Math.abs(daysLeft) === 1 ? '' : 's'}`
                        : daysLeft === 0
                        ? 'Vence HOY'
                        : daysLeft <= 15
                        ? `Vence pronto (en ${daysLeft} días)`
                        : `Vence: ${expStr?.slice(0, 10)}`}
                    </div>
                  )}

                  {cleanNotes && (
                    <p className="text-[11px] text-slate-400 line-clamp-2">{cleanNotes}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setRestockTarget(m);
                      setRestockQty('');
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    Reponer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveToSellable(m)}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-sky-50 hover:text-sky-600 text-slate-600 dark:text-zinc-300 cursor-pointer"
                    title="Mover a Productos en Venta"
                  >
                    <ArrowRightLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(m)}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-200 cursor-pointer"
                    title="Editar"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(m)}
                    className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-600 cursor-pointer"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Crear / Editar Materia Prima */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#181615] w-full max-w-md rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase text-emerald-600">
                  Inventario de Insumos
                </p>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  {editing ? 'Editar Materia Prima' : 'Nueva Materia Prima'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                  Nombre del insumo / materia prima
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Harina 000, Frasco 100ml, Queso..."
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                    Unidad de medida
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                  >
                    {RAW_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                    Costo unitario ({currency})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                    Stock actual
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                    Stock mínimo (alerta)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    placeholder="5"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                  Fecha de vencimiento (opcional — alerta automática)
                </label>
                <input
                  type="date"
                  value={expirationDate}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                  Nota opcional
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Proveedor habitual, marca..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-black text-slate-700 dark:text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-black shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Guardando...' : 'Guardar Insumo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal rápido de reposición */}
      {restockTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#181615] w-full max-w-sm rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                Reponer: {restockTarget.name}
              </h2>
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleQuickRestock} className="p-5 space-y-4">
              <p className="text-xs font-bold text-slate-500">
                Stock actual: <span className="text-emerald-600 font-black">{restockTarget.stock} {restockTarget.unit}</span>
              </p>
              <div>
                <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                  Cantidad a sumar ({restockTarget.unit || 'u'})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.001"
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  placeholder="Ej. 10"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white"
                  required
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRestockTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-black text-slate-700 dark:text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={restocking}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"
                >
                  {restocking ? 'Sumando...' : 'Sumar al Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
