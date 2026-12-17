import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { UtensilsCrossed, Clock, Flame, CheckCircle2, RefreshCw, Package, Volume2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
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

export const PublicKitchenDisplayPage: React.FC = () => {
  const { businessId } = useParams<{ businessId: string }>();
  const [businessName, setBusinessName] = useState('Cocina');
  const [businessType, setBusinessType] = useState('restaurant');
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [productImageMap, setProductImageMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [nowTick, setNowTick] = useState(Date.now());
  const seenIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    return initNotificationAudioUnlock();
  }, []);

  const kind = normalizeBusinessKind(businessType);
  const stationTheme =
    kind === 'icecream'
      ? {
          title: 'Barra de Helados y Postres',
          bg: 'bg-gradient-to-br from-fuchsia-950 via-slate-950 to-cyan-950',
          iconBg: 'from-pink-500 to-cyan-500',
          cardBorder: 'border-pink-500/40',
          orderColor: 'text-pink-400',
          inPrepTitle: 'Preparando',
        }
      : kind === 'bakery'
      ? {
          title: 'Horno y Pastelería',
          bg: 'bg-gradient-to-br from-amber-950 via-stone-950 to-yellow-950',
          iconBg: 'from-amber-500 to-orange-600',
          cardBorder: 'border-amber-500/40',
          orderColor: 'text-amber-400',
          inPrepTitle: 'En Horno / Decorando',
        }
      : {
          title: 'Pantalla de Cocina',
          bg: 'bg-gradient-to-br from-stone-950 via-orange-950/70 to-red-950/60',
          iconBg: 'from-orange-500 to-rose-600',
          cardBorder: 'border-orange-500/40',
          orderColor: 'text-orange-400',
          inPrepTitle: 'En Cocina',
        };

  const columns: Array<{
    key: 'pending' | 'preparing' | 'ready';
    title: string;
    headerCls: string;
    nextStatus: KitchenOrder['status'];
    nextLabel: string;
  }> = [
    {
      key: 'pending',
      title: 'Pendientes',
      headerCls: 'bg-rose-600 text-white',
      nextStatus: 'preparing',
      nextLabel: 'Iniciar Preparación',
    },
    {
      key: 'preparing',
      title: stationTheme.inPrepTitle,
      headerCls: 'bg-amber-500 text-slate-950',
      nextStatus: 'ready',
      nextLabel: 'Marcar Listo',
    },
    {
      key: 'ready',
      title: 'Listos para Entregar',
      headerCls: 'bg-emerald-600 text-white',
      nextStatus: 'delivered',
      nextLabel: 'Entregado',
    },
  ];

  const loadOrders = useCallback(async () => {
    if (!businessId) return;
    try {
      const { data } = await supabase
        .from('kitchen_orders')
        .select('*')
        .eq('business_id', businessId)
        .neq('status', 'delivered')
        .order('created_at', { ascending: true });
      const list = (data || []) as KitchenOrder[];

      const currentIds = new Set(list.map((o) => o.id));
      if (seenIdsRef.current !== null) {
        const hasNew = list.some((o) => !seenIdsRef.current!.has(o.id));
        if (hasNew) {
          playOrderNotificationSound('store');
        }
      }
      seenIdsRef.current = currentIds;
      setOrders(list);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    if (!businessId) return;
    seenIdsRef.current = null;
    supabase
      .from('businesses')
      .select('name, business_type')
      .eq('id', businessId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.name) setBusinessName(data.name);
        if (data?.business_type) setBusinessType(data.business_type);
      });

    supabase
      .from('products')
      .select('name, image_url')
      .eq('business_id', businessId)
      .then(({ data }) => {
        const map: Record<string, string> = {};
        (data || []).forEach((p: { name: string; image_url?: string | null }) => {
          if (p.image_url) map[p.name.toLowerCase()] = p.image_url;
        });
        setProductImageMap(map);
      });

    loadOrders();

    const channel = supabase
      .channel(`public-kds-${businessId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'kitchen_orders', filter: `business_id=eq.${businessId}` },
        () => {
          loadOrders();
        }
      )
      .subscribe();

    const pollTimer = setInterval(loadOrders, 5000);
    const clockTimer = setInterval(() => setNowTick(Date.now()), 30000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollTimer);
      clearInterval(clockTimer);
    };
  }, [businessId, loadOrders]);

  const moveStatus = async (id: string, nextStatus: KitchenOrder['status']) => {
    setOrders((prev) =>
      nextStatus === 'delivered'
        ? prev.filter((o) => o.id !== id)
        : prev.map((o) => (o.id === id ? { ...o, status: nextStatus } : o))
    );
    await supabase
      .from('kitchen_orders')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', id);
  };

  const getElapsed = (iso: string) => {
    const mins = Math.max(0, Math.floor((nowTick - new Date(iso).getTime()) / 60000));
    return `${mins} min`;
  };

  return (
    <div className={`min-h-screen ${stationTheme.bg} text-white p-4 sm:p-6`}>
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/15">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-2xl bg-gradient-to-br ${stationTheme.iconBg} shadow-lg`}>
            <UtensilsCrossed className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              {businessName} · {stationTheme.title}
            </h1>
            <p className="text-xs text-white/70">Actualización automática en tiempo real con alerta sonora</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => playOrderNotificationSound('store')}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            title="Probar y activar sonido de alerta"
          >
            <Volume2 className="w-4 h-4 text-amber-300" /> Sonido
          </button>
          <button
            onClick={loadOrders}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Actualizar
          </button>
        </div>
      </header>

      {loading ? (
        <div className="text-center py-20 text-white/60">Cargando comandas...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {columns.map((col) => {
            const list = orders.filter((o) => o.status === col.key);
            return (
              <div key={col.key} className="space-y-3">
                <div className={`px-4 py-2.5 rounded-2xl flex items-center justify-between font-black shadow-md ${col.headerCls}`}>
                  <span>{col.title}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-black/20 text-sm">{list.length}</span>
                </div>

                {list.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-black/25 p-8 text-center text-xs text-white/50">
                    Sin pedidos en esta etapa
                  </div>
                ) : (
                  list.map((ord) => (
                    <div key={ord.id} className={`rounded-2xl bg-slate-900/90 border ${stationTheme.cardBorder} p-4 space-y-3 shadow-xl`}>
                      <div className="flex items-start justify-between">
                        <div>
                          <span className={`text-xs font-black ${stationTheme.orderColor}`}>{ord.order_number}</span>
                          <h2 className="text-xl font-black text-white">{ord.table_label}</h2>
                        </div>
                        <span className="text-xs font-bold text-slate-300 bg-white/10 px-2.5 py-1 rounded-lg flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-amber-400" /> {getElapsed(ord.created_at)}
                        </span>
                      </div>

                      <div className="bg-black/35 rounded-xl p-3 space-y-2 border border-white/10">
                        {ord.items.map((it, idx) => {
                          const img = it.image_url || productImageMap[it.name.toLowerCase()];
                          return (
                            <div key={idx} className="flex items-center gap-2.5 text-sm font-bold">
                              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 overflow-hidden flex items-center justify-center shrink-0">
                                {img ? (
                                  <img src={img} alt={it.name} className="w-full h-full object-cover" />
                                ) : (
                                  <Package className="w-4 h-4 text-white/40" />
                                )}
                              </div>
                              <span className="px-2 py-0.5 rounded-md bg-orange-500 text-white text-xs shrink-0">
                                {it.qty ?? it.quantity ?? 1}x
                              </span>
                              <span className="text-slate-100">{it.name}</span>
                            </div>
                          );
                        })}
                      </div>

                      {ord.notes && (
                        <div className="text-xs font-semibold text-amber-300 bg-amber-950/50 border border-amber-800/50 rounded-lg px-3 py-1.5">
                          Nota: {ord.notes}
                        </div>
                      )}

                      <button
                        onClick={() => moveStatus(ord.id, col.nextStatus)}
                        className="w-full py-2.5 px-4 rounded-xl bg-white text-slate-950 hover:bg-slate-200 font-black text-xs uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        {col.key === 'pending' ? (
                          <Flame className="w-4 h-4 text-orange-600" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                        {col.nextLabel}
                      </button>
                    </div>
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
