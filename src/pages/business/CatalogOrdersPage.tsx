import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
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
  Phone,
  Calendar,
  ShoppingBag,
  X,
  Eye,
  User,
  Copy,
  Check,
  Truck,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { SaleInvoiceModal, type InvoiceModalSale } from '@/components/sales/SaleInvoiceModal';
import { formatCurrency } from '@/utils/formatters';
import { isComboProduct, recordComboPickupEntry } from '@/utils/promotions';
import { WhatsAppIcon } from '@/components/common/WhatsAppIcon';
import { PhoneWithFlag } from '@/components/common/PhoneWithFlag';
import { openInvoiceWhatsApp } from '@/utils/invoiceShare';
import { appNotify } from '@/utils/appNotify';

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
    label: 'Por Confirmar',
    badgeCls: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  },
  confirmed: {
    label: 'Confirmado',
    badgeCls: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  },
  paid: {
    label: 'Completado y Pagado',
    badgeCls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  cancelled: {
    label: 'Pedido Cancelado',
    badgeCls: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  },
};

export const CatalogOrdersPage: React.FC = () => {
  const { activeBusiness, activeMembership, mainBranch, settings, currentRole } = useBusiness();
  const { user } = useAuth();
  const isCashier = currentRole === 'cashier';

  const navigate = useNavigate();
  const [orders, setOrders] = useState<CatalogOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | CatalogOrder['status']>('all');
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'all'>('today');
  const [search, setSearch] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [payTarget, setPayTarget] = useState<CatalogOrder | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'card'>('cash');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [invoiceSale, setInvoiceSale] = useState<InvoiceModalSale | null>(null);
  const [customerModalOrder, setCustomerModalOrder] = useState<CatalogOrder | null>(null);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [loadingInvoiceId, setLoadingInvoiceId] = useState<string | null>(null);

  const currency = activeBusiness?.currency || 'BOB';
  const handlerName =
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : 'Vendedor');

  const fetchOrders = async () => {
    if (!activeBusiness?.id) return;
    try {
      setLoading(true);
      setErrorMsg(null);
      let query = supabase
        .from('catalog_orders')
        .select('*')
        .eq('business_id', activeBusiness.id);

      if (isCashier && user?.id) {
        query = query.eq('seller_id', user.id);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      const loaded = (data || []) as CatalogOrder[];
      setOrders(loaded);

      // Sincronizar automáticamente pedidos ya pagados cuya venta aún no tiene customer_id
      const paidWithSale = loaded.filter((o) => o.status === 'paid' && o.sale_id && o.customer_name);
      if (paidWithSale.length > 0) {
        const saleIds = paidWithSale.map((o) => o.sale_id as string);
        const { data: unlinkedSales } = await supabase
          .from('sales')
          .select('id')
          .in('id', saleIds)
          .is('customer_id', null);
        const unlinkedSet = new Set((unlinkedSales || []).map((s: any) => s.id));
        for (const o of paidWithSale) {
          if (o.sale_id && unlinkedSet.has(o.sale_id)) {
            const custId = await ensureCustomerForOrder(o);
            if (custId) {
              await supabase.from('sales').update({ customer_id: custId }).eq('id', o.sale_id);
            }
          }
        }
      }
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

    const handleSendToDelivery = (order: CatalogOrder) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const summary = items.map((it) => `${it.quantity}x ${it.name}`).join(', ');
    try {
      sessionStorage.setItem(
        'komerz_pending_delivery',
        JSON.stringify({
          orderId: order.id,
          customerName: order.customer_name || '',
          customerPhone: order.customer_phone || '',
          deliveryAddress: '',
          itemsSummary: summary,
          orderTotal: Number(order.total || 0),
          paymentStatus: order.status === 'paid' ? 'paid' : 'cod',
          notes: order.customer_note ? `Pedido WhatsApp: ${order.customer_note}` : `Pedido #${order.order_number}`,
        })
      );
    } catch {}
    navigate('/app/deliveries');
  };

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
      appNotify(err?.message || 'Error al confirmar pedido', 'error');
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
      appNotify(err?.message || 'Error al cancelar pedido', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const ensureCustomerForOrder = async (order: CatalogOrder): Promise<string | null> => {
    if (!activeBusiness?.id) return null;
    const cName = (order.customer_name || '').trim();
    if (!cName) return null;
    const cPhone = (order.customer_phone || '').trim() || null;
    const rawNote = (order.customer_note || '').trim();
    const emailMatch = rawNote.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    const extractedEmail = emailMatch ? emailMatch[0] : null;

    try {
      let existingCust: { id: string } | null = null;
      if (cPhone) {
        const { data: byPhone } = await supabase
          .from('customers')
          .select('id')
          .eq('business_id', activeBusiness.id)
          .eq('phone', cPhone)
          .limit(1)
          .maybeSingle();
        if (byPhone?.id) existingCust = byPhone;
      }
      if (!existingCust) {
        const { data: byName } = await supabase
          .from('customers')
          .select('id')
          .eq('business_id', activeBusiness.id)
          .ilike('name', cName)
          .limit(1)
          .maybeSingle();
        if (byName?.id) existingCust = byName;
      }

      if (existingCust?.id) return existingCust.id;

      const { data: newCust } = await supabase
        .from('customers')
        .insert({
          business_id: activeBusiness.id,
          name: cName,
          phone: cPhone,
          email: extractedEmail,
          address: rawNote && rawNote !== extractedEmail ? rawNote : null,
          is_active: true,
        })
        .select('id')
        .single();
      return newCust?.id || null;
    } catch (custErr) {
      console.warn('No se pudo vincular cliente automáticamente:', custErr);
      return null;
    }
  };

  const handleCompletePayment = async () => {
    if (!payTarget || !activeBusiness?.id) return;
    try {
      setProcessingId(payTarget.id);
      const invoiceNumber = `${settings?.invoice_prefix || 'FAC-'}${Date.now().toString().slice(-6)}`;
      const total = Number(payTarget.total || 0);

      // 0. Buscar o registrar al cliente en Clientes (para que aparezca en Clientes y Ventas a Clientes)
      const resolvedCustomerId = await ensureCustomerForOrder(payTarget);

      // 1. Registrar venta real en sales
      const { data: saleData, error: saleErr } = await supabase
        .from('sales')
        .insert({
          business_id: activeBusiness.id,
          branch_id: activeMembership?.branch_id || mainBranch?.id || null,
          user_id: user?.id || null,
          customer_id: resolvedCustomerId,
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
          .select('id, name, sale_price, stock, description, is_promo, promo_type, promo_price, promo_label, promo_gift_product_name')
          .eq('id', item.product_id)
          .single();

        if (prod) {
          await supabase
            .from('products')
            .update({
              stock: Math.max(0, Number(prod.stock || 0) - Number(item.quantity)),
            })
            .eq('id', item.product_id);

          if (isComboProduct(prod)) {
            const sellerLabel =
              (user?.user_metadata?.full_name as string) ||
              (user?.email ? user.email.split('@')[0] : 'Caja');
            const branchLabel = (activeMembership as any)?.branch?.name || mainBranch?.name || 'Sucursal Principal';
            const specMatch = String(item.name || '').match(/\((.+)\)$/);
            const itemSpecs = [specMatch ? specMatch[1] : '', payTarget.customer_note]
              .filter(Boolean)
              .join(' · ');
            await recordComboPickupEntry(supabase, {
              businessId: activeBusiness.id,
              branchId: activeMembership?.branch_id || mainBranch?.id || null,
              branchName: branchLabel,
              saleId: saleData.id,
              userId: user?.id || null,
              sellerName: sellerLabel,
              customerName: payTarget.customer_name || 'Cliente Catálogo',
              orderRef: invoiceNumber,
              product: prod,
              qty: Number(item.quantity || 1),
              lineTotal: Number(item.price) * Number(item.quantity),
              channel: 'QR WhatsApp',
              specs: itemSpecs || null,
            });
          }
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
      appNotify('Pedido cobrado y registrado en Ventas y Clientes.', 'success');
    } catch (err: any) {
      appNotify(err?.message || 'Error al procesar el cobro del pedido', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleOpenInvoice = async (order: CatalogOrder) => {
    try {
      setLoadingInvoiceId(order.id);
      if (order.sale_id) {
        const { data: saleData } = await supabase
          .from('sales')
          .select(`
            *,
            customer:customers(*),
            items:sale_items(
              id,
              quantity,
              unit_price,
              total_price,
              product:products(id, name, sku, barcode, image_url)
            )
          `)
          .eq('id', order.sale_id)
          .single();

        if (saleData) {
          setInvoiceSale({
            id: saleData.id,
            invoice_number: saleData.invoice_number,
            created_at: saleData.created_at,
            customer_name: saleData.customer?.name || order.customer_name || 'Consumidor Final',
            customer_nit: saleData.customer?.identification || saleData.customer?.nit_ci || 'S/N',
            customer_phone: saleData.customer?.phone || order.customer_phone || null,
            customer_email: saleData.customer?.email || null,
            cashier_name: order.handled_by_name || handlerName,
            payment_method: saleData.payment_method || order.payment_method,
            subtotal: Number(saleData.subtotal || saleData.total || 0),
            tax: Number(saleData.tax || 0),
            total: Number(saleData.total || 0),
            items: saleData.items || [],
          });
          return;
        }
      }

      // Fallback si no se encontró sale_id
      const orderItems = Array.isArray(order.items) ? order.items : [];
      setInvoiceSale({
        id: order.id,
        invoice_number: order.order_number,
        created_at: order.paid_at || order.created_at,
        customer_name: order.customer_name || 'Consumidor Final',
        customer_nit: 'S/N',
        customer_phone: order.customer_phone || null,
        cashier_name: order.handled_by_name || handlerName,
        payment_method: order.payment_method,
        subtotal: Number(order.total || 0),
        tax: 0,
        total: Number(order.total || 0),
        items: orderItems.map((it) => ({
          quantity: Number(it.quantity),
          unit_price: Number(it.price),
          total_price: Number(it.price) * Number(it.quantity),
          product: {
            name: it.name,
            image_url: it.image_url || null,
          },
        })),
      });
    } finally {
      setLoadingInvoiceId(null);
    }
  };

  const handleSendToDelivery = (order: CatalogOrder) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const summary = items.map((it) => `${it.quantity}x ${it.name}`).join(', ');
    try {
      sessionStorage.setItem(
        'komerz_pending_delivery',
        JSON.stringify({
          orderId: order.id,
          customerName: order.customer_name || '',
          customerPhone: order.customer_phone || '',
          deliveryAddress: '',
          itemsSummary: summary,
          orderTotal: Number(order.total || 0),
          paymentStatus: order.status === 'paid' ? 'paid' : 'cod',
          notes: order.customer_note ? `Pedido WhatsApp: ${order.customer_note}` : `Pedido #${order.order_number}`,
        })
      );
    } catch {}
    navigate('/app/deliveries');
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
            <span>Por Confirmar</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black font-mono mt-1">{counts.pending}</div>
          <p className="text-[10px] text-amber-100 font-bold mt-0.5">Recibidos del catálogo</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-blue-100">
            <span>Confirmados</span>
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black font-mono mt-1">{counts.confirmed}</div>
          <p className="text-[10px] text-blue-100 font-bold mt-0.5">Listos para completar y pagar</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-emerald-100">
            <span>Completado y Pagado</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black font-mono mt-1">
            {counts.paid} · {formatCurrency(counts.paidTotal, currency)}
          </div>
          <p className="text-[10px] text-emerald-100 font-bold mt-0.5">Registrados en ventas</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-rose-100">
            <span>Pedido Cancelado</span>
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
                { id: 'pending', label: `Por Confirmar (${counts.pending})` },
                { id: 'confirmed', label: `Confirmados (${counts.confirmed})` },
                { id: 'paid', label: `Completado y Pagado (${counts.paid})` },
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
        <div className="bg-white dark:bg-[#181615] rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden">
          {/* Vista Móvil (Tarjetas ordenadas) */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
            {filteredOrders.map((order) => {
              const meta = STATUS_META[order.status];
              const items = Array.isArray(order.items) ? order.items : [];
              const cleanWa = (order.customer_phone || '').replace(/[^0-9]/g, '');
              const handleSendToDelivery = (order: CatalogOrder) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const summary = items.map((it) => `${it.quantity}x ${it.name}`).join(', ');
    try {
      sessionStorage.setItem(
        'komerz_pending_delivery',
        JSON.stringify({
          orderId: order.id,
          customerName: order.customer_name || '',
          customerPhone: order.customer_phone || '',
          deliveryAddress: '',
          itemsSummary: summary,
          orderTotal: Number(order.total || 0),
          paymentStatus: order.status === 'paid' ? 'paid' : 'cod',
          notes: order.customer_note ? `Pedido WhatsApp: ${order.customer_note}` : `Pedido #${order.order_number}`,
        })
      );
    } catch {}
    navigate('/app/deliveries');
  };

  return (
                <div key={order.id} className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-black text-slate-900 dark:text-white">
                      #{order.order_number}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${meta.badgeCls}`}>
                      {meta.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-slate-900 dark:text-white truncate">
                          {order.customer_name}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCopiedPhone(false);
                            setCustomerModalOrder(order);
                          }}
                          title="Ver datos del cliente"
                          className="p-1 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {cleanWa && (
                          <a
                            href={`https://wa.me/${cleanWa}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-500"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                          </a>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {new Date(order.created_at).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span className="font-mono font-black text-sm text-emerald-500 whitespace-nowrap">
                      {formatCurrency(Number(order.total || 0), order.currency || currency)}
                    </span>
                  </div>

                  <div className="space-y-0.5 text-[11px] text-slate-600 dark:text-zinc-300">
                    {items.map((it, idx) => (
                      <div key={idx}>
                        {it.quantity}x {it.name} — {formatCurrency(Number(it.price) * Number(it.quantity), order.currency || currency)}
                      </div>
                    ))}
                  </div>

                  {(order.status === 'pending' || order.status === 'confirmed') && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          disabled={processingId === order.id}
                          onClick={() => handleConfirmOrder(order)}
                          className="flex-1 py-1.5 px-2.5 rounded-lg bg-blue-600 text-white text-[11px] font-black cursor-pointer disabled:opacity-50"
                        >
                          Confirmar
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={processingId === order.id}
                        onClick={() => { setPayTarget(order); setPaymentMethod('cash'); }}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black cursor-pointer disabled:opacity-50"
                      >
                        Completado y Pagado
                      </button>
                      <button
                        type="button"
                        disabled={processingId === order.id}
                        onClick={() => handleCancelOrder(order)}
                        className="py-1.5 px-2.5 rounded-lg bg-rose-500/15 text-rose-500 text-[11px] font-black cursor-pointer disabled:opacity-50"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}

                  {order.status === 'paid' && (
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        disabled={loadingInvoiceId === order.id}
                        onClick={() => handleOpenInvoice(order)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-[11px] font-black cursor-pointer disabled:opacity-50"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{loadingInvoiceId === order.id ? 'Cargando...' : 'Ver Factura'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          openInvoiceWhatsApp(
                            {
                              id: order.sale_id || order.id,
                              invoice_number: order.order_number,
                              created_at: order.paid_at || order.created_at,
                              customer_name: order.customer_name || 'Consumidor Final',
                              customer_phone: order.customer_phone || null,
                              payment_method: order.payment_method,
                              subtotal: Number(order.total || 0),
                              tax: 0,
                              total: Number(order.total || 0),
                              items: items.map((it) => ({
                                quantity: Number(it.quantity),
                                unit_price: Number(it.price),
                                total_price: Number(it.price) * Number(it.quantity),
                                product: { name: it.name },
                              })),
                            },
                            activeBusiness,
                            order.customer_phone
                          );
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#25D366] text-white text-[11px] font-black cursor-pointer"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5 fill-white" />
                        <span>Enviar</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Vista Escritorio (Tabla) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[820px] text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3 text-left font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Pedido</th>
                  <th className="px-4 py-3 text-left font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Fecha</th>
                  <th className="px-4 py-3 text-left font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Cliente</th>
                  <th className="px-4 py-3 text-left font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Productos</th>
                  <th className="px-4 py-3 text-right font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Total</th>
                  <th className="px-4 py-3 text-center font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Estado</th>
                  <th className="px-4 py-3 text-center font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                {filteredOrders.map((order) => {
                  const meta = STATUS_META[order.status];
                  const items = Array.isArray(order.items) ? order.items : [];
                  const cleanWa = (order.customer_phone || '').replace(/[^0-9]/g, '');
                  const handleSendToDelivery = (order: CatalogOrder) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const summary = items.map((it) => `${it.quantity}x ${it.name}`).join(', ');
    try {
      sessionStorage.setItem(
        'komerz_pending_delivery',
        JSON.stringify({
          orderId: order.id,
          customerName: order.customer_name || '',
          customerPhone: order.customer_phone || '',
          deliveryAddress: '',
          itemsSummary: summary,
          orderTotal: Number(order.total || 0),
          paymentStatus: order.status === 'paid' ? 'paid' : 'cod',
          notes: order.customer_note ? `Pedido WhatsApp: ${order.customer_note}` : `Pedido #${order.order_number}`,
        })
      );
    } catch {}
    navigate('/app/deliveries');
  };

  return (
                    <tr key={order.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="px-4 py-3 font-mono font-black text-slate-900 dark:text-white whitespace-nowrap">
                        #{order.order_number}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                        {new Date(order.created_at).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-black text-slate-900 dark:text-white">{order.customer_name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setCopiedPhone(false);
                              setCustomerModalOrder(order);
                            }}
                            title="Ver datos del cliente"
                            className="p-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:hover:bg-blue-900/60 dark:text-blue-400 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {cleanWa && (
                          <a href={`https://wa.me/${cleanWa}`} target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-500 hover:underline mt-0.5">
                            <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        {order.customer_note && <div className="text-[11px] text-slate-400 mt-0.5">Nota: {order.customer_note}</div>}
                        {order.handled_by_name && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Atendido: {order.handled_by_name}
                            {order.payment_method && (
                              <>
                                {' · '}
                                {order.payment_method === 'cash'
                                  ? 'Efectivo'
                                  : order.payment_method === 'contraentrega'
                                  ? 'Contraentrega'
                                  : order.payment_method === 'transfer'
                                  ? 'QR/Trans.'
                                  : 'Tarjeta'}
                              </>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        {items.map((it, idx) => (
                          <div key={idx} className="text-[11px] text-slate-700 dark:text-zinc-300">
                            {it.quantity}x {it.name} — {formatCurrency(Number(it.price) * Number(it.quantity), order.currency || currency)}
                          </div>
                        ))}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black text-emerald-500 whitespace-nowrap">
                        {formatCurrency(Number(order.total || 0), order.currency || currency)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex flex-col items-center gap-1">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${meta.badgeCls}`}>
                            {meta.label}
                          </span>
                          {order.status === 'paid' && order.payment_method === 'contraentrega' && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase">
                              Contraentrega
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {(order.status === 'pending' || order.status === 'confirmed') && (
                          <div className="flex flex-col gap-1.5 items-stretch min-w-[160px]">
                            {order.status === 'pending' && (
                              <button type="button" disabled={processingId === order.id}
                                onClick={() => handleConfirmOrder(order)}
                                className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-black cursor-pointer disabled:opacity-50 whitespace-nowrap text-center">
                                Confirmar
                              </button>
                            )}
                            <button type="button" disabled={processingId === order.id}
                              onClick={() => { setPayTarget(order); setPaymentMethod('cash'); }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black cursor-pointer disabled:opacity-50 whitespace-nowrap text-center">
                              Completado y Pagado
                            </button>
                            <button type="button" onClick={() => handleSendToDelivery(order)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[11px] font-black cursor-pointer whitespace-nowrap text-center inline-flex items-center justify-center gap-1"
                              title="Enviar a despacho con cobro al entregar (Contraentrega)">
                              <Truck className="w-3.5 h-3.5" /><span>Envío (Contraentrega)</span>
                            </button>
                            <button type="button" disabled={processingId === order.id}
                              onClick={() => handleCancelOrder(order)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 text-[11px] font-black cursor-pointer disabled:opacity-50 whitespace-nowrap text-center">
                              Pedido Cancelado
                            </button>
                          </div>
                        )}
                        {order.status === 'paid' && (
                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              disabled={loadingInvoiceId === order.id}
                              onClick={() => handleOpenInvoice(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-500 border border-emerald-500/30 text-[11px] font-black cursor-pointer disabled:opacity-50 whitespace-nowrap transition-colors"
                              title="Ver e imprimir factura"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{loadingInvoiceId === order.id ? 'Cargando...' : 'Ver Factura'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSendToDelivery(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-sky-400 border border-sky-500/30 text-[11px] font-black cursor-pointer whitespace-nowrap transition-colors"
                              title="Programar envío / despacho (Ya Pagado)"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>Envío (Pagado)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const orderItems = Array.isArray(order.items) ? order.items : [];
                                openInvoiceWhatsApp(
                                  {
                                    id: order.sale_id || order.id,
                                    invoice_number: order.order_number,
                                    created_at: order.paid_at || order.created_at,
                                    customer_name: order.customer_name || 'Consumidor Final',
                                    customer_phone: order.customer_phone || null,
                                    payment_method: order.payment_method,
                                    subtotal: Number(order.total || 0),
                                    tax: 0,
                                    total: Number(order.total || 0),
                                    items: orderItems.map((it) => ({
                                      quantity: Number(it.quantity),
                                      unit_price: Number(it.price),
                                      total_price: Number(it.price) * Number(it.quantity),
                                      product: { name: it.name },
                                    })),
                                  },
                                  activeBusiness,
                                  order.customer_phone
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1fb958] text-white text-[11px] font-black cursor-pointer whitespace-nowrap shadow-xs transition-colors"
                              title="Enviar factura por WhatsApp al cliente"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5 fill-white" />
                              <span>Enviar</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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
                  const handleSendToDelivery = (order: CatalogOrder) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const summary = items.map((it) => `${it.quantity}x ${it.name}`).join(', ');
    try {
      sessionStorage.setItem(
        'komerz_pending_delivery',
        JSON.stringify({
          orderId: order.id,
          customerName: order.customer_name || '',
          customerPhone: order.customer_phone || '',
          deliveryAddress: '',
          itemsSummary: summary,
          orderTotal: Number(order.total || 0),
          paymentStatus: order.status === 'paid' ? 'paid' : 'cod',
          notes: order.customer_note ? `Pedido WhatsApp: ${order.customer_note}` : `Pedido #${order.order_number}`,
        })
      );
    } catch {}
    navigate('/app/deliveries');
  };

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
                {processingId === payTarget.id ? 'Procesando...' : 'Completado y Pagado'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SaleInvoiceModal
        sale={invoiceSale}
        business={activeBusiness}
        receiptFooter={settings?.receipt_footer}
        onClose={() => setInvoiceSale(null)}
      />

      {/* Modal: Datos del Cliente */}
      {customerModalOrder &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fade-in"
            onClick={() => setCustomerModalOrder(null)}
          >
            <div
              className="w-full max-w-md bg-white dark:bg-[#181615] rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black leading-tight">Datos del Cliente</h3>
                    <p className="text-[11px] text-slate-400 font-mono">
                      Pedido #{customerModalOrder.order_number}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomerModalOrder(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-2.5">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Nombre completo
                    </p>
                    <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                      {customerModalOrder.customer_name}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/70 dark:border-zinc-800">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Teléfono / WhatsApp
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                        {customerModalOrder.customer_phone ? (
                          <PhoneWithFlag
                            phone={customerModalOrder.customer_phone}
                            fallbackCountryCode={activeBusiness?.country}
                            flagClassName="w-5 h-3.5"
                          />
                        ) : (
                          'No especificado'
                        )}
                      </span>
                      {customerModalOrder.customer_phone && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard
                                ?.writeText(customerModalOrder.customer_phone || '')
                                .catch(() => {});
                              setCopiedPhone(true);
                              setTimeout(() => setCopiedPhone(false), 1800);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-zinc-700 text-[11px] font-bold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center gap-1 cursor-pointer"
                          >
                            {copiedPhone ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-500" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copiar</span>
                              </>
                            )}
                          </button>
                          <a
                            href={`https://wa.me/${customerModalOrder.customer_phone.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white text-[11px] font-black flex items-center gap-1"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
                            <span>Chat</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/70 dark:border-zinc-800">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Nota / Correo / Referencia
                    </p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-zinc-300 mt-0.5 break-words">
                      {customerModalOrder.customer_note || 'Sin notas adicionales'}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Resumen del pedido
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-semibold">
                      {new Date(customerModalOrder.created_at).toLocaleString('es-ES', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                    {(Array.isArray(customerModalOrder.items) ? customerModalOrder.items : []).map(
                      (it, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs">
                          <span className="text-slate-700 dark:text-zinc-300 font-semibold truncate pr-2">
                            {it.quantity}x {it.name}
                          </span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white flex-shrink-0">
                            {formatCurrency(
                              Number(it.price) * Number(it.quantity),
                              customerModalOrder.currency || currency
                            )}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between">
                    <span className="font-black text-slate-700 dark:text-zinc-300">Total</span>
                    <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                      {formatCurrency(
                        customerModalOrder.total,
                        customerModalOrder.currency || currency
                      )}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCustomerModalOrder(null)}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white font-black text-xs cursor-pointer transition-colors"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
