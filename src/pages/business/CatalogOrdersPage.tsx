import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Banknote,
  QrCode,
  CreditCard,
  Search,
  RefreshCw,
  User,
  Phone,
  Package,
  Calendar,
  ShoppingBag,
  X,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/utils/formatters';

interface OrderItem {
  product_id: string;
  name: string;
  price: number;
  quantity: number;
  image_url?: string | null;
}

interface CatalogOrder {
  id: string;
  business_id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string | null;
  customer_note: string | null;
  items: OrderItem[];
  total: number;
  currency: string | null;
  status: 'pending' | 'confirmed' | 'paid' | 'cancelled';
  payment_method: string | null;
  sale_id: string | null;
  handled_by: string | null;
  handled_by_name: string | null;
  confirmed_at: string | null;
  paid_at: string | null;
  created_at: string;
}

const STATUS_META: Record<
  CatalogOrder['status'],
  { label: string; badgeCls: string }
> = {
  pending: {
    label: 'Pendiente',
    badgeCls: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  },
  confirmed: {
    label: 'Confirmado',
    badgeCls: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  },
  paid: {
    label: 'Pagado',
    badgeCls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  cancelled: {
    label: 'Cancelado',
    badgeCls: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  },
};

export const CatalogOrdersPage: React.FC = () => {
  const { activeBusiness, activeMembership, mainBranch, settings } = useBusiness();
  const { user } = useAuth();

  const [orders, setOrders] = useState<CatalogOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | CatalogOrder['status']>('all');
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'all'>('today');
  const [search, setSearch] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [payTarget, setPayTarget] = useState<CatalogOrder | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'card'>('cash');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currency = activeBusiness?.currency || 'BOB';
  const handlerName =
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : 'Vendedor');

  const fetchOrders = async () => {
    if (!activeBusiness?.id) return;
    try {
      setLoading(true);
      setErrorMsg(null);
      const { data, error } = await supabase
        .from('catalog_orders')
        .select('*')
        .eq('business_id', activeBusiness.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders((data || []) as CatalogOrder[]);
    } catch (err: any) {
      console.error('Error cargando pedidos:', err);
      setErrorMsg(
        err?.message?.includes('catalog_orders')
          ? 'Falta ejecutar la migración SQL de catalog_orders en Supabase.'
          : err?.message || 'Error al cargar pedidos'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!activeBusiness?.id) return;
    fetchOrders();

    const channel = supabase
      .channel(`catalog_orders_${activeBusiness.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'catalog_orders',
          filter: `business_id=eq.${activeBusiness.id}`,
        },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeBusiness?.id]);

  const dateFilteredOrders = useMemo(() => {
    if (dateFilter === 'all') return orders;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    if (dateFilter === 'today') {
      return orders.filter((o) => new Date(o.created_at).getTime() >= startOfToday);
    }
    const startOfWeek = startOfToday - 6 * 24 * 60 * 60 * 1000;
    return orders.filter((o) => new Date(o.created_at).getTime() >= startOfWeek);
  }, [orders, dateFilter]);

  const counts = useMemo(() => {
    let pending = 0;
    let confirmed = 0;
    let paid = 0;
    let cancelled = 0;
    let paidTotal = 0;
    for (const o of dateFilteredOrders) {
      if (o.status === 'pending') pending++;
      else if (o.status === 'confirmed') confirmed++;
      else if (o.status === 'paid') {
        paid++;
        paidTotal += Number(o.total || 0);
      } else if (o.status === 'cancelled') cancelled++;
    }
    return { pending, confirmed, paid, cancelled, paidTotal };
  }, [dateFilteredOrders]);

  const filteredOrders = useMemo(() => {
    return dateFilteredOrders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchName = o.customer_name.toLowerCase().includes(q);
        const matchNum = o.order_number.toLowerCase().includes(q);
        const matchPhone = (o.customer_phone || '').toLowerCase().includes(q);
        if (!matchName && !matchNum && !matchPhone) return false;
      }
      return true;
    });
  }, [dateFilteredOrders, statusFilter, search]);

  const handleConfirmOrder = async (order: CatalogOrder) => {
    try {
      setProcessingId(order.id);
      const { error } = await supabase
        .from('catalog_orders')
        .update({
          status: 'confirmed',
          confirmed_at: new Date().toISOString(),
          handled_by: user?.id || null,
          handled_by_name: handlerName,
        })
        .eq('id', order.id);
      if (error) throw error;
      await fetchOrders();
    } catch (err: any) {
      alert(err?.message || 'Error al confirmar pedido');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelOrder = async (order: CatalogOrder) => {
    if (!window.confirm(`¿Cancelar el pedido ${order.order_number} de ${order.customer_name}?`)) {
      return;
    }
    try {
      setProcessingId(order.id);
      const { error } = await supabase
        .from('catalog_orders')
        .update({
          status: 'cancelled',
          handled_by: user?.id || null,
          handled_by_name: handlerName,
        })
        .eq('id', order.id);
      if (error) throw error;
      await fetchOrders();
    } catch (err: any) {
      alert(err?.message || 'Error al cancelar pedido');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCompletePayment = async () => {
    if (!payTarget || !activeBusiness?.id) return;
    try {
      setProcessingId(payTarget.id);
      const invoiceNumber = `${settings?.invoice_prefix || 'FAC-'}${Date.now().toString().slice(-6)}`;
      const total = Number(payTarget.total || 0);

      // 1. Registrar venta real en sales
      const { data: saleData, error: saleErr } = await supabase
        .from('sales')
        .insert({
          business_id: activeBusiness.id,
          branch_id: activeMembership?.branch_id || mainBranch?.id || null,
          user_id: user?.id || null,
          invoice_number: invoiceNumber,
          subtotal: total,
          tax: 0,
          total,
          payment_method: paymentMethod,
          status: 'completed',
        })
        .select()
        .single();

      if (saleErr || !saleData) throw saleErr || new Error('Error al registrar la venta');

      // 2. Registrar sale_items y descontar stock
      const items = Array.isArray(payTarget.items) ? payTarget.items : [];
      for (const item of items) {
        await supabase.from('sale_items').insert({
          sale_id: saleData.id,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.price,
          total_price: Number(item.price) * Number(item.quantity),
        });

        const { data: prod } = await supabase
          .from('products')
          .select('stock')
          .eq('id', item.product_id)
          .single();

        if (prod) {
          await supabase
            .from('products')
            .update({
              stock: Math.max(0, Number(prod.stock || 0) - Number(item.quantity)),
            })
            .eq('id', item.product_id);
        }
      }

      // 3. Marcar pedido como Pagado y enlazar sale_id
      const { error: updErr } = await supabase
        .from('catalog_orders')
        .update({
          status: 'paid',
          payment_method: paymentMethod,
          sale_id: saleData.id,
          paid_at: new Date().toISOString(),
          confirmed_at: payTarget.confirmed_at || new Date().toISOString(),
          handled_by: user?.id || null,
          handled_by_name: handlerName,
        })
        .eq('id', payTarget.id);

      if (updErr) throw updErr;

      setPayTarget(null);
      await fetchOrders();
    } catch (err: any) {
      alert(err?.message || 'Error al procesar el cobro del pedido');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-[10px] font-black uppercase tracking-wider mb-1.5">
            <MessageCircle className="w-3.5 h-3.5" />
            Catálogo QR · WhatsApp
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Pedidos por WhatsApp
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Confirma los pedidos que llegan desde tu Catálogo QR y cóbralos directo a caja.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOrders}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-100 text-xs font-black transition-colors cursor-pointer self-start"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* 4 Tarjetas de Resumen */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-amber-100">
            <span>Pendientes</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black font-mono mt-1">{counts.pending}</div>
          <p className="text-[10px] text-amber-100 font-bold mt-0.5">Por confirmar en WhatsApp</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-blue-100">
            <span>Confirmados</span>
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black font-mono mt-1">{counts.confirmed}</div>
          <p className="text-[10px] text-blue-100 font-bold mt-0.5">Listos para cobrar</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-emerald-100">
            <span>Pagados</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black font-mono mt-1">
            {counts.paid} · {formatCurrency(counts.paidTotal, currency)}
          </div>
          <p className="text-[10px] text-emerald-100 font-bold mt-0.5">Registrados en ventas</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-rose-100">
            <span>Cancelados</span>
            <XCircle className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black font-mono mt-1">{counts.cancelled}</div>
          <p className="text-[10px] text-rose-100 font-bold mt-0.5">Sin efecto en stock</p>
        </div>
      </div>

      {/* Filtros de fecha, estado y buscador */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-[#181615] p-3.5 rounded-2xl border border-slate-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2">
          {/* Fecha */}
          <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl">
            <Calendar className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
            {(
              [
                { id: 'today', label: 'Hoy' },
                { id: 'week', label: 'Semana' },
                { id: 'all', label: 'Todos' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDateFilter(d.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  dateFilter === d.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          {/* Estado */}
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'all', label: `Todos (${dateFilteredOrders.length})` },
                { id: 'pending', label: `Pendientes (${counts.pending})` },
                { id: 'confirmed', label: `Confirmados (${counts.confirmed})` },
                { id: 'paid', label: `Pagados (${counts.paid})` },
                { id: 'cancelled', label: `Cancelados (${counts.cancelled})` },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  statusFilter === s.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Buscador */}
        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente o PED-..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Lista de Pedidos */}
      {loading ? (
        <div className="py-16 text-center text-slate-400 text-xs font-bold">
          Cargando pedidos...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-[#181615] rounded-3xl border border-slate-200 dark:border-zinc-800">
          <MessageCircle className="w-10 h-10 text-slate-300 dark:text-zinc-600 mx-auto mb-2" />
          <p className="text-sm font-black text-slate-700 dark:text-zinc-300">
            No hay pedidos en esta vista
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Cuando tus clientes envíen un pedido desde el Catálogo QR, aparecerá aquí al instante.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredOrders.map((order) => {
            const meta = STATUS_META[order.status];
            const items = Array.isArray(order.items) ? order.items : [];
            const cleanWa = (order.customer_phone || '').replace(/[^0-9]/g, '');

            return (
              <div
                key={order.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#181615] border-2 border-slate-200 dark:border-zinc-800 flex flex-col justify-between gap-3 shadow-xs"
              >
                <div className="space-y-3">
                  {/* Top: Nro pedido + estado */}
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-black font-mono text-slate-900 dark:text-white">
                        #{order.order_number}
                      </span>
                      <span className="block text-[10px] font-bold text-slate-400">
                        {new Date(order.created_at).toLocaleString('es-ES', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${meta.badgeCls}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  {/* Cliente */}
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <User className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                        <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                          {order.customer_name}
                        </span>
                      </div>
                      {cleanWa && (
                        <a
                          href={`https://wa.me/${cleanWa}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-500 text-[10px] font-black hover:bg-emerald-500/25"
                        >
                          <Phone className="w-3 h-3" />
                          WhatsApp
                        </a>
                      )}
                    </div>
                    {order.customer_note && (
                      <p className="text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                        Nota: {order.customer_note}
                      </p>
                    )}
                    {order.handled_by_name && (
                      <p className="text-[10px] font-bold text-slate-400">
                        Atendido por: <span className="text-slate-600 dark:text-zinc-300">{order.handled_by_name}</span>
                        {order.payment_method && (
                          <> · {order.payment_method === 'cash' ? 'Efectivo' : order.payment_method === 'transfer' ? 'QR / Trans.' : 'Tarjeta'}</>
                        )}
                      </p>
                    )}
                  </div>

                  {/* Productos del pedido */}
                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {items.map((it, idx) => (
                      <div
                        key={`${it.product_id}-${idx}`}
                        className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-zinc-800/80 last:border-0"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Package className="w-3 h-3 text-slate-400 flex-shrink-0" />
                          <span className="font-bold text-slate-800 dark:text-zinc-200 truncate">
                            {it.quantity}x {it.name}
                          </span>
                        </div>
                        <span className="font-mono font-black text-slate-700 dark:text-zinc-300 flex-shrink-0 ml-2">
                          {formatCurrency(Number(it.price) * Number(it.quantity), order.currency || currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total + Botones */}
                <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase text-slate-400">Total Pedido</span>
                    <span className="text-lg font-black text-emerald-500 font-mono">
                      {formatCurrency(Number(order.total || 0), order.currency || currency)}
                    </span>
                  </div>

                  {(order.status === 'pending' || order.status === 'confirmed') && (
                    <div className="flex items-center gap-1.5">
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          disabled={processingId === order.id}
                          onClick={() => handleConfirmOrder(order)}
                          className="flex-1 py-2 px-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black transition-colors cursor-pointer disabled:opacity-50"
                        >
                          Confirmar
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={processingId === order.id}
                        onClick={() => {
                          setPayTarget(order);
                          setPaymentMethod('cash');
                        }}
                        className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Cobrar y Pagar
                      </button>
                      <button
                        type="button"
                        disabled={processingId === order.id}
                        onClick={() => handleCancelOrder(order)}
                        className="py-2 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 text-xs font-black transition-colors cursor-pointer disabled:opacity-50"
                        title="Cancelar pedido"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Cobrar Pedido */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-500">
                  Registrar Venta Real
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Cobrar #{payTarget.order_number}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/80 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">
                {payTarget.customer_name}
              </span>
              <span className="text-xl font-black text-emerald-500 font-mono">
                {formatCurrency(Number(payTarget.total || 0), payTarget.currency || currency)}
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase text-slate-500">
                Método de Pago
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'cash' as const, label: 'Efectivo', icon: Banknote },
                  { id: 'transfer' as const, label: 'QR / Trans.', icon: QrCode },
                  { id: 'card' as const, label: 'Tarjeta', icon: CreditCard },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`py-2.5 px-2 rounded-xl border text-xs font-black flex flex-col items-center gap-1 cursor-pointer transition-all ${
                        paymentMethod === m.id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              Al confirmar, se descontará el stock de los productos y la venta quedará registrada a tu nombre en Caja y Reportes.
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-black cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={processingId === payTarget.id}
                onClick={handleCompletePayment}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {processingId === payTarget.id ? 'Procesando...' : 'Confirmar Pago'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
