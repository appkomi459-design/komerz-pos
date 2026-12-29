import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Flame,
  Search,
  Package,
  Tag,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Percent,
  Sparkles,
  Gift,
  Plus,
  X,
  AlertCircle,
  Edit3,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/utils/formatters';
import {
  composeComboDescription,
  isComboProduct,
  parseComboItems,
  type ComboComponentItem,
} from '@/utils/promotions';
import { isRawMaterialProduct } from '@/utils/production';
import { resolveMemberPermissions } from '@/utils/memberPermissions';
import type { Product } from '@/types';

type PromoType = 'discount' | 'nxm' | 'gift';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

interface ComboDeliveryRow {
  id: string;
  delivery_number: string;
  customer_name: string;
  delivery_address: string;
  driver_name?: string | null;
  items_summary?: string | null;
  order_total: number;
  status: string;
  branch_id?: string | null;
  created_at: string;
  delivered_at?: string | null;
}

export const PromotionsPage: React.FC = () => {
  const { activeBusiness, currentRole, activeMembership, mainBranch } = useBusiness();
  const { user, profile } = useAuth();
  const isCashier = currentRole === 'cashier';
  const canManagePromotions = resolveMemberPermissions(activeMembership, currentRole).canManagePromotions;
  const [products, setProducts] = useState<Product[]>([]);
  const [comboDeliveries, setComboDeliveries] = useState<ComboDeliveryRow[]>([]);
  const [deliveryFilter, setDeliveryFilter] = useState<'pending' | 'delivered' | 'all'>('pending');
  const [markingDeliveryId, setMarkingDeliveryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'promo'>('all');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Modal de configuración de oferta
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [promoType, setPromoType] = useState<PromoType>('discount');
  const [discountPrice, setDiscountPrice] = useState('');
  const [promoLabel, setPromoLabel] = useState('OFERTA');
  const [buyQty, setBuyQty] = useState('2');
  const [getQty, setGetQty] = useState('1');
  const [giftProductId, setGiftProductId] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  // Modal de creación de Combo
  const [comboModalOpen, setComboModalOpen] = useState(false);
  const [comboName, setComboName] = useState('');
  const [comboPrice, setComboPrice] = useState('');
  const [comboImage, setComboImage] = useState<string | null>(null);
  const [comboSearch, setComboSearch] = useState('');
  const [comboItems, setComboItems] = useState<ComboComponentItem[]>([]);
  const [comboGifts, setComboGifts] = useState<ComboComponentItem[]>([]);
  const [comboGiftDraftId, setComboGiftDraftId] = useState('');
  const [savingCombo, setSavingCombo] = useState(false);
  const [comboError, setComboError] = useState<string | null>(null);

  const currency = activeBusiness?.currency || 'BOB';

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3800);
  };

  const fetchProducts = async () => {
    if (!activeBusiness?.id) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*, category:categories(id, name)')
        .eq('business_id', activeBusiness.id)
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) throw error;
      setProducts(((data || []) as Product[]).filter((p) => !isRawMaterialProduct(p)));

      let delivQuery = supabase
        .from('deliveries')
        .select('id, delivery_number, customer_name, delivery_address, driver_name, items_summary, order_total, status, branch_id, created_at, delivered_at')
        .eq('business_id', activeBusiness.id)
        .eq('transport_type', 'COMBO_PICKUP')
        .order('created_at', { ascending: false })
        .limit(120);

      if (isCashier && activeMembership?.branch_id && mainBranch?.id && activeMembership.branch_id !== mainBranch.id) {
        delivQuery = delivQuery.eq('branch_id', activeMembership.branch_id);
      }
      const { data: delivData } = await delivQuery;
      setComboDeliveries((delivData || []) as ComboDeliveryRow[]);
    } catch (err: any) {
      showToast('error', err?.message || 'Error al cargar productos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [activeBusiness?.id]);

  const handleMarkComboDelivered = async (row: ComboDeliveryRow) => {
    try {
      setMarkingDeliveryId(row.id);
      const nowIso = new Date().toISOString();
      const delivererName = profile?.full_name || (user?.email ? user.email.split('@')[0] : 'Caja');
      const { error } = await supabase
        .from('deliveries')
        .update({ status: 'delivered', delivered_at: nowIso, vehicle_plate: delivererName })
        .eq('id', row.id);
      if (error) throw error;
      setComboDeliveries((prev) =>
        prev.map((d) => (d.id === row.id ? { ...d, status: 'delivered', delivered_at: nowIso } : d))
      );
      showToast('success', `Combo ${row.delivery_number} marcado como entregado.`);
    } catch (err: any) {
      showToast('error', err?.message || 'No se pudo marcar como entregado.');
    } finally {
      setMarkingDeliveryId(null);
    }
  };

  const pendingComboDeliveriesCount = useMemo(
    () => comboDeliveries.filter((d) => d.status !== 'delivered').length,
    [comboDeliveries]
  );

  const visibleComboDeliveries = useMemo(() => {
    if (deliveryFilter === 'pending') return comboDeliveries.filter((d) => d.status !== 'delivered');
    if (deliveryFilter === 'delivered') return comboDeliveries.filter((d) => d.status === 'delivered');
    return comboDeliveries;
  }, [comboDeliveries, deliveryFilter]);

  const promoCount = useMemo(
    () => products.filter((p) => p.is_promo).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (filter === 'promo' && !p.is_promo) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchName = p.name.toLowerCase().includes(q);
        const matchSku = (p.sku || '').toLowerCase().includes(q);
        if (!matchName && !matchSku) return false;
      }
      return true;
    });
  }, [products, filter, search]);

  const openOfferModal = (p: Product) => {
    setModalProduct(p);
    setModalError(null);
    const existingType = (p.promo_type as PromoType) || 'discount';
    setPromoType(existingType);

    if (p.is_promo) {
      setDiscountPrice(p.promo_price != null ? String(p.promo_price) : '');
      setPromoLabel(p.promo_label || 'OFERTA');
      setBuyQty(String(p.promo_buy_qty || 2));
      setGetQty(String(p.promo_get_qty || 1));
      setGiftProductId(p.promo_gift_product_id || p.id);
    } else {
      setDiscountPrice('');
      setPromoLabel('OFERTA');
      setBuyQty('2');
      setGetQty('1');
      setGiftProductId(p.id);
    }
  };

  const applyDiscountPercent = (pct: number) => {
    if (!modalProduct) return;
    const next = (Number(modalProduct.sale_price) * (1 - pct / 100)).toFixed(2);
    setDiscountPrice(next);
    setPromoLabel(`-${pct}%`);
    setModalError(null);
  };

  const handleSaveModalOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalProduct) return;
    setModalError(null);

    let payload: Record<string, any> = { is_promo: true, promo_type: promoType };

    if (promoType === 'discount') {
      const parsed = Number(discountPrice);
      if (!discountPrice.trim() || Number.isNaN(parsed) || parsed <= 0) {
        setModalError('Ingresa un precio de oferta válido mayor a 0.');
        return;
      }
      if (parsed >= Number(modalProduct.sale_price)) {
        setModalError(
          `El precio de oferta debe ser menor al precio normal (${formatCurrency(modalProduct.sale_price, currency)}).`
        );
        return;
      }
      payload = {
        ...payload,
        promo_price: parsed,
        promo_label: promoLabel.trim() || 'OFERTA',
        promo_buy_qty: null,
        promo_get_qty: null,
        promo_gift_product_id: null,
        promo_gift_product_name: null,
      };
    } else if (promoType === 'nxm') {
      const b = parseInt(buyQty, 10);
      const g = parseInt(getQty, 10);
      if (Number.isNaN(b) || Number.isNaN(g) || b < 2 || g < 1 || g >= b) {
        setModalError('En combos NxM, la cantidad que lleva debe ser al menos 2 y mayor a la cantidad que paga (ej. 2x1 o 3x1).');
        return;
      }
      payload = {
        ...payload,
        promo_price: null,
        promo_label: promoLabel.trim() || `${b}x${g}`,
        promo_buy_qty: b,
        promo_get_qty: g,
        promo_gift_product_id: null,
        promo_gift_product_name: null,
      };
    } else {
      const b = parseInt(buyQty, 10);
      const g = parseInt(getQty, 10);
      if (Number.isNaN(b) || b < 1 || Number.isNaN(g) || g < 1) {
        setModalError('Ingresa cantidades válidas (ej. compra 2, lleva 1 gratis).');
        return;
      }
      const giftProd = products.find((item) => item.id === giftProductId) || modalProduct;
      payload = {
        ...payload,
        promo_price: null,
        promo_label: promoLabel.trim() || `${b} + ${g} GRATIS`,
        promo_buy_qty: b,
        promo_get_qty: g,
        promo_gift_product_id: giftProd.id,
        promo_gift_product_name: giftProd.name,
      };
    }

    try {
      setSavingId(modalProduct.id);
      const { error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', modalProduct.id);

      if (error) {
        if (error.message?.includes('promo_type') || error.message?.includes('is_promo')) {
          throw new Error('Falta ejecutar la migración SQL de promociones en Supabase.');
        }
        throw error;
      }

      setProducts((prev) =>
        prev.map((item) => (item.id === modalProduct.id ? { ...item, ...payload } : item))
      );
      showToast('success', `Oferta activada en "${modalProduct.name}".`);
      setModalProduct(null);
    } catch (err: any) {
      setModalError(err?.message || 'No se pudo guardar la oferta.');
    } finally {
      setSavingId(null);
    }
  };

  const handleRemoveOffer = async (p: Product) => {
    try {
      setSavingId(p.id);
      const clearPayload = {
        is_promo: false,
        promo_price: null,
        promo_label: null,
        promo_type: 'discount' as const,
        promo_buy_qty: null,
        promo_get_qty: null,
        promo_gift_product_id: null,
        promo_gift_product_name: null,
      };
      const { error } = await supabase
        .from('products')
        .update(clearPayload)
        .eq('id', p.id);

      if (error) throw error;
      setProducts((prev) =>
        prev.map((item) => (item.id === p.id ? { ...item, ...clearPayload } : item))
      );
      showToast('success', `Se quitó la oferta de "${p.name}".`);
    } catch (err: any) {
      showToast('error', err?.message || 'No se pudo quitar la oferta.');
    } finally {
      setSavingId(null);
    }
  };

  const renderOfferSummary = (p: Product) => {
    if (!p.is_promo) {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-400 text-[10px] font-bold uppercase">
          Sin oferta
        </span>
      );
    }
    if (isComboProduct(p)) {
      const items = parseComboItems(p.description);
      return (
        <div className="inline-flex flex-col items-center gap-0.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-[10px] font-black uppercase">
            <Sparkles className="w-3 h-3" />
            {p.promo_label || 'COMBO'}
          </span>
          <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400">
            {items.map((i) => `${i.qty}x ${i.name}`).join(' + ') || 'Combo armado'}
          </span>
        </div>
      );
    }
    const type = p.promo_type || 'discount';
    if (type === 'nxm' && p.promo_buy_qty && p.promo_get_qty) {
      return (
        <div className="inline-flex flex-col items-center gap-0.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-500 border border-orange-500/30 text-[10px] font-black uppercase">
            <Flame className="w-3 h-3" /> {p.promo_label || `${p.promo_buy_qty}x${p.promo_get_qty}`}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold">
            Lleva {p.promo_buy_qty}, paga {p.promo_get_qty}
          </span>
        </div>
      );
    }
    if (type === 'gift' && p.promo_buy_qty && p.promo_get_qty) {
      return (
        <div className="inline-flex flex-col items-center gap-0.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-[10px] font-black uppercase">
            <Gift className="w-3 h-3" /> {p.promo_label || 'REGALO'}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold max-w-[170px] truncate">
            Compra {p.promo_buy_qty} → +{p.promo_get_qty} {p.promo_gift_product_name || 'gratis'}
          </span>
        </div>
      );
    }
    const pct =
      p.promo_price && Number(p.sale_price) > 0
        ? Math.round(((Number(p.sale_price) - Number(p.promo_price)) / Number(p.sale_price)) * 100)
        : 0;
    return (
      <div className="inline-flex flex-col items-center gap-0.5">
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-500 border border-orange-500/30 text-[10px] font-black uppercase">
          <CheckCircle2 className="w-3 h-3" /> {formatCurrency(Number(p.promo_price || 0), currency)}
        </span>
        <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold">
          {p.promo_label || 'OFERTA'} {pct > 0 ? `(-${pct}%)` : ''}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Notificación Toast estilizada Komerz */}
      {toast &&
        createPortal(
          <div className="fixed top-5 right-5 z-[10000] max-w-sm animate-fadeIn">
            <div
              className={`px-4 py-3 rounded-2xl shadow-2xl border backdrop-blur-md flex items-center gap-3 text-xs font-black ${
                toast.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-950/95 border-rose-500/40 text-rose-300'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span className="flex-1">{toast.message}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-500 text-[10px] font-black uppercase tracking-wider mb-1.5">
            <Flame className="w-3.5 h-3.5" />
            Catálogo QR · Ofertas y Combos
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Promociones y Ofertas
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Crea descuentos, combos 2x1 / 3x1 o regalos por compra visibles al instante en tu Catálogo QR.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          {canManagePromotions ? (
            <button
              type="button"
              onClick={() => {
                setComboName('');
                setComboPrice('');
                setComboImage(null);
                setComboSearch('');
                setComboItems([]);
                setComboGifts([]);
                setComboGiftDraftId('');
                setComboError(null);
                setComboModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-xs font-black shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Crear Combo
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
              Solo lectura (sin permiso para crear combos)
            </span>
          )}
          <button
            type="button"
            onClick={fetchProducts}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-100 text-xs font-black transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </div>

      {/* Tarjetas resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 text-white shadow-md">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-orange-100">
            <span>Ofertas Activas</span>
            <Flame className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black font-mono mt-1">{promoCount}</div>
          <p className="text-[10px] text-orange-100 font-bold mt-0.5">Visibles en tu Catálogo QR</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-indigo-100">
            <span>Productos Activos</span>
            <Package className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black font-mono mt-1">{products.length}</div>
          <p className="text-[10px] text-indigo-100 font-bold mt-0.5">Disponibles para promocionar</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-emerald-100">
            <span>Tipos de Promo</span>
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-lg font-black mt-1.5">Descuento · 2x1 · Regalo</div>
          <p className="text-[10px] text-emerald-100 font-bold mt-0.5">Se aplican directo en WhatsApp</p>
        </div>
      </div>

      {/* Control de Entrega de Combos (visible si hay combos o entregas registradas) */}
      {(comboDeliveries.length > 0 || products.some(isComboProduct)) && (
        <div className="bg-white dark:bg-[#181615] rounded-2xl border border-violet-200 dark:border-violet-900/50 p-4 space-y-3 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-600" />
                <span>Control de Entrega de Combos por Sucursal</span>
                {pendingComboDeliveriesCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                    {pendingComboDeliveriesCount} pendiente{pendingComboDeliveriesCount === 1 ? '' : 's'}
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Marca cada combo vendido cuando sea entregado al cliente; queda registrado en el reporte diario por sucursal.
              </p>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-zinc-800 p-1 rounded-xl self-start">
              {(
                [
                  { id: 'pending', label: `Pendientes (${pendingComboDeliveriesCount})` },
                  { id: 'delivered', label: `Entregados (${comboDeliveries.length - pendingComboDeliveriesCount})` },
                  { id: 'all', label: 'Todos' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDeliveryFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer transition-all ${
                    deliveryFilter === tab.id
                      ? 'bg-violet-600 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-zinc-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {visibleComboDeliveries.length === 0 ? (
            <div className="py-6 text-center text-xs font-bold text-slate-400 border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl">
              {deliveryFilter === 'pending'
                ? 'No hay combos pendientes de entrega en este momento.'
                : 'Aún no hay registros en esta vista.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {visibleComboDeliveries.slice(0, 12).map((row) => {
                const isDelivered = row.status === 'delivered';
                return (
                  <div
                    key={row.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      isDelivered
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-900/50'
                        : 'bg-amber-50/50 dark:bg-amber-950/15 border-amber-200 dark:border-amber-900/50'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono font-black px-1.5 py-0.5 rounded bg-slate-900 text-white">
                          {row.delivery_number}
                        </span>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-violet-100 text-violet-700">
                          {row.delivery_address || 'Sucursal Principal'}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          {new Date(row.created_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                        {row.items_summary || 'Combo'}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        Cliente: {row.customer_name} · Vendedor: {row.driver_name || user?.email?.split('@')[0] || 'Caja'} ·{' '}
                        <strong className="text-slate-700 dark:text-zinc-200">
                          {formatCurrency(row.order_total, currency)}
                        </strong>
                      </p>
                    </div>

                    {isDelivered ? (
                      <span className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Entregado
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={markingDeliveryId === row.id}
                        onClick={() => handleMarkComboDelivered(row)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center gap-1 shadow-xs cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{markingDeliveryId === row.id ? 'Marcando...' : 'Marcar Entregado'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Filtros y buscador */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#181615] p-3.5 rounded-2xl border border-slate-200 dark:border-zinc-800">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              filter === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'
            }`}
          >
            Todos ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('promo')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              filter === 'promo'
                ? 'bg-gradient-to-r from-orange-500 to-rose-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            En Oferta ({promoCount})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto o código..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
          />
        </div>
      </div>

      {/* Lista de productos */}
      <div className="bg-white dark:bg-[#181615] rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs font-bold">
            Cargando productos...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center">
            <Tag className="w-10 h-10 text-slate-300 dark:text-zinc-600 mx-auto mb-2" />
            <p className="text-sm font-black text-slate-700 dark:text-zinc-300">
              No hay productos para mostrar
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3 text-left font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Producto</th>
                  <th className="px-4 py-3 text-right font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Precio Normal</th>
                  <th className="px-4 py-3 text-center font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Promoción Actual</th>
                  <th className="px-4 py-3 text-center font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
                          {p.image_url ? (
                            <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-black text-slate-900 dark:text-white truncate max-w-[200px]">
                            {p.name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Stock: {p.stock} {p.unit || 'und'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-black text-slate-700 dark:text-zinc-200 whitespace-nowrap">
                      {formatCurrency(p.sale_price, currency)}
                    </td>
                    <td className="px-4 py-3 text-center">{renderOfferSummary(p)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          disabled={savingId === p.id}
                          onClick={() => openOfferModal(p)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer disabled:opacity-50 whitespace-nowrap transition-all active:scale-95 ${
                            p.is_promo
                              ? 'bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-800 dark:text-white'
                              : 'bg-gradient-to-r from-orange-500 to-rose-600 hover:from-orange-400 hover:to-rose-500 text-white shadow-sm'
                          }`}
                        >
                          {p.is_promo ? <Edit3 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          <span>{p.is_promo ? 'Editar Oferta' : 'Agregar Oferta'}</span>
                        </button>
                        {p.is_promo && (
                          <button
                            type="button"
                            disabled={savingId === p.id}
                            onClick={() => handleRemoveOffer(p)}
                            className="p-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 cursor-pointer disabled:opacity-50"
                            title="Quitar oferta"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Configurar Oferta */}
      {modalProduct &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
            <form
              onSubmit={handleSaveModalOffer}
              className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden my-auto"
            >
              {/* Header modal */}
              <div className="px-5 py-4 bg-gradient-to-r from-orange-500 to-rose-600 text-white flex items-center justify-between">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase tracking-wider text-orange-100">
                    Configurar Promoción
                  </span>
                  <h3 className="text-base font-black truncate">{modalProduct.name}</h3>
                  <p className="text-[11px] text-orange-100 font-bold">
                    Precio normal: {formatCurrency(modalProduct.sale_price, currency)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalProduct(null)}
                  className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {/* Pestañas de Tipo de Oferta */}
                <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-zinc-800 p-1 rounded-2xl">
                  {(
                    [
                      { id: 'discount', label: 'Descuento', icon: Percent },
                      { id: 'nxm', label: '2x1 / 3x1', icon: Flame },
                      { id: 'gift', label: 'Regalo', icon: Gift },
                      { id: 'combo', label: 'Combo', icon: Sparkles },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = promoType === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          if (tab.id === 'combo' && modalProduct) {
                            const seedProd = modalProduct;
                            setModalProduct(null);
                            setComboName(`Combo ${seedProd.name}`);
                            setComboPrice(String(seedProd.sale_price || ''));
                            setComboImage(null);
                            setComboSearch('');
                            setComboItems([{ id: seedProd.id, name: seedProd.name, qty: 1 }]);
                            setComboGifts([]);
                            setComboGiftDraftId('');
                            setComboError(null);
                            setComboModalOpen(true);
                            return;
                          }
                          setPromoType(tab.id as PromoType);
                          setModalError(null);
                          if (tab.id === 'discount') setPromoLabel('OFERTA');
                          if (tab.id === 'nxm') {
                            setBuyQty('2');
                            setGetQty('1');
                            setPromoLabel('2x1');
                          }
                          if (tab.id === 'gift') {
                            setBuyQty('2');
                            setGetQty('1');
                            setPromoLabel('2 + 1 GRATIS');
                          }
                        }}
                        className={`py-2 px-1.5 rounded-xl text-[11px] font-black flex items-center justify-center gap-1 transition-all cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-zinc-900 text-orange-600 dark:text-orange-400 shadow-xs'
                            : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Contenido según pestaña */}
                {promoType === 'discount' && (
                  <div className="space-y-3">
                    <div>
                      <span className="block text-[10px] font-black uppercase text-slate-400 mb-1.5">
                        Descuento rápido
                      </span>
                      <div className="grid grid-cols-4 gap-2">
                        {[10, 20, 30, 50].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => applyDiscountPercent(pct)}
                            className="py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 text-orange-600 dark:text-orange-400 text-xs font-black cursor-pointer"
                          >
                            -{pct}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                          Precio Oferta *
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={discountPrice}
                          onChange={(e) => {
                            setDiscountPrice(e.target.value);
                            setModalError(null);
                          }}
                          placeholder="Ej: 15.00"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-mono font-black text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                          Etiqueta
                        </label>
                        <input
                          type="text"
                          maxLength={14}
                          value={promoLabel}
                          onChange={(e) => setPromoLabel(e.target.value)}
                          placeholder="OFERTA"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-black uppercase text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {promoType === 'nxm' && (
                  <div className="space-y-3">
                    <div>
                      <span className="block text-[10px] font-black uppercase text-slate-400 mb-1.5">
                        Combos rápidos
                      </span>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { b: '2', g: '1', label: '2x1' },
                          { b: '3', g: '1', label: '3x1' },
                          { b: '3', g: '2', label: '3x2' },
                          { b: '4', g: '3', label: '4x3' },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setBuyQty(preset.b);
                              setGetQty(preset.g);
                              setPromoLabel(preset.label);
                              setModalError(null);
                            }}
                            className={`py-2 rounded-xl border text-xs font-black cursor-pointer ${
                              promoLabel === preset.label
                                ? 'bg-orange-500 text-white border-orange-500'
                                : 'bg-orange-500/10 border-orange-500/30 text-orange-600 dark:text-orange-400'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                          Lleva
                        </label>
                        <input
                          type="number"
                          min="2"
                          value={buyQty}
                          onChange={(e) => {
                            setBuyQty(e.target.value);
                            setPromoLabel(`${e.target.value}x${getQty}`);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-mono font-black text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                          Paga
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={getQty}
                          onChange={(e) => {
                            setGetQty(e.target.value);
                            setPromoLabel(`${buyQty}x${e.target.value}`);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-mono font-black text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                          Etiqueta
                        </label>
                        <input
                          type="text"
                          maxLength={14}
                          value={promoLabel}
                          onChange={(e) => setPromoLabel(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-black uppercase text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {promoType === 'gift' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                          Por la compra de (cant.)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={buyQty}
                          onChange={(e) => {
                            setBuyQty(e.target.value);
                            setPromoLabel(`${e.target.value} + ${getQty} GRATIS`);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-mono font-black text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                          Te llevas gratis (cant.)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={getQty}
                          onChange={(e) => {
                            setGetQty(e.target.value);
                            setPromoLabel(`${buyQty} + ${e.target.value} GRATIS`);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-mono font-black text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">
                        ¿Qué producto se lleva gratis?
                      </label>
                      <select
                        value={giftProductId}
                        onChange={(e) => setGiftProductId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                      >
                        <option value={modalProduct.id}>
                          El mismo producto ({modalProduct.name})
                        </option>
                        {products
                          .filter((item) => item.id !== modalProduct.id)
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} ({formatCurrency(item.sale_price, currency)})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                )}

                {modalError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalProduct(null)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-black cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingId === modalProduct.id}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-rose-600 hover:from-orange-400 hover:to-rose-500 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                  >
                    {savingId === modalProduct.id ? 'Guardando...' : 'Guardar Oferta'}
                  </button>
                </div>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Modal para Crear Combo */}
      {comboModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!activeBusiness?.id) return;
                setComboError(null);
                const priceNum = Number(comboPrice);
                if (!comboName.trim()) {
                  setComboError('Ingresa un nombre para el combo (ej. Combo Familiar).');
                  return;
                }
                if (comboItems.length === 0) {
                  setComboError('Agrega al menos un producto al combo.');
                  return;
                }
                if (!Number.isFinite(priceNum) || priceNum <= 0) {
                  setComboError('Ingresa un precio válido para el combo.');
                  return;
                }

                try {
                  setSavingCombo(true);
                  const availableCombos = comboItems.reduce((minCap, ci) => {
                    const found = products.find((p) => p.id === ci.id);
                    const pStock = found ? Number(found.stock) : 0;
                    const cap = Math.floor(pStock / Math.max(1, ci.qty));
                    return Math.min(minCap, cap);
                  }, 999);
                  const comboStock = Math.max(1, availableCombos === 999 ? 10 : availableCombos);
                  const totalCost = comboItems.reduce((sum, ci) => {
                    const found = products.find((p) => p.id === ci.id);
                    return sum + (found ? Number(found.cost_price || 0) * ci.qty : 0);
                  }, 0);

                  const firstImg =
                    comboImage ||
                    products.find((p) => p.id === comboItems[0]?.id)?.image_url ||
                    null;
                  const firstGift = comboGifts[0] || null;

                  const { error: insertErr } = await supabase.from('products').insert({
                    business_id: activeBusiness.id,
                    name: comboName.trim(),
                    description: composeComboDescription(comboItems, undefined, comboGifts),
                    unit: 'Combo',
                    sku: `COMBO-${Math.floor(1000 + Math.random() * 9000)}`,
                    cost_price: Number(totalCost.toFixed(2)),
                    sale_price: Number(priceNum.toFixed(2)),
                    stock: comboStock,
                    min_stock: 1,
                    image_url: firstImg,
                    is_active: true,
                    is_promo: true,
                    promo_type: 'combo',
                    promo_price: Number(priceNum.toFixed(2)),
                    promo_label: 'COMBO',
                    promo_gift_product_id: firstGift ? firstGift.id : null,
                    promo_gift_product_name: firstGift ? firstGift.name : null,
                  });
                  if (insertErr) throw insertErr;

                  setComboModalOpen(false);
                  showToast('success', `Combo "${comboName.trim()}" creado y visible en POS y Catálogos.`);
                  await fetchProducts();
                } catch (err: any) {
                  setComboError(err?.message || 'No se pudo guardar el combo.');
                } finally {
                  setSavingCombo(false);
                }
              }}
              className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
            >
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-zinc-800 shrink-0">
                <div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-violet-600">
                    <Sparkles className="w-3.5 h-3.5" /> Nuevo Combo de Venta
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                    Armar Combo Promocional
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setComboModalOpen(false)}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto py-4 pr-1 flex-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                      Nombre del Combo *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Combo Familiar / Pack Limpieza"
                      value={comboName}
                      onChange={(e) => setComboName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                      Precio del Combo ({currency}) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="0.00"
                      value={comboPrice}
                      onChange={(e) => setComboPrice(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-black text-violet-600 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                    Foto del Combo (Opcional — si no subes, usa la del primer producto)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onloadend = () => setComboImage(reader.result as string);
                      reader.readAsDataURL(file);
                    }}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100 cursor-pointer"
                  />
                </div>

                {/* Productos incluidos */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-black text-slate-700 dark:text-zinc-200">
                      Productos que incluye el combo ({comboItems.length})
                    </span>
                    {comboItems.length > 0 && (
                      <span className="text-[11px] font-bold text-slate-500">
                        Suma normal:{' '}
                        {formatCurrency(
                          comboItems.reduce((s, ci) => {
                            const p = products.find((x) => x.id === ci.id);
                            return s + (p ? Number(p.sale_price) * ci.qty : 0);
                          }, 0),
                          currency
                        )}
                      </span>
                    )}
                  </div>

                  {comboItems.length > 0 && (
                    <div className="space-y-1.5 mb-3">
                      {comboItems.map((ci) => (
                        <div
                          key={ci.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/60"
                        >
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate flex-1">
                            {ci.name}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setComboItems((prev) =>
                                  prev
                                    .map((x) => (x.id === ci.id ? { ...x, qty: x.qty - 1 } : x))
                                    .filter((x) => x.qty > 0)
                                )
                              }
                              className="w-6 h-6 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 text-xs font-black cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-6 text-center text-xs font-black">{ci.qty}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setComboItems((prev) =>
                                  prev.map((x) => (x.id === ci.id ? { ...x, qty: x.qty + 1 } : x))
                                )
                              }
                              className="w-6 h-6 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 text-xs font-black cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Buscar producto para agregar al combo..."
                    value={comboSearch}
                    onChange={(e) => setComboSearch(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-semibold mb-2 focus:outline-none focus:border-violet-500"
                  />
                  <div className="max-h-40 overflow-y-auto space-y-1 border border-slate-200 dark:border-zinc-800 rounded-xl p-1.5">
                    {products
                      .filter(
                        (p) =>
                          !isComboProduct(p) &&
                          (!comboSearch.trim() ||
                            p.name.toLowerCase().includes(comboSearch.trim().toLowerCase()))
                      )
                      .slice(0, 20)
                      .map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setComboItems((prev) => {
                              const ex = prev.find((x) => x.id === p.id);
                              if (ex) {
                                return prev.map((x) => (x.id === p.id ? { ...x, qty: x.qty + 1 } : x));
                              }
                              return [...prev, { id: p.id, name: p.name, qty: 1 }];
                            })
                          }
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-violet-50 dark:hover:bg-violet-950/30 text-left transition-colors cursor-pointer"
                        >
                          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate">
                            {p.name}
                          </span>
                          <span className="text-[11px] font-black text-violet-600 shrink-0">
                            + {formatCurrency(p.sale_price, currency)}
                          </span>
                        </button>
                      ))}
                  </div>
                </div>

                {/* Productos de regalo opcionales con este combo (1 o más regalos) */}
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-zinc-200 mb-1">
                    🎁 Productos de Regalo con este Combo (Opcional — puedes agregar varios)
                  </label>
                  <select
                    value={comboGiftDraftId}
                    onChange={(e) => {
                      const gid = e.target.value;
                      if (!gid) return;
                      const prod = products.find((p) => p.id === gid);
                      if (!prod) return;
                      setComboGifts((prev) => {
                        const existing = prev.find((g) => g.id === prod.id);
                        if (existing) {
                          return prev.map((g) =>
                            g.id === prod.id ? { ...g, qty: g.qty + 1 } : g,
                          );
                        }
                        return [...prev, { id: prod.id, name: prod.name, qty: 1 }];
                      });
                      setComboGiftDraftId('');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
                  >
                    <option value="">
                      {comboGifts.length === 0
                        ? '+ Seleccionar producto de regalo...'
                        : '+ Agregar otro regalo adicional...'}
                    </option>
                    {products
                      .filter((p) => !isComboProduct(p))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          🎁 {p.name} ({formatCurrency(p.sale_price, currency)})
                        </option>
                      ))}
                  </select>

                  {comboGifts.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {comboGifts.map((gift) => (
                        <div
                          key={gift.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60"
                        >
                          <span className="text-xs font-black text-amber-900 dark:text-amber-200 truncate flex-1">
                            🎁 {gift.name}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setComboGifts((prev) =>
                                  prev
                                    .map((g) =>
                                      g.id === gift.id ? { ...g, qty: g.qty - 1 } : g,
                                    )
                                    .filter((g) => g.qty > 0),
                                )
                              }
                              className="w-6 h-6 rounded-lg bg-white dark:bg-zinc-800 border border-amber-200 dark:border-amber-700 text-xs font-black text-amber-900 dark:text-amber-200 flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="text-xs font-black w-5 text-center text-amber-900 dark:text-amber-200">
                              {gift.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setComboGifts((prev) =>
                                  prev.map((g) =>
                                    g.id === gift.id ? { ...g, qty: g.qty + 1 } : g,
                                  ),
                                )
                              }
                              className="w-6 h-6 rounded-lg bg-white dark:bg-zinc-800 border border-amber-200 dark:border-amber-700 text-xs font-black text-amber-900 dark:text-amber-200 flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setComboGifts((prev) => prev.filter((g) => g.id !== gift.id))
                              }
                              className="ml-1 p-1 rounded-lg text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/40 cursor-pointer"
                              title="Quitar regalo"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {comboError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{comboError}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-200 dark:border-zinc-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setComboModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-black cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingCombo}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  {savingCombo ? 'Guardando...' : 'Guardar Combo'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
};
