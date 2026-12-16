import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Volume2, VolumeX, Maximize2, ChefHat, BellRing } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface BoardOrder {
  id: string;
  order_number: string;
  table_label: string;
  status: 'pending' | 'preparing' | 'ready' | 'delivered';
  created_at: string;
}

function playReadyBell() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.18, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.48);
    });
  } catch {}
}

export const PublicOrderBoardPage: React.FC = () => {
  const { businessId } = useParams<{ businessId: string }>();
  const [businessName, setBusinessName] = useState('Turnos');
  const [orders, setOrders] = useState<BoardOrder[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const prevReadyIdsRef = useRef<Set<string>>(new Set());
  const firstLoadRef = useRef(true);

  const loadOrders = useCallback(async () => {
    if (!businessId) return;
    const { data } = await supabase
      .from('kitchen_orders')
      .select('id, order_number, table_label, status, created_at')
      .eq('business_id', businessId)
      .neq('status', 'delivered')
      .order('created_at', { ascending: true });

    const list = (data || []) as BoardOrder[];
    const currentReadyIds = new Set(list.filter((o) => o.status === 'ready').map((o) => o.id));

    if (!firstLoadRef.current && soundEnabled) {
      let hasNewReady = false;
      currentReadyIds.forEach((id) => {
        if (!prevReadyIdsRef.current.has(id)) hasNewReady = true;
      });
      if (hasNewReady) playReadyBell();
    }

    firstLoadRef.current = false;
    prevReadyIdsRef.current = currentReadyIds;
    setOrders(list);
  }, [businessId, soundEnabled]);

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
      .channel(`public-board-${businessId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'kitchen_orders', filter: `business_id=eq.${businessId}` },
        () => {
          loadOrders();
        }
      )
      .subscribe();

    const pollTimer = setInterval(loadOrders, 4000);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollTimer);
    };
  }, [businessId, loadOrders]);

  const preparing = orders.filter((o) => o.status === 'pending' || o.status === 'preparing');
  const ready = orders.filter((o) => o.status === 'ready');

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 sm:p-8 flex flex-col">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-widest text-amber-400">
            Estado de Pedidos en Tiempo Real
          </span>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight mt-0.5">{businessName}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playReadyBell();
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
              soundEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {soundEnabled ? 'Sonido Activo' : 'Sin Sonido'}
          </button>
          <button
            onClick={toggleFullscreen}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" /> Pantalla Completa
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6">
        {/* EN PREPARACIÓN */}
        <section className="rounded-3xl bg-slate-900 border border-slate-800 p-6 flex flex-col">
          <div className="flex items-center gap-3 pb-4 mb-5 border-b border-slate-800">
            <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-400">
              <ChefHat className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-amber-400 uppercase tracking-wide">
                En Preparación
              </h2>
              <p className="text-xs text-slate-400">Estamos preparando tu orden</p>
            </div>
          </div>

          {preparing.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-lg font-semibold">
              No hay órdenes en espera
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {preparing.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl bg-slate-800/80 border border-amber-500/30 p-4 text-center"
                >
                  <div className="text-2xl sm:text-4xl font-black text-amber-300 tracking-tight">
                    {ord.order_number}
                  </div>
                  <div className="text-xs font-bold text-slate-300 mt-1 truncate">{ord.table_label}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* LISTOS PARA RETIRAR */}
        <section className="rounded-3xl bg-emerald-950/40 border-2 border-emerald-500/50 p-6 flex flex-col">
          <div className="flex items-center gap-3 pb-4 mb-5 border-b border-emerald-800/60">
            <div className="p-3 rounded-2xl bg-emerald-500 text-slate-950">
              <BellRing className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-emerald-400 uppercase tracking-wide">
                ¡Listos para Retirar!
              </h2>
              <p className="text-xs text-emerald-200/70">Pasa por mostrador con tu ticket</p>
            </div>
          </div>

          {ready.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-lg font-semibold">
              Esperando próximas órdenes listas
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {ready.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl bg-emerald-500 text-slate-950 p-5 text-center shadow-xl shadow-emerald-500/20 animate-pulse"
                >
                  <div className="text-3xl sm:text-5xl font-black tracking-tight">{ord.order_number}</div>
                  <div className="text-xs sm:text-sm font-extrabold mt-1 truncate">{ord.table_label}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
