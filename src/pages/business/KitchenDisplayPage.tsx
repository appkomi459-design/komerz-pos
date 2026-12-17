import React, { useEffect, useState, useRef } from 'react';
import { UtensilsCrossed, RefreshCw, Clock, Flame, CheckCircle2, Trash2, Copy, ExternalLink, Tv, ChefHat, Package, Volume2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { appNotify } from '@/utils/appNotify';
import { normalizeBusinessKind } from '@/utils/businessUnits';
import { initNotificationAudioUnlock, playOrderNotificationSound } from '@/utils/notificationSound';

interface KitchenOrderItem {
  name: string;
  qty?: number;
  quantity?: number;
  image_url?: string | null;
}

interface KitchenOrder {
  id: string;
  business_id: string;
  order_number: string;
  table_label: string;
  items: KitchenOrderItem[];
  status: 'pending' | 'preparing' | 'ready' | 'delivered';
  notes?: string;
  created_at: string;
}

const COLUMNS: Array<{
  key: KitchenOrder['status'];
  title: string;
  badgeCls: string;
  nextStatus?: KitchenOrder['status'];
  nextLabel?: string;
}> = [
  {
    key: 'pending',
    title: 'Pendientes',
    badgeCls: 'bg-rose-100 text-rose-700 border-rose-200',
    nextStatus: 'preparing',
    nextLabel: 'Iniciar Preparación',
  },
  {
    key: 'preparing',
    title: 'En Cocina',
    badgeCls: 'bg-amber-100 text-amber-800 border-amber-200',
    nextStatus: 'ready',
    nextLabel: 'Marcar Listo',
  },
  {
    key: 'ready',
    title: 'Listos para Entregar',
    badgeCls: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    nextStatus: 'delivered',
    nextLabel: 'Entregado',
  },
];

export const KitchenDisplayPage: React.FC = () => {
  const { activeBusiness } = useBusiness();
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [productImageMap, setProductImageMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const seenIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    return initNotificationAudioUnlock();
  }, []);

  const kind = normalizeBusinessKind(activeBusiness?.business_type);
  const stationTitle =
    kind === 'icecream'
      ? 'Barra de Helados (KDS)'
      : kind === 'bakery'
      ? 'Horno y Pastelería (KDS)'
      : 'Pantalla de Cocina (KDS)';

  const loadOrders = async () => {
    if (!activeBusiness) return;
    try {
      const [{ data, error }, { data: prodRows }] = await Promise.all([
        supabase
          .from('kitchen_orders')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .neq('status', 'delivered')
          .order('created_at', { ascending: true }),
        supabase
          .from('products')
          .select('name, image_url')
          .eq('business_id', activeBusiness.id),
      ]);
      if (error) throw error;
      const imgMap: Record<string, string> = {};
      (prodRows || []).forEach((p: { name: string; image_url?: string | null }) => {
        if (p.image_url) imgMap[p.name.toLowerCase()] = p.image_url;
      });
      setProductImageMap(imgMap);

      const list = (data || []) as KitchenOrder[];
      const currentIds = new Set(list.map((o) => o.id));
      if (seenIdsRef.current !== null) {
        const hasNew = list.some((o) => !seenIdsRef.current!.has(o.id));
        if (hasNew) {
          playOrderNotificationSound('store');
          appNotify('Nuevo pedido recibido en preparación', 'info', stationTitle);
        }
      }
      seenIdsRef.current = currentIds;
      setOrders(list);
    } catch (err: any) {
      appNotify(err?.message || 'Error al cargar pedidos de cocina', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    if (!activeBusiness?.id) return;

    const channel = supabase
      .channel(`admin-kds-${activeBusiness.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'kitchen_orders', filter: `business_id=eq.${activeBusiness.id}` },
        () => {
          loadOrders();
        }
      )
      .subscribe();

    const timer = setInterval(loadOrders, 8000);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(timer);
    };
  }, [activeBusiness?.id]);

  const kdsPublicUrl = activeBusiness?.id ? `${window.location.origin}/kds/${activeBusiness.id}` : '';
  const clientBoardUrl = activeBusiness?.id ? `${window.location.origin}/turnos/${activeBusiness.id}` : '';

  const copyPublicLink = async (url: string, label: string) => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      appNotify(`Link de ${label} copiado. Ábrelo en cualquier dispositivo sin iniciar sesión.`, 'success', 'Link Copiado');
    } catch {
      appNotify(url, 'info', `Link de ${label}`);
    }
  };

  const moveStatus = async (id: string, nextStatus: KitchenOrder['status']) => {
    try {
      const { error } = await supabase
        .from('kitchen_orders')
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
      setOrders((prev) =>
        nextStatus === 'delivered'
          ? prev.filter((o) => o.id !== id)
          : prev.map((o) => (o.id === id ? { ...o, status: nextStatus } : o))
      );
      appNotify('Comanda actualizada', 'success', 'Cocina');
    } catch (err: any) {
      appNotify(err?.message || 'Error al actualizar comanda', 'error');
    }
  };

  const removeOrder = async (id: string) => {
    try {
      const { error } = await supabase.from('kitchen_orders').delete().eq('id', id);
      if (error) throw error;
      setOrders((prev) => prev.filter((o) => o.id !== id));
    } catch (err: any) {
      appNotify(err?.message || 'Error al eliminar comanda', 'error');
    }
  };

  const getElapsedMinutes = (iso: string) => {
    const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    return `${mins} min`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 text-white shadow-lg shadow-orange-500/20">
              <UtensilsCrossed className="w-6 h-6" />
            </span>
            {stationTitle}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Recibe comandas en tiempo real con alerta sonora y foto de cada producto.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => playOrderNotificationSound('store')}
            className="flex items-center gap-1.5"
          >
            <Volume2 className="w-4 h-4 text-orange-600" /> Probar Sonido
          </Button>
          <Button onClick={loadOrders} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" /> Actualizar
          </Button>
        </div>
      </div>

      {activeBusiness?.id && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-4 border border-orange-200 bg-orange-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-black text-orange-800 flex items-center gap-1.5">
                <ChefHat className="w-4 h-4" /> Link Público de Cocina (Sin registro)
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Para tablet o celular en cocina. Ven pedidos y marcan "Listo" en tiempo real.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => copyPublicLink(kdsPublicUrl, 'Cocina')}
                className="px-3 py-1.5 rounded-xl bg-white border border-orange-300 hover:bg-orange-100 text-orange-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copiar
              </button>
              <a
                href={kdsPublicUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Abrir
              </a>
            </div>
          </Card>

          <Card className="p-4 border border-emerald-200 bg-emerald-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-black text-emerald-800 flex items-center gap-1.5">
                <Tv className="w-4 h-4" /> Link Pantalla para Clientes / TV (Sin registro)
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Para televisor del local. Muestra "En Preparación" y "Listos" con sonido.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => copyPublicLink(clientBoardUrl, 'Pantalla Cliente')}
                className="px-3 py-1.5 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Copiar
              </button>
              <a
                href={clientBoardUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Abrir TV
              </a>
            </div>
          </Card>
        </div>
      )}

      {loading ? (
        <Card className="p-8 text-center text-slate-400">Cargando comandas...</Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {COLUMNS.map((col) => {
            const colOrders = orders.filter((o) => o.status === col.key);
            return (
              <div key={col.key} className="space-y-3">
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-slate-200 shadow-sm">
                  <span className="text-sm font-extrabold text-slate-800">{col.title}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${col.badgeCls}`}>
                    {colOrders.length}
                  </span>
                </div>

                {colOrders.length === 0 ? (
                  <Card className="p-6 text-center text-xs text-slate-400">Sin comandas en esta etapa</Card>
                ) : (
                  colOrders.map((ord) => (
                    <Card key={ord.id} className="p-4 space-y-3 border-t-4 border-t-orange-500">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-xs font-black text-orange-600">{ord.order_number}</span>
                          <h3 className="text-lg font-black text-slate-900">{ord.table_label}</h3>
                        </div>
                        <span className="text-xs font-bold text-slate-500 flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-lg">
                          <Clock className="w-3.5 h-3.5" /> {getElapsedMinutes(ord.created_at)}
                        </span>
                      </div>

                      <div className="bg-slate-50 rounded-xl p-3 space-y-2">
                        {ord.items.map((item, idx) => {
                          const img = item.image_url || productImageMap[item.name.toLowerCase()];
                          return (
                            <div key={idx} className="flex items-center gap-2.5 text-sm font-bold text-slate-800">
                              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                                {img ? (
                                  <img src={img} alt={item.name} className="w-full h-full object-cover" />
                                ) : (
                                  <Package className="w-4 h-4 text-slate-300" />
                                )}
                              </div>
                              <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-xs shrink-0">
                                {item.qty ?? item.quantity ?? 1}x
                              </span>
                              <span>{item.name}</span>
                            </div>
                          );
                        })}
                      </div>

                      {ord.notes && (
                        <p className="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-lg">
                          Nota: {ord.notes}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        {col.nextStatus && (
                          <button
                            onClick={() => moveStatus(ord.id, col.nextStatus!)}
                            className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                          >
                            {col.key === 'pending' && <Flame className="w-3.5 h-3.5 text-amber-400" />}
                            {col.key !== 'pending' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                            {col.nextLabel}
                          </button>
                        )}
                        <button
                          onClick={() => removeOrder(ord.id)}
                          className="p-2 rounded-xl text-rose-500 hover:bg-rose-50"
                          title="Eliminar comanda"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
