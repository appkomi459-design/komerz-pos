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
  Flame,
  Tag,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/utils/formatters';
import { normalizeBusinessKind } from '@/utils/businessUnits';
import {
  ALL_VARIANT_GROUPS,
  parseProductVariants,
  getColorSwatchHex,
  formatSelectedVariantGroupsLabel,
} from '@/utils/clothingVariants';
import { ComboDetailsList } from '@/components/products/ComboDetailsList';
import { isRawMaterialProduct } from '@/utils/production';
import { isComboProduct } from '@/utils/promotions';
import { getCatalogTheme } from '@/utils/catalogThemes';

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
  category_id?: string | null;
  is_promo?: boolean | null;
  promo_type?: string | null;
  promo_price?: number | null;
  promo_buy_qty?: number | null;
  promo_get_qty?: number | null;
}

interface ShowcaseCategory {
  id: string;
  name: string;
}

const isShowcasePromo = (p: ShowcaseProduct): boolean => {
  if (!p.is_promo) return false;
  const t = p.promo_type || 'discount';
  if (t === 'combo') return true;
  if (t === 'nxm') return Boolean(p.promo_buy_qty && p.promo_get_qty && p.promo_buy_qty >= 2);
  if (t === 'gift') return Boolean(p.promo_buy_qty && p.promo_get_qty && p.promo_buy_qty >= 1);
  return Boolean(p.promo_price != null && Number(p.promo_price) > 0 && Number(p.promo_price) < Number(p.sale_price));
};

const getEffectiveShowcasePrice = (p: ShowcaseProduct): number => {
  if (p.promo_type === 'combo' && p.promo_price != null && Number(p.promo_price) > 0) {
    return Number(p.promo_price);
  }
  return isShowcasePromo(p) && (p.promo_type || 'discount') === 'discount'
    ? Number(p.promo_price)
    : Number(p.sale_price);
};

interface ClientCartItem {
  cartKey: string;
  product: ShowcaseProduct;
  qty: number;
  variantLabel?: string;
}

interface ActiveClientTicket {
  id: string;
  order_ref: string;
  customer_name: string;
  order_mode: 'takeaway' | 'dine_in';
  table_label?: string | null;
  items: { product_id?: string; name: string; qty: number; price: number }[];
  total: number;
  status: 'pending' | 'loaded' | 'completed' | 'cancelled';
  created_at: string;
}

export const PublicCustomerScreenPage: React.FC = () => {
  const { businessId, sellerId } = useParams<{ businessId: string; sellerId?: string }>();
  const [searchParams] = useSearchParams();
  const sellerNameParam = searchParams.get('v') || '';

  const [businessName, setBusinessName] = useState('Komerz');
  const [businessType, setBusinessType] = useState<string>('general');
  const [currency, setCurrency] = useState('BOB');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [coverImages, setCoverImages] = useState<string[]>([]);
  const [coverIntervalSec, setCoverIntervalSec] = useState<number>(7);
  const [coverSlideIdx, setCoverSlideIdx] = useState(0);
  const coverTouchStartX = React.useRef<number | null>(null);
  const [catalogThemeId, setCatalogThemeId] = useState<string | null>(null);
  const [catalogHeadline, setCatalogHeadline] = useState<string | null>(null);
  const [products, setProducts] = useState<ShowcaseProduct[]>([]);
  const [categories, setCategories] = useState<ShowcaseCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [pageIdx, setPageIdx] = useState(0);

  // Carrito táctil del cliente
  const [clientCart, setClientCart] = useState<ClientCartItem[]>([]);
  const [clientNameInput, setClientNameInput] = useState('');
  const [orderMode, setOrderMode] = useState<'takeaway' | 'dine_in'>('takeaway');
  const [tableLabel, setTableLabel] = useState('Mesa 1');
  const [detailProduct, setDetailProduct] = useState<ShowcaseProduct | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [detailVariants, setDetailVariants] = useState<Record<string, string>>({});

  const openShowcaseDetail = (p: ShowcaseProduct) => {
    const pv = parseProductVariants(p.description);
    const initial: Record<string, string> = {};
    for (const [k, vals] of Object.entries(pv.groups)) {
      if (vals.length > 0) initial[k] = vals[0];
    }
    setDetailVariants(initial);
    setDetailQty(1);
    setDetailProduct(p);
  };
  const [submittedOrderInfo, setSubmittedOrderInfo] = useState<{
    orderRef: string;
    total: number;
    customerName: string;
    orderMode: 'takeaway' | 'dine_in';
    tableLabel?: string;
    items: ClientCartItem[];
  } | null>(null);
  const [activeTickets, setActiveTickets] = useState<ActiveClientTicket[]>([]);
  const [ticketsModalOpen, setTicketsModalOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const coverSlides = useMemo(() => {
    const arr = coverImages.filter((u) => typeof u === 'string' && u.trim().length > 0);
    if (arr.length > 0) return arr;
    return coverUrl ? [coverUrl] : [];
  }, [coverImages, coverUrl]);

  useEffect(() => {
    setCoverSlideIdx(0);
  }, [coverSlides.length]);

  useEffect(() => {
    if (coverSlides.length <= 1) return;
    const ms = Math.max(2000, Math.min(60000, Number(coverIntervalSec || 7) * 1000));
    const timer = window.setInterval(() => {
      setCoverSlideIdx((prev) => (prev + 1) % coverSlides.length);
    }, ms);
    return () => window.clearInterval(timer);
  }, [coverSlides.length, coverIntervalSec]);

  const channelRef = React.useRef<ReturnType<typeof supabase.channel> | null>(null);
  const ticketStorageKey = businessId ? `komerz_client_tickets_${businessId}` : '';

  const readSavedTicketIds = React.useCallback((): string[] => {
    if (!ticketStorageKey) return [];
    try {
      const raw = localStorage.getItem(ticketStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }, [ticketStorageKey]);

  const writeSavedTicketIds = React.useCallback(
    (ids: string[]) => {
      if (!ticketStorageKey) return;
      try {
        if (ids.length === 0) {
          localStorage.removeItem(ticketStorageKey);
        } else {
          localStorage.setItem(ticketStorageKey, JSON.stringify(Array.from(new Set(ids))));
        }
      } catch {}
    },
    [ticketStorageKey]
  );

  const syncActiveTickets = React.useCallback(
    async (explicitIds?: string[]) => {
      if (!businessId) return;
      const ids = explicitIds ?? readSavedTicketIds();
      if (ids.length === 0) {
        setActiveTickets([]);
        return;
      }
      try {
        const { data, error } = await supabase
          .from('client_screen_orders')
          .select('*')
          .eq('business_id', businessId)
          .in('id', ids)
          .in('status', ['pending', 'loaded'])
          .order('created_at', { ascending: false });

        if (error) return;
        const rows = (data || []) as ActiveClientTicket[];
        setActiveTickets(rows);
        // Eliminar del almacenamiento cualquier ticket ya cobrado o cancelado
        writeSavedTicketIds(rows.map((r) => r.id));
      } catch {}
    },
    [businessId, readSavedTicketIds, writeSavedTicketIds]
  );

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
    let cancelled = false;

    const loadPublicVisorData = async () => {
      try {
        const { data: catalogData } = await supabase.rpc('get_public_catalog', {
          p_identifier: businessId,
        });

        if (!cancelled && catalogData?.business) {
          const b = catalogData.business;
          if (b.name) setBusinessName(b.name);
          if (b.currency) setCurrency(b.currency);
          if (b.business_type) setBusinessType(b.business_type);
          if (b.logo_url) setLogoUrl(b.logo_url);
          if (b.cover_url) setCoverUrl(b.cover_url);
          if (Array.isArray(b.cover_images)) {
            setCoverImages(b.cover_images.filter((u: any) => typeof u === 'string' && u.trim().length > 0));
          }
          if (b.cover_interval_seconds) {
            setCoverIntervalSec(Math.max(2, Math.min(60, Number(b.cover_interval_seconds) || 7)));
          }
          if (b.catalog_theme) setCatalogThemeId(b.catalog_theme);
          if (b.catalog_headline) setCatalogHeadline(b.catalog_headline);

          const rawProducts = ((catalogData.products || []) as ShowcaseProduct[]).filter(
            (p) => Number(p.stock) > 0
          );
          setProducts(rawProducts);
          setCategories((catalogData.categories || []) as ShowcaseCategory[]);

          // Enriquecer description si la sesión tiene lectura directa
          try {
            const { data: descRows } = await supabase
              .from('products')
              .select('id, description')
              .eq('business_id', b.id || businessId)
              .eq('is_active', true);
            if (!cancelled && descRows && descRows.length > 0) {
              const descMap = new Map<string, string | null>(
                descRows.map((r: { id: string; description: string | null }) => [r.id, r.description])
              );
              setProducts((prev) =>
                prev
                  .map((p) => ({
                    ...p,
                    description: p.description ?? descMap.get(p.id) ?? null,
                  }))
                  .filter((p) => !isRawMaterialProduct(p))
              );
            }
          } catch {}
          return;
        }
      } catch {}

      // Fallback directo si get_public_catalog no devolvió datos
      if (cancelled) return;
      supabase
        .from('businesses')
        .select('name, currency, business_type, logo_url, cover_url, cover_images, cover_interval_seconds, catalog_theme, catalog_headline')
        .eq('id', businessId)
        .maybeSingle()
        .then(({ data }) => {
          if (cancelled || !data) return;
          if (data.name) setBusinessName(data.name);
          if (data.currency) setCurrency(data.currency);
          if (data.business_type) setBusinessType(data.business_type);
          if (data.logo_url) setLogoUrl(data.logo_url);
          if (data.cover_url) setCoverUrl(data.cover_url);
          if (Array.isArray((data as any).cover_images)) {
            setCoverImages((data as any).cover_images.filter((u: any) => typeof u === 'string' && u.trim().length > 0));
          }
          if ((data as any).cover_interval_seconds) {
            setCoverIntervalSec(Math.max(2, Math.min(60, Number((data as any).cover_interval_seconds) || 7)));
          }
          if (data.catalog_theme) setCatalogThemeId(data.catalog_theme);
          if (data.catalog_headline) setCatalogHeadline(data.catalog_headline);
        });

      supabase
        .from('products')
        .select('id, name, sale_price, stock, image_url, unit, description, category_id, is_promo, promo_type, promo_price, promo_buy_qty, promo_get_qty')
        .eq('business_id', businessId)
        .eq('is_active', true)
        .gt('stock', 0)
        .order('name')
        .limit(180)
        .then(({ data }) => {
          if (!cancelled) setProducts(((data || []) as ShowcaseProduct[]).filter((p) => !isRawMaterialProduct(p)));
        });

      supabase
        .from('categories')
        .select('id, name')
        .eq('business_id', businessId)
        .order('name')
        .then(({ data }) => {
          if (!cancelled) setCategories((data || []) as ShowcaseCategory[]);
        });
    };

    loadPublicVisorData();
    return () => {
      cancelled = true;
    };
  }, [businessId]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      const matchesCat =
        selectedCategory === 'all'
          ? true
          : selectedCategory === 'offers'
          ? isShowcasePromo(p)
          : p.category_id === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [products, searchTerm, selectedCategory]);

  // Rotar productos en vitrina solo si no está buscando ni armando pedido
  useEffect(() => {
    if (filteredProducts.length <= 24 || searchTerm.trim() || clientCart.length > 0) return;
    const timer = setInterval(() => {
      setPageIdx((prev) => (prev + 1) % Math.ceil(filteredProducts.length / 24));
    }, 10000);
    return () => clearInterval(timer);
  }, [filteredProducts.length, searchTerm, clientCart.length]);

  useEffect(() => {
    setPageIdx(0);
  }, [searchTerm, selectedCategory]);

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

  useEffect(() => {
    if (!businessId) return;
    syncActiveTickets();

    const ch = supabase
      .channel(`client-tickets-sync-${businessId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'client_screen_orders', filter: `business_id=eq.${businessId}` },
        () => {
          syncActiveTickets();
        }
      )
      .subscribe();

    const timer = setInterval(() => {
      syncActiveTickets();
    }, 8000);

    return () => {
      clearInterval(timer);
      supabase.removeChannel(ch);
    };
  }, [businessId, syncActiveTickets]);

  const visibleShowcase = useMemo(() => {
    if (searchTerm.trim()) return filteredProducts.slice(0, 36);
    const start = pageIdx * 24;
    return filteredProducts.slice(start, start + 24);
  }, [filteredProducts, pageIdx, searchTerm]);

  const activeSeller = visor.sellerName || sellerNameParam || 'Caja Principal';
  const kind = normalizeBusinessKind(businessType);
  const needsOrderTicket = kind === 'restaurant' || kind === 'icecream' || kind === 'bakery';

  const addToClientCart = (product: ShowcaseProduct, qtyToAdd = 1, variantLabel?: string) => {
    const cleanVariant = (variantLabel || '').trim();
    const cartKey = cleanVariant ? `${product.id}__${cleanVariant}` : product.id;
    setClientCart((prev) => {
      const idx = prev.findIndex((c) => c.cartKey === cartKey);
      if (idx >= 0) {
        const next = [...prev];
        const maxStock = Math.max(1, Number(product.stock) || 999);
        next[idx] = {
          ...next[idx],
          qty: Math.min(maxStock, next[idx].qty + qtyToAdd),
        };
        return next;
      }
      return [
        ...prev,
        {
          cartKey,
          product,
          qty: Math.min(Math.max(1, Number(product.stock) || 999), qtyToAdd),
          variantLabel: cleanVariant || undefined,
        },
      ];
    });
  };

  const handleShowcaseCardAdd = (product: ShowcaseProduct) => {
    const pv = parseProductVariants(product.description);
    const hasMultipleChoice = Object.values(pv.groups).some((vals) => vals.length > 1);
    if (hasMultipleChoice) {
      openShowcaseDetail(product);
      return;
    }
    const singleMap: Record<string, string> = {};
    for (const [k, vals] of Object.entries(pv.groups)) {
      if (vals[0]) singleMap[k] = vals[0];
    }
    const autoVariant = formatSelectedVariantGroupsLabel(singleMap, pv.model);
    addToClientCart(product, 1, autoVariant);
  };

  const updateClientQty = (cartKeyOrId: string, delta: number) => {
    setClientCart((prev) =>
      prev
        .map((c) => {
          if (c.cartKey !== cartKeyOrId && c.product.id !== cartKeyOrId) return c;
          const maxStock = Math.max(1, Number(c.product.stock) || 999);
          const nextQty = Math.min(maxStock, c.qty + delta);
          return nextQty <= 0 ? null : { ...c, qty: nextQty };
        })
        .filter(Boolean) as ClientCartItem[]
    );
  };

  const clientTotal = useMemo(
    () => clientCart.reduce((s, c) => s + getEffectiveShowcasePrice(c.product) * c.qty, 0),
    [clientCart]
  );

  const clientQtyCount = useMemo(
    () => clientCart.reduce((s, c) => s + c.qty, 0),
    [clientCart]
  );

  const handleSubmitClientOrder = async () => {
    if (clientCart.length === 0 || !businessId) return;

    // Calcular número correlativo diario (#01, #02, #03...) que se reinicia cada día
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    let nextSeq = 1;
    try {
      const { data: todayRows } = await supabase
        .from('client_screen_orders')
        .select('order_ref')
        .eq('business_id', businessId)
        .gte('created_at', startOfToday.toISOString());

      if (todayRows && todayRows.length > 0) {
        let maxNum = 0;
        for (const r of todayRows) {
          const parsed = parseInt(String(r.order_ref || '').replace(/\D+/g, ''), 10);
          if (Number.isFinite(parsed) && parsed > maxNum) maxNum = parsed;
        }
        nextSeq = maxNum > 0 ? maxNum + 1 : todayRows.length + 1;
      }
    } catch {
      // Fallback si hay error de lectura
    }
    const orderRef = `#${String(nextSeq).padStart(2, '0')}`;
    const customerName = clientNameInput.trim() || 'Consumidor Final';
    const orderTotal = Number(clientTotal.toFixed(2));
    const effectiveMode: 'takeaway' | 'dine_in' = needsOrderTicket ? orderMode : 'takeaway';
    const effectiveTable = effectiveMode === 'dine_in' ? tableLabel.trim() || 'Mesa 1' : null;
    const itemsPayload = clientCart.map((c) => ({
      product_id: c.product.id,
      name: c.variantLabel ? `${c.product.name} (${c.variantLabel})` : c.product.name,
      qty: c.qty,
      price: getEffectiveShowcasePrice(c.product),
      image_url: c.product.image_url || null,
    }));

    // 1. Guardar en base de datos para entrega garantizada al módulo Órdenes y al POS del vendedor
    const { data: inserted } = await supabase
      .from('client_screen_orders')
      .insert({
        business_id: businessId,
        seller_id: sellerId || 'owner',
        order_ref: orderRef,
        customer_name: customerName,
        order_mode: effectiveMode,
        table_label: effectiveTable,
        items: itemsPayload,
        total: orderTotal,
        status: 'pending',
      })
      .select('id')
      .maybeSingle();

    // 2. Enviar también Broadcast inmediato + BroadcastChannel local
    const payload = {
      id: inserted?.id,
      orderRef,
      customerName,
      orderMode: effectiveMode,
      tableLabel: effectiveTable || '',
      total: orderTotal,
      items: itemsPayload,
    };

    if (channelRef.current) {
      channelRef.current
        .send({
          type: 'broadcast',
          event: 'client_order_submitted',
          payload,
        })
        .catch(() => {});
    }

    try {
      const bc = new BroadcastChannel(`pos-visor-${businessId}-${sellerId || 'owner'}`);
      bc.postMessage({ event: 'client_order_submitted', payload });
      bc.close();
    } catch {}

    if (inserted?.id) {
      const nextIds = Array.from(new Set([inserted.id, ...readSavedTicketIds()]));
      writeSavedTicketIds(nextIds);
      syncActiveTickets(nextIds);
    }

    setSubmittedOrderInfo({
      orderRef,
      total: orderTotal,
      customerName,
      orderMode: effectiveMode,
      tableLabel: effectiveTable || undefined,
      items: [...clientCart],
    });
    setClientCart([]);
    setClientNameInput('');
    setMobileCartOpen(false);
  };

  const renderCartBody = () => (
    <>
      <div className="space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-sky-600" /> Tu Pedido ({clientQtyCount})
          </h3>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setClientCart([]);
                setMobileCartOpen(false);
              }}
              className="text-xs font-bold text-rose-500 hover:underline cursor-pointer"
            >
              Vaciar
            </button>
            <button
              type="button"
              onClick={() => setMobileCartOpen(false)}
              className="lg:hidden p-1.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {clientCart.map((c) => (
            <div
              key={c.cartKey}
              className="rounded-2xl bg-sky-50/50 border border-sky-100 p-3 flex items-center justify-between gap-2"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-slate-900 truncate">{c.product.name}</div>
                {c.variantLabel && (
                  <div className="text-[10px] text-slate-600 font-bold truncate">{c.variantLabel}</div>
                )}
                <div className="text-[11px] text-sky-700 font-bold">
                  {formatCurrency(getEffectiveShowcasePrice(c.product) * c.qty, currency)}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => updateClientQty(c.cartKey, -1)}
                  className="w-8 h-8 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-black text-slate-900">{c.qty}</span>
                <button
                  type="button"
                  onClick={() => updateClientQty(c.cartKey, 1)}
                  className="w-8 h-8 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateClientQty(c.cartKey, -9999)}
                  className="p-1.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {needsOrderTicket && (
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-500">
              ¿Dónde consumirás tu pedido?
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrderMode('dine_in')}
                className={`py-2 px-3 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                  orderMode === 'dine_in'
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Para la Mesa
              </button>
              <button
                type="button"
                onClick={() => setOrderMode('takeaway')}
                className={`py-2 px-3 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                  orderMode === 'takeaway'
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Para Llevar
              </button>
            </div>
            {orderMode === 'dine_in' && (
              <div className="flex flex-wrap gap-1 pt-1">
                {['Mesa 1', 'Mesa 2', 'Mesa 3', 'Mesa 4', 'Mesa 5', 'Mesa 6', 'Mesa 7', 'Mesa 8'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTableLabel(m)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      tableLabel === m
                        ? 'bg-sky-100 text-sky-800 border-sky-400'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold text-slate-500 mb-1">
            Tu Nombre (Opcional)
          </label>
          <input
            type="text"
            value={clientNameInput}
            onChange={(e) => setClientNameInput(e.target.value)}
            placeholder="Ej. Carlos"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
          />
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-slate-600">Total Pedido:</span>
          <span className="text-2xl font-black text-sky-700">
            {formatCurrency(clientTotal, currency)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleSubmitClientOrder}
          className="w-full py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-700 active:scale-95 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md shadow-sky-600/20 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {needsOrderTicket ? 'Generar Orden y Enviar a Caja' : 'Enviar Pedido al Asesor / Caja'}
        </button>
      </div>
    </>
  );

  const catalogTheme = useMemo(() => getCatalogTheme(catalogThemeId), [catalogThemeId]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/60 via-white to-slate-50 text-slate-900 p-4 sm:p-6 flex flex-col">
      <header className="sticky top-2 z-30 bg-white/95 backdrop-blur-md border border-sky-100 rounded-3xl px-4 sm:px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={businessName}
              className="w-12 h-12 rounded-2xl object-cover border border-sky-100 shadow-sm shrink-0 bg-white"
            />
          ) : (
            <div className="p-3 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/20">
              <Store className="w-6 h-6" />
            </div>
          )}
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">{businessName}</h1>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
              <UserCheck className="w-3.5 h-3.5 text-sky-600" />
              Atendido por: <strong className="text-sky-700">{activeSeller}</strong>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {clientCart.length > 0 && !submittedOrderInfo && visor.status !== 'cart' && visor.status !== 'paid' && (
            <button
              type="button"
              onClick={() => setMobileCartOpen(true)}
              className="lg:hidden px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-2 shadow-md shadow-emerald-600/25 cursor-pointer transition-all"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Pedido ({clientQtyCount})</span>
              <span className="px-2 py-0.5 rounded-full bg-white text-emerald-700 text-[11px] font-black">
                {formatCurrency(clientTotal, currency)}
              </span>
            </button>
          )}
          {activeTickets.length > 0 && (
            <button
              type="button"
              onClick={() => setTicketsModalOpen(true)}
              className="px-4 py-2 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-black flex items-center gap-2 shadow-md shadow-sky-600/25 cursor-pointer transition-all"
            >
              <Ticket className="w-4 h-4" />
              <span>Mis Tickets</span>
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-white text-sky-700 text-[11px] font-black flex items-center justify-center">
                {activeTickets.length}
              </span>
            </button>
          )}
          <div className="px-4 py-2 rounded-full bg-sky-50 border border-sky-200 text-xs font-extrabold text-sky-700 flex items-center gap-2">
            <Monitor className="w-4 h-4 text-sky-600" />
            {visor.status === 'cart'
              ? 'Cobro en Curso'
              : visor.status === 'paid'
              ? 'Compra Confirmada'
              : 'Autoservicio Táctil'}
          </div>
        </div>
      </header>

      {/* MODO 1: COMPRA CONFIRMADA */}
      {visor.status === 'paid' && (
        <main className="flex-1 flex items-center justify-center py-10">
          <div className="max-w-lg w-full rounded-3xl bg-white border-2 border-sky-200 p-8 sm:p-12 text-center shadow-xl space-y-5">
            <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-12 h-12" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900">¡Gracias por su compra!</h2>
            <p className="text-slate-500 text-sm font-semibold">
              {visor.customerName && visor.customerName !== 'Consumidor Final'
                ? `Cliente: ${visor.customerName}`
                : 'Su pago fue procesado correctamente'}
            </p>
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5">
              <span className="text-xs uppercase font-bold text-sky-700 block">Total Pagado</span>
              <span className="text-4xl sm:text-5xl font-black text-sky-900">
                {formatCurrency(visor.total, currency)}
              </span>
            </div>
          </div>
        </main>
      )}

      {/* MODO 1B: ORDEN ENVIADA DESDE PANTALLA CLIENTE */}
      {visor.status !== 'paid' && visor.status !== 'cart' && submittedOrderInfo && (
        <main className="flex-1 flex items-center justify-center py-6">
          <div className="max-w-lg w-full rounded-3xl bg-white border-2 border-sky-300 p-7 text-center shadow-xl space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-sky-100 text-sky-700 mx-auto flex items-center justify-center">
              <Ticket className="w-8 h-8" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-sky-600">
                Ticket de Orden Generado
              </span>
              <h2 className="text-4xl font-black text-slate-900 mt-1">
                ORDEN {submittedOrderInfo.orderRef}
              </h2>
              <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-xs font-extrabold text-sky-800">
                {submittedOrderInfo.orderMode === 'dine_in'
                  ? `Para la Mesa (${submittedOrderInfo.tableLabel || 'Mesa 1'})`
                  : 'Para Llevar / Retirar en Caja'}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-left space-y-1.5 max-h-40 overflow-y-auto">
              {submittedOrderInfo.items.map((it, idx) => (
                <div key={idx} className="flex justify-between text-xs text-slate-700">
                  <span className="font-bold">
                    {it.qty}x {it.product.name}
                  </span>
                  <span className="font-extrabold">
                    {formatCurrency(Number(it.product.sale_price) * it.qty, currency)}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Muestra este ticket en caja a <strong>{activeSeller}</strong> para abonar por QR, Efectivo o Tarjeta y recibir tu pedido.
            </p>
            <div className="bg-sky-50 rounded-2xl p-4 border border-sky-200">
              <span className="text-xs text-sky-700 font-bold block">Total a Pagar</span>
              <span className="text-3xl font-black text-sky-900">
                {formatCurrency(submittedOrderInfo.total, currency)}
              </span>
            </div>
            <button
              onClick={() => setSubmittedOrderInfo(null)}
              className="w-full py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-sm cursor-pointer shadow-md shadow-sky-600/20"
            >
              Hacer otro pedido / Volver a productos
            </button>
          </div>
        </main>
      )}

      {/* MODO 2: COBRO EN VIVO (VISOR DE CAJA DESDE EL POS) */}
      {visor.status === 'cart' && visor.items.length > 0 && (
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
          <div className="lg:col-span-8 rounded-3xl bg-white border border-sky-100 p-5 sm:p-6 flex flex-col shadow-sm">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-sky-600" /> Detalle de su compra
              </h2>
              <span className="px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-bold border border-sky-200">
                {visor.items.reduce((s, i) => s + i.qty, 0)} producto(s)
              </span>
            </div>

            <div className="space-y-3 flex-1 overflow-y-auto">
              {visor.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50/80 border border-slate-200/80 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 bg-white border border-slate-200"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-5 h-5 text-sky-500" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-base sm:text-lg font-extrabold text-slate-900 truncate">{item.name}</div>
                      <div className="text-xs text-slate-500">
                        {item.qty} × {formatCurrency(item.price, currency)}
                      </div>
                    </div>
                  </div>
                  <div className="text-lg sm:text-xl font-black text-sky-700 shrink-0">
                    {formatCurrency(item.subtotal, currency)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-3xl bg-gradient-to-br from-white to-sky-50 border-2 border-sky-200 p-6 flex flex-col justify-between shadow-sm">
            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold uppercase text-slate-400">Cliente</span>
                <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                  {visor.customerName || 'Consumidor Final'}
                </p>
              </div>
              <div className="border-t border-sky-200/70 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-bold text-slate-800">{formatCurrency(visor.subtotal, currency)}</span>
                </div>
                {(visor.discountAmount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Descuento</span>
                    <span className="font-bold">-{formatCurrency(visor.discountAmount || 0, currency)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-sky-600 text-white p-5 text-center shadow-lg shadow-sky-600/20">
              <span className="text-xs font-black uppercase tracking-wider text-sky-100 block">Total a Pagar</span>
              <span className="text-4xl sm:text-5xl font-black tracking-tight block mt-1">
                {formatCurrency(visor.total, currency)}
              </span>
            </div>
          </div>
        </main>
      )}

      {/* MODO 3: VITRINA TÁCTIL + CARRITO DE AUTOSERVICIO */}
      {!submittedOrderInfo && (visor.status === 'idle' || (visor.status === 'cart' && visor.items.length === 0)) && (
        <main className="flex-1 pt-4 space-y-5">
          {/* PORTADA HERO DEL NEGOCIO (carrusel animado de múltiples fotos) */}
          <section
            className="relative -mx-4 sm:-mx-6 overflow-hidden min-h-[210px] sm:min-h-[260px] flex items-center px-5 sm:px-8 py-6 sm:py-9 shadow-md group"
            onTouchStart={(e) => {
              coverTouchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (coverTouchStartX.current === null || coverSlides.length <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? coverTouchStartX.current;
              const diff = coverTouchStartX.current - endX;
              if (Math.abs(diff) > 40) {
                setCoverSlideIdx((prev) =>
                  diff > 0
                    ? (prev + 1) % coverSlides.length
                    : (prev - 1 + coverSlides.length) % coverSlides.length
                );
              }
              coverTouchStartX.current = null;
            }}
          >
            {coverSlides.length > 0 ? (
              <>
                {coverSlides.map((slideUrl, idx) => {
                  const isActive = idx === coverSlideIdx % coverSlides.length;
                  return (
                    <img
                      key={`${slideUrl}_${idx}`}
                      src={slideUrl}
                      alt={`${businessName} ${idx + 1}`}
                      className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ease-in-out ${
                        isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
                      }`}
                    />
                  );
                })}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.28) 45%, rgba(0,0,0,0.04) 100%)',
                  }}
                />
                {coverSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setCoverSlideIdx((prev) => (prev - 1 + coverSlides.length) % coverSlides.length)
                      }
                      className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/40 hover:bg-black/65 text-white items-center justify-center backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      aria-label="Portada anterior"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverSlideIdx((prev) => (prev + 1) % coverSlides.length)}
                      className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/40 hover:bg-black/65 text-white items-center justify-center backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      aria-label="Siguiente portada"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-black/40 backdrop-blur-xs px-2.5 py-1.5 rounded-full">
                      {coverSlides.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCoverSlideIdx(idx)}
                          aria-label={`Ver portada ${idx + 1}`}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            idx === coverSlideIdx % coverSlides.length
                              ? 'w-5 bg-white'
                              : 'w-2 bg-white/50 hover:bg-white/80'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                <div
                  className="absolute inset-0"
                  style={{ background: catalogTheme.previewGradient }}
                />
                <div
                  className="absolute inset-0"
                  style={{ background: catalogTheme.heroOverlay }}
                />
              </>
            )}
            <div className="relative z-10 flex items-center gap-4 max-w-2xl">
              {logoUrl && (
                <img
                  src={logoUrl}
                  alt={businessName}
                  className="hidden sm:block w-16 h-16 rounded-2xl object-cover border-2 border-white/60 shadow-lg shrink-0 bg-white"
                />
              )}
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-black/30 backdrop-blur-xs border border-white/25 text-white text-[10px] sm:text-[11px] font-black uppercase tracking-wider">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>Autoservicio · {businessName}</span>
                </div>
                <h2 className="text-xl sm:text-3xl font-black text-white leading-tight drop-shadow-md">
                  {catalogHeadline?.trim() || catalogTheme.defaultHeadline}
                </h2>
                <p className="text-xs sm:text-sm text-white/90 font-medium drop-shadow-xs">
                  Toca cualquier producto para ver detalles, elegir cantidad y generar tu orden al instante.
                </p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className={`${clientCart.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg sm:text-xl font-black flex items-center gap-2 text-slate-800">
                <Sparkles className="w-5 h-5 text-sky-500" /> Toca un producto para ver detalles y pedir
              </h2>
              <div className="relative sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar producto..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>

            {(categories.some((c) => products.some((p) => p.category_id === c.id)) || products.some(isShowcasePromo)) && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-2 rounded-2xl border text-xs font-black whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Todos ({products.length})</span>
                </button>
                {products.some(isShowcasePromo) && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('offers')}
                    className={`px-3.5 py-2 rounded-2xl border text-xs font-black whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                      selectedCategory === 'offers'
                        ? 'bg-gradient-to-r from-orange-500 to-rose-600 text-white border-transparent shadow-sm'
                        : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Ofertas ({products.filter(isShowcasePromo).length})</span>
                  </button>
                )}
                {categories.map((c) => {
                  const count = products.filter((p) => p.category_id === c.id).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCategory(c.id)}
                      className={`px-3.5 py-2 rounded-2xl border text-xs font-black whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                        selectedCategory === c.id
                          ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      <Tag className="w-3.5 h-3.5 opacity-80" />
                      <span>{c.name} ({count})</span>
                    </button>
                  );
                })}
              </div>
            )}

            {visibleShowcase.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-slate-400 text-lg font-semibold py-16 bg-white rounded-3xl border border-slate-200">
                No hay productos disponibles con esa búsqueda.
              </div>
            ) : (
              <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
                {visibleShowcase.map((p) => {
                  const hasPromo = isShowcasePromo(p);
                  const effectivePrice = getEffectiveShowcasePrice(p);
                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl bg-white border border-slate-200/90 hover:border-sky-300 hover:shadow-md overflow-hidden flex flex-col shadow-xs transition-all min-w-0"
                    >
                      <div
                        onClick={() => openShowcaseDetail(p)}
                        className="h-20 sm:h-24 lg:h-28 bg-sky-50/40 relative flex items-center justify-center overflow-hidden cursor-pointer border-b border-slate-100"
                      >
                        {p.image_url ? (
                          <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <ShoppingBag className="w-7 h-7 sm:w-9 sm:h-9 text-sky-300" />
                        )}
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-white/95 border border-sky-200 text-[9px] sm:text-[10px] font-extrabold text-sky-700 shadow-2xs">
                          {p.stock}
                        </span>
                        {hasPromo && (
                          <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-600 text-white text-[8px] sm:text-[9px] font-black shadow-xs">
                            OFERTA
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openShowcaseDetail(p);
                          }}
                          className="absolute top-1.5 right-1.5 p-1 sm:p-1.5 rounded-full bg-white/95 hover:bg-sky-600 text-slate-700 hover:text-white border border-slate-200 shadow-2xs cursor-pointer transition-colors"
                          title="Ver detalles"
                        >
                          <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                      </div>

                      <div className="p-1.5 sm:p-2.5 flex-1 flex flex-col justify-between gap-1.5">
                        <div>
                          <h3 className="text-[11px] sm:text-xs font-extrabold text-slate-900 line-clamp-2 leading-tight">
                            {p.name}
                          </h3>
                          {(() => {
                            const pv = parseProductVariants(p.description);
                            const activeGroups = ALL_VARIANT_GROUPS.filter((g) => (pv.groups[g.key]?.length || 0) > 0);
                            if (activeGroups.length === 0) return null;
                            return (
                              <div className="mt-1 space-y-0.5">
                                {activeGroups.map((g) => {
                                  const vals = pv.groups[g.key] || [];
                                  if (g.isColorSwatch) {
                                    return (
                                      <div key={g.key} className="flex items-center gap-1 flex-wrap">
                                        {vals.slice(0, 5).map((col) => (
                                          <span
                                            key={col}
                                            title={col}
                                            className="w-2.5 h-2.5 rounded-full border border-slate-300 inline-block shrink-0"
                                            style={{ backgroundColor: getColorSwatchHex(col) }}
                                          />
                                        ))}
                                      </div>
                                    );
                                  }
                                  return (
                                    <p key={g.key} className="text-[9px] font-bold text-slate-500 truncate">
                                      {g.cardLabel}: {vals.join(' · ')}
                                    </p>
                                  );
                                })}
                              </div>
                            );
                          })()}
                        </div>
                        <div className="pt-1.5 border-t border-slate-100 space-y-1.5">
                          <div className="flex items-baseline gap-1 flex-wrap">
                            <span className="text-xs sm:text-sm font-black text-sky-700">
                              {formatCurrency(effectivePrice, currency)}
                            </span>
                            {hasPromo && effectivePrice < Number(p.sale_price) && (
                              <span className="text-[9px] sm:text-[10px] text-slate-400 line-through">
                                {formatCurrency(p.sale_price, currency)}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleShowcaseCardAdd(p)}
                            className="w-full py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-95 text-white text-[10px] sm:text-xs font-black flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                          >
                            <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Pedir
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* PANEL DE PEDIDO TÁCTIL DEL CLIENTE (solo visible fijo en PC; en celular/tablet abre desde el carrito superior) */}
          {clientCart.length > 0 && (
            <aside className="hidden lg:flex lg:col-span-4 rounded-3xl bg-white border-2 border-sky-200 p-5 flex-col justify-between space-y-4 h-fit lg:sticky lg:top-24 shadow-lg shadow-sky-500/5">
              {renderCartBody()}
            </aside>
          )}
          </div>
        </main>
      )}

      {/* MODAL DE PEDIDO EN CELULAR / TABLET (abierto desde el carrito de arriba) */}
      {mobileCartOpen && clientCart.length > 0 && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/50 backdrop-blur-xs flex items-start justify-center p-4 pt-16 overflow-y-auto"
          onClick={() => setMobileCartOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white border-2 border-sky-200 p-5 flex flex-col justify-between space-y-4 shadow-2xl"
          >
            {renderCartBody()}
          </div>
        </div>
      )}

      {/* MODAL DE DETALLE DEL PRODUCTO (TÁCTIL) */}
      {detailProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
            <div className="min-h-[200px] max-h-[52vh] bg-slate-50 relative flex items-center justify-center p-3 border-b border-slate-100 shrink-0">
              {detailProduct.image_url ? (
                <img
                  src={detailProduct.image_url}
                  alt={detailProduct.name}
                  className="max-h-[46vh] w-auto max-w-full object-contain rounded-xl"
                />
              ) : (
                <ShoppingBag className="w-16 h-16 text-sky-300" />
              )}
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-white/90 text-slate-700 hover:bg-rose-500 hover:text-white shadow-sm cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xl font-black text-slate-900">{detailProduct.name}</h3>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-bold">
                    Disponible en stock: {detailProduct.stock} {detailProduct.unit || 'unid.'}
                  </span>
                </div>
                <span className="text-2xl font-black text-sky-700">
                  {formatCurrency(getEffectiveShowcasePrice(detailProduct), currency)}
                </span>
              </div>

              {(() => {
                if (isComboProduct(detailProduct)) {
                  return <ComboDetailsList product={detailProduct} allProducts={products} />;
                }
                const pv = parseProductVariants(detailProduct.description);
                const activeGroups = ALL_VARIANT_GROUPS.filter((g) => (pv.groups[g.key]?.length || 0) > 0);
                return (
                  <div className="space-y-3">
                    {pv.model && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200 text-purple-800 text-xs font-bold">
                        Modelo / Diseño: {pv.model}
                      </div>
                    )}
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {pv.cleanDescription ||
                        (activeGroups.length === 0 ? 'Producto disponible para compra inmediata en tienda.' : '')}
                    </p>
                    {activeGroups.map((g) => {
                      const vals = pv.groups[g.key] || [];
                      return (
                        <div key={g.key}>
                          <span className="block text-[11px] font-black uppercase text-slate-500 mb-1.5">
                            {g.customerLabel}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {vals.map((val) => {
                              const active = (detailVariants[g.key] || vals[0]) === val;
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => setDetailVariants((prev) => ({ ...prev, [g.key]: val }))}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-1.5 cursor-pointer transition-all ${
                                    active
                                      ? g.activeBtnClass
                                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                                  }`}
                                >
                                  {g.isColorSwatch && (
                                    <span
                                      className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                                      style={{ backgroundColor: getColorSwatchHex(val) }}
                                    />
                                  )}
                                  {val}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-2xl p-3">
                <span className="text-xs font-bold text-slate-500 uppercase">Cantidad</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-lg font-black text-slate-900 w-8 text-center">{detailQty}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDetailQty((q) => Math.min(Math.max(1, Number(detailProduct.stock) || 999), q + 1))
                    }
                    className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const pv = parseProductVariants(detailProduct.description);
                  const chosenMap: Record<string, string> = {};
                  for (const [k, vals] of Object.entries(pv.groups)) {
                    if (vals.length > 0) chosenMap[k] = detailVariants[k] || vals[0];
                  }
                  const chosen = formatSelectedVariantGroupsLabel(chosenMap, pv.model);
                  addToClientCart(detailProduct, detailQty, chosen);
                  setDetailProduct(null);
                }}
                className="w-full py-3.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-sm cursor-pointer shadow-md shadow-sky-600/20"
              >
                Agregar al Pedido ({formatCurrency(getEffectiveShowcasePrice(detailProduct) * detailQty, currency)})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL MIS TICKETS ACTIVOS */}
      {ticketsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="max-w-lg w-full rounded-3xl bg-white border border-sky-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-sky-100 bg-sky-50/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-600 text-white">
                  <Ticket className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Mis Tickets Activos</h3>
                  <p className="text-[11px] text-slate-500">
                    Muestra tu ticket en caja. Desaparece automáticamente al pagarse.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTicketsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {activeTickets.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm font-semibold">
                  No tienes tickets pendientes por pagar.
                </div>
              ) : (
                activeTickets.map((tk) => (
                  <div
                    key={tk.id}
                    className="rounded-2xl border-2 border-sky-200 bg-gradient-to-b from-sky-50/40 to-white p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-sky-600 block">
                          Ticket de Compra
                        </span>
                        <h4 className="text-2xl font-black text-slate-900">ORDEN {tk.order_ref}</h4>
                        <span className="inline-flex items-center mt-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-extrabold">
                          {tk.order_mode === 'dine_in'
                            ? `Para la Mesa · ${tk.table_label || 'Mesa 1'}`
                            : 'Para Llevar / Retirar en Caja'}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          tk.status === 'loaded'
                            ? 'bg-sky-100 text-sky-800 border-sky-200'
                            : 'bg-amber-100 text-amber-800 border-amber-200'
                        }`}
                      >
                        {tk.status === 'loaded' ? 'En Caja' : 'Pendiente de Pago'}
                      </span>
                    </div>

                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1.5">
                      {(tk.items || []).map((it, idx) => (
                        <div key={idx} className="flex justify-between text-xs text-slate-700">
                          <span className="font-bold">
                            {it.qty}x {it.name}
                          </span>
                          <span className="font-extrabold">
                            {formatCurrency(Number(it.price || 0) * Number(it.qty || 0), currency)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="text-[11px] text-slate-400 font-semibold">
                        {new Date(tk.created_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Total a Pagar</span>
                        <span className="text-lg font-black text-sky-800">
                          {formatCurrency(tk.total, currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/70">
              <button
                type="button"
                onClick={() => setTicketsModalOpen(false)}
                className="w-full py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-black text-sm cursor-pointer shadow-sm"
              >
                Seguir pidiendo / Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
