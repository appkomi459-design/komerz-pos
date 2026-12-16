import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { UtensilsCrossed, Clock, Flame, CheckCircle2, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface KitchenOrderItem {
  name: string;
  qty?: number;
  quantity?: number;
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
    title: 'En Cocina',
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

export const PublicKitchenDisplayPage: React.FC = () => {
  const { businessId } = useParams<{ businessId: string }>();
  const [businessName, setBusinessName] = useState('Cocina');
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowTick, setNowTick] = useState(Date.now());

  const loadOrders = useCallback(async () => {
    if (!businessId) return;
    try {
      const { data } = await supabase
        .from('kitchen_orders')
        .select('*')
        .eq('business_id', businessId)
        .neq('status', 'delivered')
        .order('created_at', { ascending: true });
      setOrders((data || []) as KitchenOrder[]);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    if (!businessId) return;
    supabase
      .from('businesses')
      .select('name')
      .eq('id', businessId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.name) setBusinessName(data.name);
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

    const pollTimer = setInterval(loadOrders, 6000);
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
    <div className="min-h-screen bg-slate-950 text-white p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600">
            <UtensilsCrossed className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">{businessName} · Pantalla de Cocina</h1>
            <p className="text-xs text-slate-400">Actualización automática en tiempo real (sin inicio de sesión)</p>
          </div>
        </div>
        <button
          onClick={loadOrders}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" /> Actualizar
        </button>
      </header>

      {loading ? (
        <div className="text-center py-20 text-slate-400">Cargando comandas...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {COLUMNS.map((col) => {
            const list = orders.filter((o) => o.status === col.key);
            return (
              <div key={col.key} className="space-y-3">
                <div className={`px-4 py-2.5 rounded-2xl flex items-center justify-between font-black ${col.headerCls}`}>
                  <span>{col.title}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-black/20 text-sm">{list.length}</span>
                </div>

                {list.length === 0 ? (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-xs text-slate-500">
                    Sin pedidos en esta etapa
                  </div>
                ) : (
                  list.map((ord) => (
                    <div key={ord.id} className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3 shadow-lg">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-xs font-black text-orange-400">{ord.order_number}</span>
                          <h2 className="text-xl font-black text-white">{ord.table_label}</h2>
                        </div>
                        <span className="text-xs font-bold text-slate-300 bg-slate-800 px-2.5 py-1 rounded-lg flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-amber-400" /> {getElapsed(ord.created_at)}
                        </span>
                      </div>

                      <div className="bg-slate-950/70 rounded-xl p-3 space-y-1.5">
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-sm font-bold">
                            <span className="px-2 py-0.5 rounded-md bg-orange-500 text-white text-xs">{it.qty ?? it.quantity ?? 1}x</span>
                            <span className="text-slate-100">{it.name}</span>
                          </div>
                        ))}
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
