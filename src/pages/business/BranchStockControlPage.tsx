import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Boxes,
  Building2,
  Users,
  AlertTriangle,
  CalendarClock,
  Plus,
  Search,
  RefreshCw,
  ArrowRightLeft,
  CheckCircle2,
  X,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { appNotify } from '@/utils/appNotify';
import { formatCurrency } from '@/utils/formatters';
import { upsertBranchStock, type BranchStockRow } from '@/utils/branchStock';

interface BranchRow {
  id: string;
  name: string;
  is_main: boolean;
  is_active: boolean;
}

interface MemberRow {
  id: string;
  user_id: string;
  branch_id: string | null;
  role: string;
  is_active: boolean;
  profiles?: { full_name?: string | null; email?: string | null } | null;
}

interface ProductBase {
  id: string;
  name: string;
  sku?: string | null;
  unit?: string | null;
  sale_price: number;
  stock: number;
  min_stock?: number;
  expiration_date?: string | null;
  branch_id?: string | null;
  is_active: boolean;
  category?: { name?: string | null } | null;
}

export const BranchStockControlPage: React.FC = () => {
  const { activeBusiness, mainBranch } = useBusiness();
  const currency = activeBusiness?.currency || 'BOB';

  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [products, setProducts] = useState<ProductBase[]>([]);
  const [branchStocks, setBranchStocks] = useState<BranchStockRow[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'all' | 'low' | 'expiring'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal para agregar stock a la sucursal
  const [modalProduct, setModalProduct] = useState<(ProductBase & { branchStock: number; branchMin: number; branchExp: string | null }) | null>(null);
  const [qtyToAdd, setQtyToAdd] = useState('10');
  const [minStockInput, setMinStockInput] = useState('5');
  const [expDateInput, setExpDateInput] = useState('');
  const [deductFromMain, setDeductFromMain] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeBusiness?.id) return;
    setLoading(true);
    try {
      const [brRes, memRes, prodRes, bsRes] = await Promise.all([
        supabase.from('branches').select('id, name, is_main, is_active').eq('business_id', activeBusiness.id).order('is_main', { ascending: false }),
        supabase.from('business_members').select('id, user_id, branch_id, role, is_active, profiles:profiles(full_name, email)').eq('business_id', activeBusiness.id).eq('is_active', true),
        supabase.from('products').select('id, name, sku, unit, sale_price, stock, min_stock, expiration_date, branch_id, is_active, category:categories(name)').eq('business_id', activeBusiness.id).eq('is_active', true).order('name'),
        supabase.from('branch_stocks').select('*').eq('business_id', activeBusiness.id),
      ]);

      const brList = (brRes.data || []) as BranchRow[];
      setBranches(brList);
      setMembers((memRes.data || []) as unknown as MemberRow[]);
      setProducts((prodRes.data || []) as unknown as ProductBase[]);
      setBranchStocks((bsRes.data || []) as BranchStockRow[]);

      if (!selectedBranchId && brList.length > 0) {
        const secondary = brList.find((b) => !b.is_main);
        setSelectedBranchId((secondary || brList[0]).id);
      }
    } catch (err: any) {
      appNotify(err?.message || 'Error al cargar control de stock', 'error', 'Control Stock');
    } finally {
      setLoading(false);
    }
  }, [activeBusiness?.id, selectedBranchId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) || null,
    [branches, selectedBranchId]
  );

  const branchSellers = useMemo(() => {
    if (!selectedBranch) return [];
    return members.filter((m) => {
      if (m.role !== 'cashier') return false;
      if (m.branch_id === selectedBranch.id) return true;
      if (!m.branch_id && selectedBranch.is_main) return true;
      return false;
    });
  }, [members, selectedBranch]);

  const getExpirationStatus = (exp?: string | null) => {
    if (!exp) return { status: 'none' as const, days: 0 };
    const parts = String(exp).slice(0, 10).split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return { status: 'none' as const, days: 0 };
    const expDate = new Date(parts[0], parts[1] - 1, parts[2]);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return { status: 'expired' as const, days: Math.abs(diffDays) };
    if (diffDays <= 15) return { status: 'expiring' as const, days: diffDays };
    return { status: 'ok' as const, days: diffDays };
  };

  const branchItems = useMemo(() => {
    if (!selectedBranch) return [];
    const bsMap = new Map<string, BranchStockRow>();
    for (const row of branchStocks) {
      if (row.branch_id === selectedBranch.id) {
        bsMap.set(row.product_id, row);
      }
    }

    return products
      .filter((p) => {
        if (selectedBranch.is_main) {
          return !p.branch_id || p.branch_id === selectedBranch.id;
        }
        return !p.branch_id || p.branch_id === selectedBranch.id;
      })
      .map((p) => {
        const bs = bsMap.get(p.id);
        const branchStock = selectedBranch.is_main ? Number(p.stock) : bs ? Number(bs.stock) : 0;
        const branchMin = selectedBranch.is_main
          ? Number(p.min_stock ?? 5)
          : bs
          ? Number(bs.min_stock ?? 5)
          : Number(p.min_stock ?? 5);
        const branchExp = selectedBranch.is_main
          ? p.expiration_date || null
          : bs?.expiration_date !== undefined
          ? bs.expiration_date
          : p.expiration_date || null;

        const isLow = branchStock <= branchMin;
        const expInfo = getExpirationStatus(branchExp);
        return {
          ...p,
          branchStock,
          branchMin,
          branchExp,
          isLow,
          expInfo,
        };
      });
  }, [products, branchStocks, selectedBranch]);

  const stats = useMemo(() => {
    const lowCount = branchItems.filter((i) => i.isLow).length;
    const expCount = branchItems.filter((i) => i.expInfo.status === 'expired' || i.expInfo.status === 'expiring').length;
    const totalUnits = branchItems.reduce((s, i) => s + i.branchStock, 0);
    return { total: branchItems.length, lowCount, expCount, totalUnits };
  }, [branchItems]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return branchItems.filter((i) => {
      if (filterMode === 'low' && !i.isLow) return false;
      if (filterMode === 'expiring' && i.expInfo.status !== 'expired' && i.expInfo.status !== 'expiring') return false;
      if (q && !i.name.toLowerCase().includes(q) && !(i.sku || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [branchItems, filterMode, search]);

  const openAddModal = (item: typeof branchItems[number]) => {
    setModalProduct(item);
    setQtyToAdd('10');
    setMinStockInput(String(item.branchMin));
    setExpDateInput(item.branchExp ? item.branchExp.slice(0, 10) : '');
    setDeductFromMain(false);
  };

  const handleSaveBranchStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalProduct || !selectedBranch || !activeBusiness?.id) return;

    const addVal = parseFloat(qtyToAdd) || 0;
    const minVal = parseFloat(minStockInput) || 5;
    if (addVal < 0) return;

    setSaving(true);
    try {
      const nextBranchStock = modalProduct.branchStock + addVal;

      if (selectedBranch.is_main) {
        const { error } = await supabase
          .from('products')
          .update({
            stock: nextBranchStock,
            min_stock: minVal,
            expiration_date: expDateInput || null,
          })
          .eq('id', modalProduct.id);
        if (error) throw error;
      } else {
        await upsertBranchStock({
          businessId: activeBusiness.id,
          branchId: selectedBranch.id,
          productId: modalProduct.id,
          stock: nextBranchStock,
          minStock: minVal,
          expirationDate: expDateInput || null,
        });

        if (deductFromMain && addVal > 0 && mainBranch?.id !== selectedBranch.id) {
          const nextMain = Math.max(0, Number(modalProduct.stock) - addVal);
          await supabase.from('products').update({ stock: nextMain }).eq('id', modalProduct.id);
        }
      }

      appNotify(
        `Stock actualizado en ${selectedBranch.name}: ${nextBranchStock} ${modalProduct.unit || 'unid.'}`,
        'success',
        'Control Stock'
      );
      setModalProduct(null);
      await loadData();
    } catch (err: any) {
      appNotify(err?.message || 'Error al actualizar stock de sucursal', 'error', 'Control Stock');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-600/20">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900">Control Stock por Sucursal</h1>
            <p className="text-xs text-slate-500">
              Supervisa stock bajo, vencimientos y abastece cada sucursal y sus vendedores sin mezclar inventarios.
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={loadData} className="flex items-center gap-2 self-start sm:self-auto">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </div>

      {/* Selector de Sucursal */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {branches.map((b) => {
          const sellersInBranch = members.filter(
            (m) => m.role === 'cashier' && (m.branch_id === b.id || (!m.branch_id && b.is_main))
          ).length;
          const isSelected = b.id === selectedBranchId;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedBranchId(b.id)}
              className={`px-4 py-2.5 rounded-2xl border text-xs font-black whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>{b.name}</span>
              {b.is_main && (
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-500 text-[10px]">
                  Principal
                </span>
              )}
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                {sellersInBranch} vend.
              </span>
            </button>
          );
        })}
      </div>

      {/* Vendedores asignados a esta sucursal */}
      {selectedBranch && (
        <Card className="p-4 border border-sky-100 bg-sky-50/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-600" />
              <span className="text-xs font-black text-slate-800 uppercase">
                Vendedores en {selectedBranch.name}:
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {branchSellers.length === 0 ? (
                <span className="text-xs text-slate-500 font-semibold">
                  Sin vendedores asignados aún (el stock sigue aislado para esta sucursal).
                </span>
              ) : (
                branchSellers.map((s) => (
                  <span
                    key={s.id}
                    className="px-3 py-1 rounded-full bg-white border border-sky-200 text-xs font-bold text-sky-800"
                  >
                    {s.profiles?.full_name || s.profiles?.email || 'Vendedor'}
                  </span>
                ))
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Métricas de la sucursal */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Productos</span>
          <span className="text-2xl font-black text-slate-900">{stats.total}</span>
        </Card>
        <Card className="p-4">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Unidades en Sucursal</span>
          <span className="text-2xl font-black text-sky-700">{stats.totalUnits}</span>
        </Card>
        <Card className="p-4 border-amber-200 bg-amber-50/40">
          <span className="text-[11px] font-bold text-amber-700 uppercase block">Stock Bajo / Agotado</span>
          <span className="text-2xl font-black text-amber-700">{stats.lowCount}</span>
        </Card>
        <Card className="p-4 border-rose-200 bg-rose-50/40">
          <span className="text-[11px] font-bold text-rose-700 uppercase block">Vencidos / Por Vencer</span>
          <span className="text-2xl font-black text-rose-700">{stats.expCount}</span>
        </Card>
      </div>

      {/* Filtros y Buscador */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
              filterMode === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Todos ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('low')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
              filterMode === 'low' ? 'bg-amber-600 text-white' : 'bg-amber-50 border border-amber-200 text-amber-800'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" /> Stock Bajo ({stats.lowCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('expiring')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
              filterMode === 'expiring' ? 'bg-rose-600 text-white' : 'bg-rose-50 border border-rose-200 text-rose-800'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" /> Vencimientos ({stats.expCount})
          </button>
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto o SKU..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
          />
        </div>
      </div>

      {/* Lista de productos */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {visibleItems.map((item) => (
          <Card key={item.id} className="p-4 flex flex-col justify-between gap-3 border border-slate-200">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-black text-slate-900 truncate">{item.name}</h3>
                <p className="text-[11px] text-slate-500">
                  {item.category?.name || 'General'} · {formatCurrency(item.sale_price, currency)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${
                    item.isLow
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-emerald-100 text-emerald-700 border-emerald-200'
                  }`}
                >
                  Stock: {item.branchStock} {item.unit || 'unid.'}
                </span>
                {item.expInfo.status === 'expired' && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black">
                    Vencido hace {item.expInfo.days}d
                  </span>
                )}
                {item.expInfo.status === 'expiring' && (
                  <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[10px] font-black">
                    Vence en {item.expInfo.days}d
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
              <span className="text-[11px] text-slate-400 font-semibold">
                Mín: {item.branchMin} {item.branchExp ? `· Venc: ${item.branchExp.slice(0, 10)}` : ''}
              </span>
              <button
                type="button"
                onClick={() => openAddModal(item)}
                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Agregar Stock
              </button>
            </div>
          </Card>
        ))}
      </div>

      {/* Modal Agregar / Ajustar Stock en Sucursal */}
      {modalProduct && selectedBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveBranchStock}
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-sky-600">
                  {selectedBranch.name}
                </span>
                <h3 className="text-lg font-black text-slate-900">{modalProduct.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalProduct(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3 flex items-center justify-between text-xs">
              <span className="font-bold text-sky-800">Stock actual en {selectedBranch.name}:</span>
              <span className="font-black text-sky-900 text-base">{modalProduct.branchStock}</span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Cantidad a agregar</label>
              <input
                type="number"
                min="0"
                step="any"
                value={qtyToAdd}
                onChange={(e) => setQtyToAdd(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-black"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Stock mínimo</label>
                <input
                  type="number"
                  min="0"
                  value={minStockInput}
                  onChange={(e) => setMinStockInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 block mb-1">Vencimiento</label>
                <input
                  type="date"
                  value={expDateInput}
                  onChange={(e) => setExpDateInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                />
              </div>
            </div>

            {!selectedBranch.is_main && (
              <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deductFromMain}
                  onChange={(e) => setDeductFromMain(e.target.checked)}
                  className="rounded text-sky-600"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-1">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-sky-600" /> Traspaso desde Sucursal Principal
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Descuenta esta cantidad del stock principal ({modalProduct.stock} disp.)
                  </span>
                </div>
              </label>
            )}

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalProduct(null)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" disabled={saving} className="flex-1 bg-sky-600 hover:bg-sky-700 text-white flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {saving ? 'Guardando...' : 'Guardar Stock'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
