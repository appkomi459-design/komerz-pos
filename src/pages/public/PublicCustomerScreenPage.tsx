import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Monitor,
  ShoppingBag,
  CheckCircle2,
  Sparkles,
  UserCheck,
  Store,
  Search,
  Eye,
  Plus,
  Minus,
  Trash2,
  Send,
  X,
  Ticket,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/utils/formatters';
import { normalizeBusinessKind } from '@/utils/businessUnits';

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
  stock: number;
  image_url?: string | null;
  unit?: string | null;
  description?: string | null;
}

interface ClientCartItem {
  product: ShowcaseProduct;
  qty: number;
}

export const PublicCustomerScreenPage: React.FC = () => {
  const { businessId, sellerId } = useParams<{ businessId: string; sellerId?: string }>();
  const [searchParams] = useSearchParams();
  const sellerNameParam = searchParams.get('v') || '';

  const [businessName, setBusinessName] = useState('Komerz');
  const [businessType, setBusinessType] = useState<string>('general');
  const [currency, setCurrency] = useState('BOB');
  const [products, setProducts] = useState<ShowcaseProduct[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [pageIdx, setPageIdx] = useState(0);

  // Carrito táctil del cliente
  const [clientCart, setClientCart] = useState<ClientCartItem[]>([]);
  const [clientNameInput, setClientNameInput] = useState('');
  const [detailProduct, setDetailProduct] = useState<ShowcaseProduct | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [submittedOrderInfo, setSubmittedOrderInfo] = useState<{
    orderRef: string;
    total: number;
    customerName: string;
  } | null>(null);

  const channelRef = React.useRef<ReturnType<typeof supabase.channel> | null>(null);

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
      .select('name, currency, business_type')
      .eq('id', businessId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.name) setBusinessName(data.name);
        if (data?.currency) setCurrency(data.currency);
        if (data?.business_type) setBusinessType(data.business_type);
      });

    supabase
      .from('products')
      .select('id, name, sale_price, stock, image_url, unit, description')
      .eq('business_id', businessId)
      .eq('is_active', true)
      .gt('stock', 0)
      .order('name')
      .limit(120)
      .then(({ data }) => {
        setProducts((data || []) as ShowcaseProduct[]);
      });
  }, [businessId]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
    );
  }, [products, searchTerm]);

  // Rotar productos en vitrina solo si no está buscando ni armando pedido
  useEffect(() => {
    if (filteredProducts.length <= 6 || searchTerm.trim() || clientCart.length > 0) return;
    const timer = setInterval(() => {
      setPageIdx((prev) => (prev + 1) % Math.ceil(filteredProducts.length / 6));
    }, 8000);
    return () => clearInterval(timer);
  }, [filteredProducts.length, searchTerm, clientCart.length]);

  useEffect(() => {
    setPageIdx(0);
  }, [searchTerm]);

  // Canal individual por vendedor (businessId + sellerId) en tiempo real
  useEffect(() => {
    if (!businessId) return;
    const channelName = `pos-visor-${businessId}-${sellerId || 'owner'}`;
    const channel = supabase.channel(channelName);
    channelRef.current = channel;

    let paidResetTimer: ReturnType<typeof setTimeout> | null = null;

    channel
      .on('broadcast', { event: 'visor_update' }, ({ payload }) => {
        const next = payload as VisorPayload;
        setVisor(next);
        if (next.status === 'paid') {
          setClientCart([]);
          setSubmittedOrderInfo(null);
        }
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
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [businessId, sellerId, sellerNameParam]);

  const visibleShowcase = useMemo(() => {
    if (searchTerm.trim()) return filteredProducts.slice(0, 18);
    const start = pageIdx * 6;
    return filteredProducts.slice(start, start + 6);
  }, [filteredProducts, pageIdx, searchTerm]);

  const activeSeller = visor.sellerName || sellerNameParam || 'Caja Principal';
  const kind = normalizeBusinessKind(businessType);
  const needsOrderTicket = kind === 'restaurant' || kind === 'icecream' || kind === 'bakery';

  const addToClientCart = (product: ShowcaseProduct, qtyToAdd = 1) => {
    setClientCart((prev) => {
      const idx = prev.findIndex((c) => c.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        const maxStock = Math.max(1, Number(product.stock) || 999);
        next[idx] = {
          ...next[idx],
          qty: Math.min(maxStock, next[idx].qty + qtyToAdd),
        };
        return next;
      }
      return [...prev, { product, qty: Math.min(Math.max(1, Number(product.stock) || 999), qtyToAdd) }];
    });
  };

  const updateClientQty = (productId: string, delta: number) => {
    setClientCart((prev) =>
      prev
        .map((c) => {
          if (c.product.id !== productId) return c;
          const maxStock = Math.max(1, Number(c.product.stock) || 999);
          const nextQty = Math.min(maxStock, c.qty + delta);
          return nextQty <= 0 ? null : { ...c, qty: nextQty };
        })
        .filter(Boolean) as ClientCartItem[]
    );
  };

  const clientTotal = useMemo(
    () => clientCart.reduce((s, c) => s + Number(c.product.sale_price) * c.qty, 0),
    [clientCart]
  );

  const handleSubmitClientOrder = async () => {
    if (clientCart.length === 0 || !channelRef.current) return;
    const orderRef = `#${Math.floor(10 + Math.random() * 90)}`;
    const customerName = clientNameInput.trim() || 'Consumidor Final';

    await channelRef.current.send({
      type: 'broadcast',
      event: 'client_order_submitted',
      payload: {
        orderRef,
        customerName,
        total: Number(clientTotal.toFixed(2)),
        items: clientCart.map((c) => ({
          product_id: c.product.id,
          name: c.product.name,
          qty: c.qty,
          price: Number(c.product.sale_price),
        })),
      },
    });

    setSubmittedOrderInfo({
      orderRef,
      total: Number(clientTotal.toFixed(2)),
      customerName,
    });
    setClientCart([]);
    setClientNameInput('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 sm:p-6 flex flex-col">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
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
            : 'Autoservicio Táctil'}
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

      {/* MODO 1B: ORDEN ENVIADA DESDE PANTALLA CLIENTE */}
      {visor.status !== 'paid' && visor.status !== 'cart' && submittedOrderInfo && (
        <main className="flex-1 flex items-center justify-center py-10">
          <div className="max-w-lg w-full rounded-3xl bg-slate-900 border-2 border-emerald-500 p-8 text-center shadow-2xl space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500 text-slate-950 mx-auto flex items-center justify-center">
              <Ticket className="w-9 h-9" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-emerald-400">
                {needsOrderTicket ? 'Orden Generada' : 'Pedido Enviado a Caja'}
              </span>
              <h2 className="text-4xl font-black text-white mt-1">
                {needsOrderTicket ? `ORDEN ${submittedOrderInfo.orderRef}` : '¡Pedido Recibido!'}
              </h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {needsOrderTicket
                ? `Tu pedido ya llegó a ${activeSeller}. Pasa por caja para abonar (${formatCurrency(submittedOrderInfo.total, currency)}) y recibir tu ticket oficial.`
                : `Tu pedido ya llegó al asesor (${activeSeller}). Acércate a caja para elegir tu forma de pago (QR, Efectivo o Tarjeta) y recibir tu comprobante.`}
            </p>
            <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800">
              <span className="text-xs text-slate-400 block">Total Estimado</span>
              <span className="text-3xl font-black text-emerald-400">
                {formatCurrency(submittedOrderInfo.total, currency)}
              </span>
            </div>
            <button
              onClick={() => setSubmittedOrderInfo(null)}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm cursor-pointer"
            >
              Hacer otro pedido / Volver a productos
            </button>
          </div>
        </main>
      )}

      {/* MODO 2: COBRO EN VIVO (VISOR DE CAJA DESDE EL POS) */}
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

      {/* MODO 3: VITRINA TÁCTIL + CARRITO DE AUTOSERVICIO */}
      {!submittedOrderInfo && (visor.status === 'idle' || (visor.status === 'cart' && visor.items.length === 0)) && (
        <main className="flex-1 pt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className={`${clientCart.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg sm:text-xl font-black flex items-center gap-2 text-amber-300">
                <Sparkles className="w-5 h-5" /> Toca un producto para ver detalles y pedir
              </h2>
              <div className="relative sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar producto..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {visibleShowcase.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-slate-500 text-lg font-semibold py-16">
                No hay productos disponibles con esa búsqueda.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {visibleShowcase.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-3xl bg-slate-900 border border-slate-800 hover:border-emerald-500/60 overflow-hidden flex flex-col shadow-lg transition-all"
                  >
                    <div
                      onClick={() => {
                        setDetailProduct(p);
                        setDetailQty(1);
                      }}
                      className="h-40 sm:h-44 bg-slate-800/70 relative flex items-center justify-center overflow-hidden cursor-pointer"
                    >
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        <ShoppingBag className="w-12 h-12 text-slate-600" />
                      )}
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-950/85 border border-slate-700 text-[11px] font-black text-emerald-300">
                        Stock: {p.stock}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailProduct(p);
                          setDetailQty(1);
                        }}
                        className="absolute top-3 right-3 p-2 rounded-full bg-slate-950/85 hover:bg-emerald-600 text-white border border-slate-700 cursor-pointer"
                        title="Ver detalles"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3 className="text-base font-black text-white line-clamp-2">{p.name}</h3>
                        {p.description && (
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">{p.description}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">
                            {p.unit || 'Unidad'}
                          </span>
                          <span className="text-xl font-black text-emerald-400">
                            {formatCurrency(p.sale_price, currency)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => addToClientCart(p, 1)}
                          className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/20"
                        >
                          <Plus className="w-4 h-4" /> Pedir
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PANEL DE PEDIDO TÁCTIL DEL CLIENTE */}
          {clientCart.length > 0 && (
            <aside className="lg:col-span-4 rounded-3xl bg-slate-900 border-2 border-emerald-500/50 p-5 flex flex-col justify-between space-y-4 h-fit lg:sticky lg:top-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-emerald-400" /> Tu Pedido
                  </h3>
                  <button
                    type="button"
                    onClick={() => setClientCart([])}
                    className="text-xs font-bold text-rose-400 hover:underline cursor-pointer"
                  >
                    Vaciar
                  </button>
                </div>

                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {clientCart.map((c) => (
                    <div
                      key={c.product.id}
                      className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-white truncate">{c.product.name}</div>
                        <div className="text-[11px] text-emerald-400 font-bold">
                          {formatCurrency(Number(c.product.sale_price) * c.qty, currency)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateClientQty(c.product.id, -1)}
                          className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-black">{c.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateClientQty(c.product.id, 1)}
                          className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateClientQty(c.product.id, -9999)}
                          className="p-1.5 text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Tu Nombre (Opcional)
                  </label>
                  <input
                    type="text"
                    value={clientNameInput}
                    onChange={(e) => setClientNameInput(e.target.value)}
                    placeholder="Ej. Carlos"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-300">Total Pedido:</span>
                  <span className="text-2xl font-black text-emerald-400">
                    {formatCurrency(clientTotal, currency)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSubmitClientOrder}
                  className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {needsOrderTicket ? 'Generar Orden y Enviar a Caja' : 'Enviar Pedido al Asesor / Caja'}
                </button>
              </div>
            </aside>
          )}
        </main>
      )}

      {/* MODAL DE DETALLE DEL PRODUCTO (TÁCTIL) */}
      {detailProduct && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-3xl bg-slate-900 border border-slate-700 overflow-hidden shadow-2xl">
            <div className="h-56 bg-slate-800 relative flex items-center justify-center">
              {detailProduct.image_url ? (
                <img
                  src={detailProduct.image_url}
                  alt={detailProduct.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ShoppingBag className="w-16 h-16 text-slate-600" />
              )}
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-slate-950/80 text-white hover:bg-rose-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xl font-black text-white">{detailProduct.name}</h3>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                    Disponible en stock: {detailProduct.stock} {detailProduct.unit || 'unid.'}
                  </span>
                </div>
                <span className="text-2xl font-black text-emerald-400">
                  {formatCurrency(detailProduct.sale_price, currency)}
                </span>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">
                {detailProduct.description || 'Producto disponible para compra inmediata en tienda.'}
              </p>

              <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-2xl p-3">
                <span className="text-xs font-bold text-slate-400 uppercase">Cantidad</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-lg font-black w-8 text-center">{detailQty}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDetailQty((q) => Math.min(Math.max(1, Number(detailProduct.stock) || 999), q + 1))
                    }
                    className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  addToClientCart(detailProduct, detailQty);
                  setDetailProduct(null);
                }}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm cursor-pointer"
              >
                Agregar al Pedido ({formatCurrency(Number(detailProduct.sale_price) * detailQty, currency)})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
