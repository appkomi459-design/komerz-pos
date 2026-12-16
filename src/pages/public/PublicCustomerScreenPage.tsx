import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Monitor, ShoppingBag, CheckCircle2, Sparkles, UserCheck, Store } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/utils/formatters';

interface VisorItem {
  name: string;
  qty: number;
  price: number;
  subtotal: number;
  image_url?: string | null;
}

interface VisorPayload {
  status: 'idle' | 'cart' | 'paid';
  sellerName?: string;
  customerName?: string;
  items: VisorItem[];
  subtotal: number;
  discountAmount?: number;
  total: number;
  paymentMethod?: string;
}

interface ShowcaseProduct {
  id: string;
  name: string;
  sale_price: number;
  image_url?: string | null;
  unit?: string | null;
  description?: string | null;
}

export const PublicCustomerScreenPage: React.FC = () => {
  const { businessId, sellerId } = useParams<{ businessId: string; sellerId?: string }>();
  const [searchParams] = useSearchParams();
  const sellerNameParam = searchParams.get('v') || '';

  const [businessName, setBusinessName] = useState('Komerz');
  const [currency, setCurrency] = useState('BOB');
  const [products, setProducts] = useState<ShowcaseProduct[]>([]);
  const [pageIdx, setPageIdx] = useState(0);

  const [visor, setVisor] = useState<VisorPayload>({
    status: 'idle',
    sellerName: sellerNameParam,
    items: [],
    subtotal: 0,
    discountAmount: 0,
    total: 0,
  });

  useEffect(() => {
    if (!businessId) return;
    supabase
      .from('businesses')
      .select('name, currency')
      .eq('id', businessId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.name) setBusinessName(data.name);
        if (data?.currency) setCurrency(data.currency);
      });

    supabase
      .from('products')
      .select('id, name, sale_price, image_url, unit, description')
      .eq('business_id', businessId)
      .eq('is_active', true)
      .gt('stock', 0)
      .order('name')
      .limit(48)
      .then(({ data }) => {
        setProducts((data || []) as ShowcaseProduct[]);
      });
  }, [businessId]);

  // Rotar productos en vitrina cada 7 segundos cuando la caja está libre
  useEffect(() => {
    if (products.length <= 6) return;
    const timer = setInterval(() => {
      setPageIdx((prev) => (prev + 1) % Math.ceil(products.length / 6));
    }, 7000);
    return () => clearInterval(timer);
  }, [products.length]);

  // Canal individual por vendedor (businessId + sellerId) en tiempo real
  useEffect(() => {
    if (!businessId) return;
    const channelName = `pos-visor-${businessId}-${sellerId || 'owner'}`;
    const channel = supabase.channel(channelName);

    let paidResetTimer: ReturnType<typeof setTimeout> | null = null;

    channel
      .on('broadcast', { event: 'visor_update' }, ({ payload }) => {
        const next = payload as VisorPayload;
        setVisor(next);
        if (paidResetTimer) clearTimeout(paidResetTimer);
        if (next.status === 'paid') {
          paidResetTimer = setTimeout(() => {
            setVisor((prev) => ({
              status: 'idle',
              sellerName: prev.sellerName || sellerNameParam,
              items: [],
              subtotal: 0,
              discountAmount: 0,
              total: 0,
            }));
          }, 7000);
        }
      })
      .subscribe();

    return () => {
      if (paidResetTimer) clearTimeout(paidResetTimer);
      supabase.removeChannel(channel);
    };
  }, [businessId, sellerId, sellerNameParam]);

  const visibleShowcase = useMemo(() => {
    const start = pageIdx * 6;
    return products.slice(start, start + 6);
  }, [products, pageIdx]);

  const activeSeller = visor.sellerName || sellerNameParam || 'Caja Principal';

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 sm:p-8 flex flex-col">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-3xl font-black tracking-tight">{businessName}</h1>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              Atendido por: <strong className="text-emerald-300">{activeSeller}</strong>
            </p>
          </div>
        </div>
        <div className="px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300 flex items-center gap-2">
          <Monitor className="w-4 h-4 text-emerald-400" />
          {visor.status === 'cart'
            ? 'Cobro en Curso'
            : visor.status === 'paid'
            ? 'Compra Confirmada'
            : 'Vitrina de Productos'}
        </div>
      </header>

      {/* MODO 1: COMPRA CONFIRMADA */}
      {visor.status === 'paid' && (
        <main className="flex-1 flex items-center justify-center py-10">
          <div className="max-w-lg w-full rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-700 p-8 sm:p-12 text-center shadow-2xl shadow-emerald-600/30 space-y-4">
            <CheckCircle2 className="w-16 h-16 mx-auto text-white" />
            <h2 className="text-3xl sm:text-4xl font-black">¡Gracias por su compra!</h2>
            <p className="text-emerald-100 text-sm font-semibold">
              {visor.customerName && visor.customerName !== 'Consumidor Final'
                ? `Cliente: ${visor.customerName}`
                : 'Su pago fue procesado correctamente'}
            </p>
            <div className="bg-black/20 rounded-2xl p-4">
              <span className="text-xs uppercase font-bold text-emerald-100 block">Total Pagado</span>
              <span className="text-4xl sm:text-5xl font-black">
                {formatCurrency(visor.total, currency)}
              </span>
            </div>
          </div>
        </main>
      )}

      {/* MODO 2: COBRO EN VIVO (VISOR DE CAJA) */}
      {visor.status === 'cart' && visor.items.length > 0 && (
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
          <div className="lg:col-span-8 rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 flex flex-col">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
              <h2 className="text-lg sm:text-xl font-black flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-emerald-400" /> Detalle de su compra
              </h2>
              <span className="text-xs font-bold text-slate-400">
                {visor.items.reduce((s, i) => s + i.qty, 0)} producto(s)
              </span>
            </div>

            <div className="space-y-3 flex-1 overflow-y-auto">
              {visor.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-800"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-5 h-5 text-slate-500" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-base sm:text-lg font-extrabold text-white truncate">{item.name}</div>
                      <div className="text-xs text-slate-400">
                        {item.qty} × {formatCurrency(item.price, currency)}
                      </div>
                    </div>
                  </div>
                  <div className="text-lg sm:text-xl font-black text-emerald-400 shrink-0">
                    {formatCurrency(item.subtotal, currency)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 border border-emerald-500/40 p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold uppercase text-slate-400">Cliente</span>
                <p className="text-lg font-extrabold text-white mt-0.5">
                  {visor.customerName || 'Consumidor Final'}
                </p>
              </div>
              <div className="border-t border-slate-700 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-300">
                  <span>Subtotal</span>
                  <span className="font-bold">{formatCurrency(visor.subtotal, currency)}</span>
                </div>
                {(visor.discountAmount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Descuento</span>
                    <span className="font-bold">-{formatCurrency(visor.discountAmount || 0, currency)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-emerald-500 text-slate-950 p-5 text-center shadow-xl shadow-emerald-500/20">
              <span className="text-xs font-black uppercase tracking-wider block">Total a Pagar</span>
              <span className="text-4xl sm:text-5xl font-black tracking-tight block mt-1">
                {formatCurrency(visor.total, currency)}
              </span>
            </div>
          </div>
        </main>
      )}

      {/* MODO 3: VITRINA DE PRODUCTOS (CAJA LIBRE) */}
      {(visor.status === 'idle' || (visor.status === 'cart' && visor.items.length === 0)) && (
        <main className="flex-1 pt-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-2xl font-black flex items-center gap-2 text-amber-300">
              <Sparkles className="w-5 h-5" /> Nuestros Productos Disponibles
            </h2>
            {products.length > 6 && (
              <span className="text-xs font-bold text-slate-400">
                Página {pageIdx + 1} de {Math.ceil(products.length / 6)}
              </span>
            )}
          </div>

          {visibleShowcase.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-lg font-semibold">
              ¡Bienvenido a {businessName}! Estamos listos para atenderte.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 flex-1">
              {visibleShowcase.map((p) => (
                <div
                  key={p.id}
                  className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col shadow-lg"
                >
                  <div className="h-44 sm:h-52 bg-slate-800/70 flex items-center justify-center overflow-hidden">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <ShoppingBag className="w-12 h-12 text-slate-600" />
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-black text-white line-clamp-2">{p.name}</h3>
                      {p.description && (
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">{p.description}</p>
                      )}
                    </div>
                    <div className="flex items-baseline justify-between pt-2 border-t border-slate-800">
                      <span className="text-xs font-bold text-slate-400 uppercase">{p.unit || 'Unidad'}</span>
                      <span className="text-2xl font-black text-emerald-400">
                        {formatCurrency(p.sale_price, currency)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
};
