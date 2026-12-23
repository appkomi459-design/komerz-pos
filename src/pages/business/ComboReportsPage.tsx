import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Sparkles,
  Building2,
  UserCheck,
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  FileSpreadsheet,
  Printer,
  PackageCheck,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/utils/formatters';
import type { Branch } from '@/types';

interface ComboDeliveryRecord {
  id: string;
  business_id: string;
  branch_id?: string | null;
  user_id?: string | null;
  delivery_number: string;
  customer_name: string;
  delivery_address: string;
  driver_name?: string | null;
  vehicle_plate?: string | null;
  items_summary?: string | null;
  order_total: number;
  status: string;
  notes?: string | null;
  created_at: string;
  delivered_at?: string | null;
}

interface ParsedComboMeta {
  combo_id?: string;
  combo_name?: string;
  qty?: number;
  branch_id?: string;
  branch_name?: string;
  seller_name?: string;
  channel?: string;
  specs?: string;
}

const parseMeta = (notes?: string | null): ParsedComboMeta => {
  if (!notes) return {};
  try {
    const parsed = JSON.parse(notes);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

export const ComboReportsPage: React.FC = () => {
  const { activeBusiness } = useBusiness();
  const { user, profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'last_month' | 'all'>('today');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [selectedSeller, setSelectedSeller] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'delivered' | 'pending'>('all');
  const [markingId, setMarkingId] = useState<string | null>(null);

  const [records, setRecords] = useState<ComboDeliveryRecord[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  const currency = activeBusiness?.currency || 'BOB';
  const currentActorName =
    profile?.full_name || (user?.email ? user.email.split('@')[0] : 'Administrador');

  const fetchData = useCallback(async () => {
    if (!activeBusiness?.id) return;
    try {
      setLoading(true);
      const [delivRes, branchRes] = await Promise.all([
        supabase
          .from('deliveries')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .eq('transport_type', 'COMBO_PICKUP')
          .order('created_at', { ascending: false }),
        supabase
          .from('branches')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .order('is_main', { ascending: false }),
      ]);

      if (delivRes.data) setRecords(delivRes.data as ComboDeliveryRecord[]);
      if (branchRes.data) setBranches(branchRes.data as Branch[]);
    } catch (err) {
      console.error('Error cargando reporte de combos:', err);
    } finally {
      setLoading(false);
    }
  }, [activeBusiness?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const dateRange = useMemo(() => {
    const now = new Date();
    let startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    let endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    } else if (period === 'last_month') {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    } else if (period === 'all') {
      startDate = new Date(2020, 0, 1);
    }
    return { startDate, endDate };
  }, [period]);

  const sellerOptions = useMemo(() => {
    const names = new Set<string>();
    records.forEach((r) => {
      const meta = parseMeta(r.notes);
      const seller = (r.driver_name || meta.seller_name || '').trim();
      const deliverer = (r.vehicle_plate || '').trim();
      if (seller) names.add(seller);
      if (deliverer) names.add(deliverer);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [records]);

  const enrichedRecords = useMemo(() => {
    const branchNameMap = new Map<string, string>();
    branches.forEach((b) => branchNameMap.set(b.id, b.name));
    const mainBranchId = branches.find((b) => b.is_main)?.id || 'main';

    return records
      .map((r) => {
        const meta = parseMeta(r.notes);
        const branchId = r.branch_id || meta.branch_id || mainBranchId;
        const branchName =
          branchNameMap.get(branchId) || r.delivery_address || meta.branch_name || 'Sucursal Principal';
        const sellerName = (r.driver_name || meta.seller_name || 'Caja').trim();
        const deliveredBy = r.status === 'delivered' ? (r.vehicle_plate || sellerName).trim() : '';
        const comboName = meta.combo_name || (r.items_summary || 'Combo').split(' (')[0];
        const qty = Math.max(1, Number(meta.qty) || 1);
        const channel = meta.channel || 'POS';
        const specs = meta.specs || '';

        return {
          ...r,
          branchId,
          branchName,
          sellerName,
          deliveredBy,
          comboName,
          qty,
          channel,
          specs,
        };
      })
      .filter((r) => {
        const d = new Date(r.created_at);
        if (d < dateRange.startDate || d > dateRange.endDate) return false;
        if (selectedBranchId !== 'all' && r.branchId !== selectedBranchId) return false;
        if (
          selectedSeller !== 'all' &&
          r.sellerName !== selectedSeller &&
          r.deliveredBy !== selectedSeller
        ) {
          return false;
        }
        if (statusFilter === 'delivered' && r.status !== 'delivered') return false;
        if (statusFilter === 'pending' && r.status === 'delivered') return false;
        return true;
      });
  }, [records, branches, dateRange, selectedBranchId, selectedSeller, statusFilter]);

  const summary = useMemo(() => {
    let totalCombosSold = 0;
    let totalCombosDelivered = 0;
    let totalCombosPending = 0;
    let totalRevenue = 0;

    const byComboMap = new Map<
      string,
      { name: string; sold: number; delivered: number; pending: number; revenue: number }
    >();
    const byBranchMap = new Map<
      string,
      { branchName: string; sold: number; delivered: number; pending: number; revenue: number }
    >();

    enrichedRecords.forEach((r) => {
      const isDeliv = r.status === 'delivered';
      totalCombosSold += r.qty;
      if (isDeliv) totalCombosDelivered += r.qty;
      else totalCombosPending += r.qty;
      totalRevenue += Number(r.order_total || 0);

      const cPrev = byComboMap.get(r.comboName) || {
        name: r.comboName,
        sold: 0,
        delivered: 0,
        pending: 0,
        revenue: 0,
      };
      cPrev.sold += r.qty;
      if (isDeliv) cPrev.delivered += r.qty;
      else cPrev.pending += r.qty;
      cPrev.revenue += Number(r.order_total || 0);
      byComboMap.set(r.comboName, cPrev);

      const bPrev = byBranchMap.get(r.branchName) || {
        branchName: r.branchName,
        sold: 0,
        delivered: 0,
        pending: 0,
        revenue: 0,
      };
      bPrev.sold += r.qty;
      if (isDeliv) bPrev.delivered += r.qty;
      else bPrev.pending += r.qty;
      bPrev.revenue += Number(r.order_total || 0);
      byBranchMap.set(r.branchName, bPrev);
    });

    return {
      totalCombosSold,
      totalCombosDelivered,
      totalCombosPending,
      totalRevenue,
      byCombo: Array.from(byComboMap.values()).sort((a, b) => b.sold - a.sold),
      byBranch: Array.from(byBranchMap.values()).sort((a, b) => b.sold - a.sold),
    };
  }, [enrichedRecords]);

  const handleMarkDelivered = async (recId: string) => {
    try {
      setMarkingId(recId);
      const nowIso = new Date().toISOString();
      const { error } = await supabase
        .from('deliveries')
        .update({
          status: 'delivered',
          delivered_at: nowIso,
          vehicle_plate: currentActorName,
        })
        .eq('id', recId);
      if (error) throw error;
      setRecords((prev) =>
        prev.map((r) =>
          r.id === recId
            ? { ...r, status: 'delivered', delivered_at: nowIso, vehicle_plate: currentActorName }
            : r
        )
      );
    } catch (err) {
      console.error('Error marcando combo entregado:', err);
    } finally {
      setMarkingId(null);
    }
  };

  const handleExportCSV = () => {
    if (enrichedRecords.length === 0) {
      alert('No hay combos registrados en este período para exportar.');
      return;
    }
    const headers = [
      'Nro',
      'Fecha',
      'Sucursal',
      'Combo',
      'Cantidad',
      'Vendido Por',
      'Entregado Por',
      'Estado',
      'Cliente',
      'Total',
    ];
    const rows = enrichedRecords.map((r) => [
      r.delivery_number,
      new Date(r.created_at).toLocaleString('es-BO'),
      `"${r.branchName}"`,
      `"${r.comboName}"`,
      r.qty,
      `"${r.sellerName}"`,
      `"${r.deliveredBy || 'Pendiente'}"`,
      r.status === 'delivered' ? 'Entregado' : 'Pendiente',
      `"${r.customer_name}"`,
      Number(r.order_total || 0).toFixed(2),
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Komerz_Reporte_Combos_${period}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[380px]">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-500">Cargando reportes de combos por sucursales...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-14 print:p-0">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center text-white shadow-lg shadow-violet-600/25">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-100 tracking-tight">
              Reportes de Combos por Sucursales
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
              Controla qué sucursal y vendedor vendió o entregó cada combo y revisa el cierre del día
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap print:hidden">
          <button
            type="button"
            onClick={fetchData}
            title="Actualizar"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Button
            onClick={handleExportCSV}
            variant="outline"
            className="text-xs font-bold rounded-xl px-3 py-2 flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Exportar CSV</span>
          </Button>
          <Button
            onClick={() => window.print()}
            className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-black rounded-xl px-4 py-2 flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir</span>
          </Button>
        </div>
      </div>

      {/* Filtros: Período, Sucursal, Vendedor, Estado */}
      <div className="bg-white dark:bg-zinc-900 p-3 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5 px-1">
            <Calendar className="w-3.5 h-3.5 text-violet-500" />
            <span>Período:</span>
          </span>
          <div className="flex items-center gap-1 flex-wrap">
            {(
              [
                { id: 'today', label: 'Hoy (Cierre del día)' },
                { id: 'week', label: 'Esta Semana' },
                { id: 'month', label: 'Este Mes' },
                { id: 'last_month', label: 'Mes Anterior' },
                { id: 'all', label: 'Histórico' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  period === tab.id
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-xs font-black'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 flex items-center gap-1">
              <Building2 className="w-3 h-3 text-violet-500" /> Sucursal
            </label>
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value="all">Todas las sucursales</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.is_main ? '(Principal)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 flex items-center gap-1">
              <UserCheck className="w-3 h-3 text-violet-500" /> Vendedor / Quien entregó
            </label>
            <select
              value={selectedSeller}
              onChange={(e) => setSelectedSeller(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value="all">Todos los vendedores</option>
              {sellerOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 flex items-center gap-1">
              <Clock className="w-3 h-3 text-violet-500" /> Estado de Entrega
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            >
              <option value="all">Todos (Entregados y Pendientes)</option>
              <option value="delivered">Solo Entregados</option>
              <option value="pending">Solo Pendientes</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4 KPIs del día */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-lg">
          <span className="text-[11px] font-black uppercase text-violet-100">Combos Vendidos</span>
          <div className="text-3xl font-black font-mono mt-2">{summary.totalCombosSold}</div>
          <p className="text-[10px] text-violet-100 font-bold mt-0.5">Cantidad total del período</p>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg">
          <span className="text-[11px] font-black uppercase text-emerald-100">Combos Entregados</span>
          <div className="text-3xl font-black font-mono mt-2">{summary.totalCombosDelivered}</div>
          <p className="text-[10px] text-emerald-100 font-bold mt-0.5">Marcados como entregados</p>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg">
          <span className="text-[11px] font-black uppercase text-amber-100">Pendientes de Entrega</span>
          <div className="text-3xl font-black font-mono mt-2">{summary.totalCombosPending}</div>
          <p className="text-[10px] text-amber-100 font-bold mt-0.5">Por entregar al cliente</p>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg">
          <span className="text-[11px] font-black uppercase text-blue-100">Total Recaudado</span>
          <div className="text-2xl sm:text-3xl font-black font-mono mt-2">
            {formatCurrency(summary.totalRevenue, currency)}
          </div>
          <p className="text-[10px] text-blue-100 font-bold mt-0.5">Ingresos por combos</p>
        </div>
      </div>

      {/* Resúmenes por Sucursal y por Combo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-zinc-200 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-violet-600" />
            <span>Cantidad Vendida por Sucursal</span>
          </h3>
          {summary.byBranch.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Sin ventas de combos en este filtro.</p>
          ) : (
            <div className="space-y-2">
              {summary.byBranch.map((b) => (
                <div
                  key={b.branchName}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-black text-slate-900 dark:text-white">{b.branchName}</p>
                    <p className="text-[10px] font-bold text-slate-500">
                      ✅ {b.delivered} entregados · ⏳ {b.pending} pendientes
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-black font-mono text-violet-600 block">{b.sold} combos</span>
                    <span className="text-[11px] font-bold font-mono text-emerald-600">
                      {formatCurrency(b.revenue, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-zinc-200 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-600" />
            <span>Resumen por Combo Vendido</span>
          </h3>
          {summary.byCombo.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Sin combos vendidos en este filtro.</p>
          ) : (
            <div className="space-y-2">
              {summary.byCombo.map((c) => (
                <div
                  key={c.name}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-white truncate">{c.name}</p>
                    <p className="text-[10px] font-bold text-slate-500">
                      ✅ {c.delivered} entregados · ⏳ {c.pending} pendientes
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-black font-mono text-violet-600 block">{c.sold} unid.</span>
                    <span className="text-[11px] font-bold font-mono text-emerald-600">
                      {formatCurrency(c.revenue, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Detalle cronológico con Vendedor que vendió y quién entregó */}
      <Card className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-zinc-200">
            Detalle de Combos Vendidos y Entregados ({enrichedRecords.length})
          </h3>
        </div>

        {enrichedRecords.length === 0 ? (
          <div className="py-10 text-center text-xs font-bold text-slate-400 border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl">
            No hay ventas de combos registradas para los filtros seleccionados.
          </div>
        ) : (
          <div className="space-y-2">
            {enrichedRecords.map((r) => {
              const isDelivered = r.status === 'delivered';
              return (
                <div
                  key={r.id}
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isDelivered
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-900/50'
                      : 'bg-amber-50/50 dark:bg-amber-950/15 border-amber-200 dark:border-amber-900/50'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-mono font-black">
                        {r.delivery_number}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-violet-100 text-violet-700 text-[10px] font-black">
                        {r.branchName}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-700 text-[10px] font-black">
                        {r.channel}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">
                        {new Date(r.created_at).toLocaleString('es-BO', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs font-black text-slate-900 dark:text-white">
                      {r.items_summary || r.comboName}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-zinc-300">
                      <span>
                        <strong>Vendido por:</strong> {r.sellerName}
                      </span>
                      <span>
                        <strong>Cliente:</strong> {r.customer_name}
                      </span>
                      {isDelivered && (
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                          <strong>Entregado por:</strong> {r.deliveredBy}
                          {r.delivered_at
                            ? ` (${new Date(r.delivered_at).toLocaleTimeString('es-BO', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })})`
                            : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-black font-mono text-slate-900 dark:text-white">
                      {formatCurrency(r.order_total, currency)}
                    </span>
                    {isDelivered ? (
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-black flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Entregado
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={markingId === r.id}
                        onClick={() => handleMarkDelivered(r.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer shadow-xs disabled:opacity-50 print:hidden"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{markingId === r.id ? 'Guardando...' : 'Marcar Entregado'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
