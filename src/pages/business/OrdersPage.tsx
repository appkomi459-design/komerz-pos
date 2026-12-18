import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  ClipboardList,
  RefreshCw,
  ShoppingCart,
  CheckCircle2,
  XCircle,
  UtensilsCrossed,
  ShoppingBag,
  Clock,
  ChefHat,
  Trash2,
  Receipt,
  Printer,
  X,
  Package,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { appNotify } from '@/utils/appNotify';
import { formatCurrency } from '@/utils/formatters';
import { getSpecializedModulesForBusiness, normalizeBusinessKind } from '@/utils/businessUnits';

interface ClientOrderItem {
  product_id?: string;
  name: string;
  qty: number;
  price: number;
  image_url?: string | null;
}

interface ClientScreenOrder {
  id: string;
  business_id: string;
  seller_id: string;
  order_ref: string;
  customer_name: string;
  order_mode?: 'dine_in' | 'takeaway';
  table_label?: string | null;
  items: ClientOrderItem[];
  total: number;
  status: 'pending' | 'loaded' | 'completed' | 'cancelled';
  created_at: string;
}

const STATUS_BADGE: Record<ClientScreenOrder['status'], { label: string; cls: string }> = {
  pending: { label: 'Pendiente de Cobro', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  loaded: { label: 'En Caja', cls: 'bg-sky-100 text-sky-800 border-sky-200' },
  completed: { label: 'Cobrada', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  cancelled: { label: 'Cancelada', cls: 'bg-rose-100 text-rose-700 border-rose-200' },
};

export const OrdersPage: React.FC = () => {
  const { activeBusiness, currentRole } = useBusiness();
  const { user } = useAuth();
  const isCashier = currentRole === 'cashier';
  const navigate = useNavigate();

  const [orders, setOrders] = useState<ClientScreenOrder[]>([]);
  const [productImageMap, setProductImageMap] = useState<Record<string, string>>({});
  const [kitchenStatusMap, setKitchenStatusMap] = useState<Record<string, 'pending' | 'preparing' | 'ready' | 'delivered'>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'completed' | 'all'>('pending');
  const [ticketOrder, setTicketOrder] = useState<ClientScreenOrder | null>(null);

  const currency = activeBusiness?.currency || 'BOB';
  const spec = getSpecializedModulesForBusiness(activeBusiness?.business_type);
  const kind = normalizeBusinessKind(activeBusiness?.business_type);
  const prepStationLabel =
    kind === 'icecream'
      ? 'Barra / Helados'
      : kind === 'bakery'
      ? 'Horno / Pastelería'
      : 'Cocina';

  const loadOrders = useCallback(async () => {
    if (!activeBusiness?.id) return;
    try {
      let ordQuery = supabase
        .from('client_screen_orders')
        .select('*')
        .eq('business_id', activeBusiness.id);

      if (isCashier && user?.id) {
        ordQuery = ordQuery.eq('seller_id', user.id);
      }

      const [{ data, error }, { data: prodRows }, { data: kdsRows }] = await Promise.all([
        ordQuery.order('created_at', { ascending: false }).limit(80),
        supabase
          .from('products')
          .select('id, name, image_url')
          .eq('business_id', activeBusiness.id),
        spec.kitchen
          ? supabase
              .from('kitchen_orders')
              .select('order_number, status')
              .eq('business_id', activeBusiness.id)
              .order('created_at', { ascending: false })
              .limit(100)
          : Promise.resolve({ data: [] as Array<{ order_number: string; status: string }> }),
      ]);
      if (error) throw error;
      const imgMap: Record<string, string> = {};
      (prodRows || []).forEach((p: { id: string; name: string; image_url?: string | null }) => {
        if (p.image_url) {
          imgMap[p.id] = p.image_url;
          imgMap[p.name.toLowerCase()] = p.image_url;
        }
      });
      setProductImageMap(imgMap);

      const kMap: Record<string, 'pending' | 'preparing' | 'ready' | 'delivered'> = {};
      (kdsRows || []).forEach((k: { order_number: string; status: string }) => {
        if (k.order_number && !kMap[k.order_number]) {
          kMap[k.order_number] = k.status as 'pending' | 'preparing' | 'ready' | 'delivered';
        }
      });
      setKitchenStatusMap(kMap);

      setOrders((data || []) as ClientScreenOrder[]);
    } catch (err: any) {
      appNotify(err?.message || 'Error al cargar órdenes', 'error', 'Órdenes');
    } finally {
      setLoading(false);
    }
  }, [activeBusiness?.id, isCashier, user?.id]);

  useEffect(() => {
    loadOrders();
    if (!activeBusiness?.id) return;

    const channel = supabase
      .channel(`orders-page-${activeBusiness.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'client_screen_orders', filter: `business_id=eq.${activeBusiness.id}` },
        () => {
          loadOrders();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'kitchen_orders', filter: `business_id=eq.${activeBusiness.id}` },
        () => {
          loadOrders();
        }
      )
      .subscribe();

    const timer = setInterval(loadOrders, 7000);
    const printDigitalTicket = (ord: ClientScreenOrder) => {
    const dt = new Date(ord.created_at);
    const timeStr = dt.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
    const dateStr = dt.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const modeLabel =
      ord.order_mode === 'dine_in'
        ? `PARA LA MESA · ${(ord.table_label || 'MESA 1').toUpperCase()}`
        : 'PARA LLEVAR / MOSTRADOR';

    const win = window.open('', '_blank', 'width=360,height=680');
    if (!win) return;

    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <title>Ticket Digital ORDEN ${ord.order_ref}</title>
        <style>
          @page { size: 80mm auto; margin: 0; }
          body { font-family: 'Courier New', monospace; font-size: 12px; width: 72mm; margin: 4mm auto; color: #000; }
          .header { text-align: center; border-bottom: 2px dashed #000; padding-bottom: 8px; margin-bottom: 8px; }
          .biz { font-size: 14px; font-weight: 900; text-transform: uppercase; }
          .order-num { font-size: 26px; font-weight: 900; margin: 6px 0; border: 2px solid #000; padding: 4px 10px; display: inline-block; letter-spacing: 1px; }
          .mode { font-size: 13px; font-weight: 900; margin: 2px 0 4px; }
          .meta { font-size: 11px; }
          .item { display: flex; justify-content: space-between; font-size: 12px; font-weight: bold; margin: 5px 0; border-bottom: 1px dotted #ccc; padding-bottom: 4px; gap: 6px; }
          .total-row { display: flex; justify-content: space-between; font-size: 16px; font-weight: 900; border-top: 2px dashed #000; border-bottom: 2px dashed #000; padding: 6px 0; margin-top: 8px; }
          .footer { margin-top: 10px; text-align: center; font-size: 11px; line-height: 1.35; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="biz">${activeBusiness?.name || 'Komerz POS'}</div>
          <div class="order-num">ORDEN ${ord.order_ref}</div>
          <div class="mode">${modeLabel}</div>
          <div class="meta">Cliente: ${ord.customer_name || 'Consumidor Final'}</div>
          <div class="meta">${dateStr} · ${timeStr}</div>
        </div>
        <div>
          ${(ord.items || [])
            .map((it) => {
              const sub = Number(it.price || 0) * Number(it.qty || 0);
              return `
                <div class="item">
                  <span>${it.qty}x ${it.name}</span>
                  <span style="white-space:nowrap;">${formatCurrency(sub, currency)}</span>
                </div>
              `;
            })
            .join('')}
        </div>
        <div class="total-row">
          <span>TOTAL:</span>
          <span>${formatCurrency(ord.total, currency)}</span>
        </div>
        <div class="footer">
          <strong>Ticket Digital de Orden</strong><br/>
          Presente este número en caja al momento de recoger o pagar.
        </div>
        <script>setTimeout(() => { window.print(); window.close(); }, 250);</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  return () => {
      supabase.removeChannel(channel);
      clearInterval(timer);
    };
  }, [activeBusiness?.id, loadOrders]);

  const filteredOrders = useMemo(() => {
    if (filter === 'all') return orders;
    if (filter === 'pending') return orders.filter((o) => o.status === 'pending' || o.status === 'loaded');
    return orders.filter((o) => o.status === 'completed');
  }, [orders, filter]);

  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'loaded').length,
    [orders]
  );

  const handleChargeInPos = async (ord: ClientScreenOrder) => {
    sessionStorage.setItem(
      'komerz_pending_client_order',
      JSON.stringify({
        id: ord.id,
        orderRef: ord.order_ref,
        customerName: ord.customer_name,
        orderMode: ord.order_mode || 'takeaway',
        tableLabel: ord.table_label || '',
        total: ord.total,
        items: ord.items || [],
      })
    );
    await supabase.from('client_screen_orders').update({ status: 'loaded' }).eq('id', ord.id);
    navigate('/app/pos');
  };

  const handleSendToKitchen = async (ord: ClientScreenOrder) => {
    if (!activeBusiness?.id) return;
    try {
      const label =
        ord.order_mode === 'dine_in'
          ? ord.table_label || 'En Mesa'
          : 'Para Llevar';
      const { error } = await supabase.from('kitchen_orders').insert({
        business_id: activeBusiness.id,
        order_number: ord.order_ref,
        table_label: `${label} · ${ord.customer_name}`,
        items: (ord.items || []).map((i) => ({
          name: i.name,
          qty: i.qty,
          image_url:
            i.image_url ||
            (i.product_id ? productImageMap[i.product_id] : undefined) ||
            productImageMap[i.name.toLowerCase()] ||
            null,
        })),
        status: 'pending',
      });
      if (error) throw error;
      appNotify(`Orden ${ord.order_ref} (${label}) enviada a ${prepStationLabel}`, 'success', prepStationLabel);
    } catch (err: any) {
      appNotify(err?.message || 'Error al enviar a cocina', 'error');
    }
  };

  const updateOrderStatus = async (id: string, status: ClientScreenOrder['status']) => {
    try {
      const { error } = await supabase.from('client_screen_orders').update({ status }).eq('id', id);
      if (error) throw error;
      const target = orders.find((o) => o.id === id);
      if (status === 'completed' && target?.order_ref && activeBusiness?.id && spec.kitchen) {
        await supabase
          .from('kitchen_orders')
          .update({ status: 'delivered', updated_at: new Date().toISOString() })
          .eq('business_id', activeBusiness.id)
          .eq('order_number', target.order_ref);
      }
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      appNotify('Estado de orden actualizado', 'success');
    } catch (err: any) {
      appNotify(err?.message || 'Error al actualizar estado', 'error');
    }
  };

  const deleteOrder = async (id: string) => {
    try {
      const { error } = await supabase.from('client_screen_orders').delete().eq('id', id);
      if (error) throw error;
      setOrders((prev) => prev.filter((o) => o.id !== id));
    } catch (err: any) {
      appNotify(err?.message || 'Error al eliminar orden', 'error');
    }
  };

  const printDigitalTicket = (ord: ClientScreenOrder) => {
    const dt = new Date(ord.created_at);
    const timeStr = dt.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
    const dateStr = dt.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const modeLabel =
      ord.order_mode === 'dine_in'
        ? `PARA LA MESA · ${(ord.table_label || 'MESA 1').toUpperCase()}`
        : 'PARA LLEVAR / MOSTRADOR';

    const win = window.open('', '_blank', 'width=360,height=680');
    if (!win) return;

    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <title>Ticket Digital ORDEN ${ord.order_ref}</title>
        <style>
          @page { size: 80mm auto; margin: 0; }
          body { font-family: 'Courier New', monospace; font-size: 12px; width: 72mm; margin: 4mm auto; color: #000; }
          .header { text-align: center; border-bottom: 2px dashed #000; padding-bottom: 8px; margin-bottom: 8px; }
          .biz { font-size: 14px; font-weight: 900; text-transform: uppercase; }
          .order-num { font-size: 26px; font-weight: 900; margin: 6px 0; border: 2px solid #000; padding: 4px 10px; display: inline-block; letter-spacing: 1px; }
          .mode { font-size: 13px; font-weight: 900; margin: 2px 0 4px; }
          .meta { font-size: 11px; }
          .item { display: flex; justify-content: space-between; font-size: 12px; font-weight: bold; margin: 5px 0; border-bottom: 1px dotted #ccc; padding-bottom: 4px; gap: 6px; }
          .total-row { display: flex; justify-content: space-between; font-size: 16px; font-weight: 900; border-top: 2px dashed #000; border-bottom: 2px dashed #000; padding: 6px 0; margin-top: 8px; }
          .footer { margin-top: 10px; text-align: center; font-size: 11px; line-height: 1.35; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="biz">${activeBusiness?.name || 'Komerz POS'}</div>
          <div class="order-num">ORDEN ${ord.order_ref}</div>
          <div class="mode">${modeLabel}</div>
          <div class="meta">Cliente: ${ord.customer_name || 'Consumidor Final'}</div>
          <div class="meta">${dateStr} · ${timeStr}</div>
        </div>
        <div>
          ${(ord.items || [])
            .map((it) => {
              const sub = Number(it.price || 0) * Number(it.qty || 0);
              return `
                <div class="item">
                  <span>${it.qty}x ${it.name}</span>
                  <span style="white-space:nowrap;">${formatCurrency(sub, currency)}</span>
                </div>
              `;
            })
            .join('')}
        </div>
        <div class="total-row">
          <span>TOTAL:</span>
          <span>${formatCurrency(ord.total, currency)}</span>
        </div>
        <div class="footer">
          <strong>Ticket Digital de Orden</strong><br/>
          Presente este número en caja al momento de recoger o pagar.
        </div>
        <script>setTimeout(() => { window.print(); window.close(); }, 250);</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/20">
              <ClipboardList className="w-6 h-6" />
            </span>
            Órdenes en Tienda y Mesas
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Recibe al instante los pedidos hechos desde el QR o Pantalla Cliente (Para la Mesa o Para Llevar) y cóbralos en Caja.
          </p>
        </div>
        <Button onClick={loadOrders} variant="outline" className="self-start sm:self-auto">
          <RefreshCw className="w-4 h-4 mr-2" /> Actualizar
        </Button>
      </div>

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilter('pending')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filter === 'pending' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Pendientes ({pendingCount})
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filter === 'completed' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Cobradas
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Todas ({orders.length})
          </button>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-slate-400">Cargando órdenes...</Card>
      ) : filteredOrders.length === 0 ? (
        <Card className="p-10 text-center">
          <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-700">No hay órdenes en esta vista</p>
          <p className="text-xs text-slate-400 mt-1">
            Cuando tus clientes escaneen el QR de Tienda/Mesa o usen la Pantalla Cliente, sus órdenes aparecerán aquí.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredOrders.map((ord) => {
            const isDineIn = ord.order_mode === 'dine_in';
            const kStatus = spec.kitchen ? kitchenStatusMap[ord.order_ref] : undefined;
            const waitingKitchen = Boolean(
              spec.kitchen && kStatus && (kStatus === 'pending' || kStatus === 'preparing')
            );
            const isKitchenReady = spec.kitchen && kStatus === 'ready';
            const printDigitalTicket = (ord: ClientScreenOrder) => {
    const dt = new Date(ord.created_at);
    const timeStr = dt.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' });
    const dateStr = dt.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const modeLabel =
      ord.order_mode === 'dine_in'
        ? `PARA LA MESA · ${(ord.table_label || 'MESA 1').toUpperCase()}`
        : 'PARA LLEVAR / MOSTRADOR';

    const win = window.open('', '_blank', 'width=360,height=680');
    if (!win) return;

    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <title>Ticket Digital ORDEN ${ord.order_ref}</title>
        <style>
          @page { size: 80mm auto; margin: 0; }
          body { font-family: 'Courier New', monospace; font-size: 12px; width: 72mm; margin: 4mm auto; color: #000; }
          .header { text-align: center; border-bottom: 2px dashed #000; padding-bottom: 8px; margin-bottom: 8px; }
          .biz { font-size: 14px; font-weight: 900; text-transform: uppercase; }
          .order-num { font-size: 26px; font-weight: 900; margin: 6px 0; border: 2px solid #000; padding: 4px 10px; display: inline-block; letter-spacing: 1px; }
          .mode { font-size: 13px; font-weight: 900; margin: 2px 0 4px; }
          .meta { font-size: 11px; }
          .item { display: flex; justify-content: space-between; font-size: 12px; font-weight: bold; margin: 5px 0; border-bottom: 1px dotted #ccc; padding-bottom: 4px; gap: 6px; }
          .total-row { display: flex; justify-content: space-between; font-size: 16px; font-weight: 900; border-top: 2px dashed #000; border-bottom: 2px dashed #000; padding: 6px 0; margin-top: 8px; }
          .footer { margin-top: 10px; text-align: center; font-size: 11px; line-height: 1.35; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="biz">${activeBusiness?.name || 'Komerz POS'}</div>
          <div class="order-num">ORDEN ${ord.order_ref}</div>
          <div class="mode">${modeLabel}</div>
          <div class="meta">Cliente: ${ord.customer_name || 'Consumidor Final'}</div>
          <div class="meta">${dateStr} · ${timeStr}</div>
        </div>
        <div>
          ${(ord.items || [])
            .map((it) => {
              const sub = Number(it.price || 0) * Number(it.qty || 0);
              return `
                <div class="item">
                  <span>${it.qty}x ${it.name}</span>
                  <span style="white-space:nowrap;">${formatCurrency(sub, currency)}</span>
                </div>
              `;
            })
            .join('')}
        </div>
        <div class="total-row">
          <span>TOTAL:</span>
          <span>${formatCurrency(ord.total, currency)}</span>
        </div>
        <div class="footer">
          <strong>Ticket Digital de Orden</strong><br/>
          Presente este número en caja al momento de recoger o pagar.
        </div>
        <script>setTimeout(() => { window.print(); window.close(); }, 250);</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
              <Card key={ord.id} className="p-5 flex flex-col justify-between gap-4 border-t-4 border-t-sky-500">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-black text-sky-700">ORDEN {ord.order_ref}</span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 shadow-2xs ${
                            isDineIn
                              ? 'bg-purple-600 text-white'
                              : 'bg-sky-600 text-white'
                          }`}
                        >
                          {isDineIn ? (
                            <>
                              <UtensilsCrossed className="w-3.5 h-3.5" /> PARA LA MESA · {ord.table_label || 'Mesa'}
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5" /> PARA LLEVAR
                            </>
                          )}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 mt-1">{ord.customer_name}</h3>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {new Date(ord.created_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${STATUS_BADGE[ord.status].cls}`}>
                        {STATUS_BADGE[ord.status].label}
                      </span>
                      {spec.kitchen && kStatus && ord.status !== 'completed' && ord.status !== 'cancelled' && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                            kStatus === 'ready'
                              ? 'bg-emerald-600 text-white border-emerald-600 animate-pulse'
                              : kStatus === 'preparing'
                              ? 'bg-amber-500 text-slate-950 border-amber-500'
                              : 'bg-orange-100 text-orange-800 border-orange-200'
                          }`}
                        >
                          {kStatus === 'ready'
                            ? '✓ Listo para Entregar'
                            : kStatus === 'preparing'
                            ? '🔥 En Preparación'
                            : '⏳ Pendiente en Cocina'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 space-y-2 border border-slate-100">
                    {(ord.items || []).map((it, idx) => {
                      const imgUrl =
                        it.image_url ||
                        (it.product_id ? productImageMap[it.product_id] : undefined) ||
                        productImageMap[it.name.toLowerCase()];
                      return (
                        <div key={idx} className="flex items-center justify-between gap-2.5 text-xs text-slate-700">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                              {imgUrl ? (
                                <img src={imgUrl} alt={it.name} className="w-full h-full object-cover" />
                              ) : (
                                <Package className="w-4 h-4 text-slate-300" />
                              )}
                            </div>
                            <span className="font-bold truncate">
                              {it.qty}x {it.name}
                            </span>
                          </div>
                          <span className="font-black shrink-0">{formatCurrency(it.price * it.qty, currency)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Orden</span>
                    <span className="text-lg font-black text-slate-900">{formatCurrency(ord.total, currency)}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setTicketOrder(ord)}
                      className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Ver Ticket Digital de la orden"
                    >
                      <Receipt className="w-3.5 h-3.5" /> Ticket
                    </button>
                    {(ord.status === 'pending' || ord.status === 'loaded') && (
                      <>
                        {spec.kitchen && !kStatus && (
                          <button
                            onClick={() => handleSendToKitchen(ord)}
                            className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-black flex items-center gap-1 shadow-xs cursor-pointer"
                            title={`Enviar a ${prepStationLabel}`}
                          >
                            <ChefHat className="w-3.5 h-3.5" /> {prepStationLabel}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={waitingKitchen}
                          onClick={() => handleChargeInPos(ord)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 shadow-sm transition-all ${
                            waitingKitchen
                              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                              : isKitchenReady
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer ring-2 ring-emerald-300'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                          }`}
                          title={
                            waitingKitchen
                              ? 'Se habilitará cuando Cocina marque Listo para Entregar'
                              : 'Cargar al POS y cobrar'
                          }
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          {waitingKitchen
                            ? kStatus === 'preparing'
                              ? 'En Preparación...'
                              : 'En Cocina...'
                            : 'Cobrar en POS'}
                        </button>
                        <button
                          onClick={() => updateOrderStatus(ord.id, 'completed')}
                          className="p-1.5 rounded-xl text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                          title="Marcar como cobrada"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => updateOrderStatus(ord.id, 'cancelled')}
                          className="p-1.5 rounded-xl text-amber-600 hover:bg-amber-50 cursor-pointer"
                          title="Cancelar orden"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => deleteOrder(ord.id)}
                      className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {ticketOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-sm w-full overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-sky-50/70">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-sky-600" />
                <span className="text-sm font-black text-slate-900">Ticket Digital</span>
              </div>
              <button
                onClick={() => setTicketOrder(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 font-mono text-slate-800 space-y-4">
              <div className="text-center border-b-2 border-dashed border-slate-200 pb-4">
                <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                  {activeBusiness?.name || 'Komerz POS'}
                </p>
                <div className="inline-block my-2 px-4 py-1.5 rounded-2xl border-2 border-slate-900 bg-slate-50 text-2xl font-black tracking-wide text-slate-900">
                  ORDEN {ticketOrder.order_ref}
                </div>
                <p className="text-xs font-black text-sky-700 uppercase">
                  {ticketOrder.order_mode === 'dine_in'
                    ? `Para la Mesa · ${ticketOrder.table_label || 'Mesa 1'}`
                    : 'Para Llevar / Mostrador'}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Cliente: {ticketOrder.customer_name || 'Consumidor Final'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {new Date(ticketOrder.created_at).toLocaleDateString('es-BO')} ·{' '}
                  {new Date(ticketOrder.created_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {(ticketOrder.items || []).map((it, idx) => (
                  <div key={idx} className="flex justify-between text-xs border-b border-dotted border-slate-200 pb-1">
                    <span className="font-bold">
                      {it.qty}x {it.name}
                    </span>
                    <span className="font-black">{formatCurrency(it.price * it.qty, currency)}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center border-t-2 border-b-2 border-dashed border-slate-200 py-2.5 text-base font-black text-slate-900">
                <span>TOTAL</span>
                <span>{formatCurrency(ticketOrder.total, currency)}</span>
              </div>

              <div className="flex gap-2 pt-1 font-sans">
                <Button
                  variant="outline"
                  onClick={() => printDigitalTicket(ticketOrder)}
                  className="flex-1 flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-4 h-4" /> Imprimir
                </Button>
                <Button
                  onClick={() => setTicketOrder(null)}
                  className="flex-1 bg-sky-600 hover:bg-sky-700 text-white"
                >
                  Cerrar
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
