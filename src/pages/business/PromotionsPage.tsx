import React, { useState, useEffect, useMemo } from 'react';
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
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { formatCurrency } from '@/utils/formatters';
import type { Product } from '@/types';

interface DraftPromo {
  price: string;
  label: string;
}

export const PromotionsPage: React.FC = () => {
  const { activeBusiness } = useBusiness();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'promo'>('all');
  const [drafts, setDrafts] = useState<Record<string, DraftPromo>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currency = activeBusiness?.currency || 'BOB';

  const fetchProducts = async () => {
    if (!activeBusiness?.id) return;
    try {
      setLoading(true);
      setErrorMsg(null);
      const { data, error } = await supabase
        .from('products')
        .select('*, category:categories(id, name)')
        .eq('business_id', activeBusiness.id)
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) throw error;
      const list = (data || []) as Product[];
      setProducts(list);

      const nextDrafts: Record<string, DraftPromo> = {};
      for (const p of list) {
        nextDrafts[p.id] = {
          price: p.promo_price != null ? String(p.promo_price) : '',
          label: p.promo_label || 'OFERTA',
        };
      }
      setDrafts(nextDrafts);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al cargar productos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [activeBusiness?.id]);

  const promoCount = useMemo(
    () => products.filter((p) => p.is_promo && Number(p.promo_price || 0) > 0).length,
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

  const updateDraft = (id: string, patch: Partial<DraftPromo>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || { price: '', label: 'OFERTA' }),
        ...patch,
      },
    }));
  };

  const handleSavePromo = async (p: Product, activate: boolean) => {
    const draft = drafts[p.id] || { price: '', label: 'OFERTA' };
    const parsedPrice = Number(draft.price);

    if (activate) {
      if (!draft.price.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
        alert('Ingresa un precio de oferta válido mayor a 0.');
        return;
      }
      if (parsedPrice >= Number(p.sale_price)) {
        alert(`El precio de oferta debe ser menor al precio normal (${formatCurrency(p.sale_price, currency)}).`);
        return;
      }
    }

    try {
      setSavingId(p.id);
      setErrorMsg(null);
      const { error } = await supabase
        .from('products')
        .update({
          is_promo: activate,
          promo_price: activate ? parsedPrice : null,
          promo_label: activate ? draft.label.trim() || 'OFERTA' : null,
        })
        .eq('id', p.id);

      if (error) {
        if (error.message?.includes('is_promo') || error.message?.includes('promo_price')) {
          throw new Error('Falta ejecutar la migración SQL de promociones en Supabase.');
        }
        throw error;
      }

      setProducts((prev) =>
        prev.map((item) =>
          item.id === p.id
            ? {
                ...item,
                is_promo: activate,
                promo_price: activate ? parsedPrice : null,
                promo_label: activate ? draft.label.trim() || 'OFERTA' : null,
              }
            : item
        )
      );
      if (!activate) {
        updateDraft(p.id, { price: '', label: 'OFERTA' });
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'No se pudo actualizar la promoción');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/15 border border-orange-500/30 text-orange-500 text-[10px] font-black uppercase tracking-wider mb-1.5">
            <Flame className="w-3.5 h-3.5" />
            Catálogo QR · Ofertas Especiales
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Promociones y Ofertas
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Destaca productos en oferta en tu Catálogo QR. Los clientes verán el precio anterior tachado y el descuento.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchProducts}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-100 text-xs font-black transition-colors cursor-pointer self-start"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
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
            <span>Carrito Automático</span>
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-lg font-black mt-1.5">Precio Oferta</div>
          <p className="text-[10px] text-emerald-100 font-bold mt-0.5">Se aplica directo en WhatsApp</p>
        </div>
      </div>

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

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
          {errorMsg}
        </div>
      )}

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
                  <th className="px-4 py-3 text-left font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Precio Oferta</th>
                  <th className="px-4 py-3 text-left font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Etiqueta</th>
                  <th className="px-4 py-3 text-center font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Estado</th>
                  <th className="px-4 py-3 text-center font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                {filteredProducts.map((p) => {
                  const draft = drafts[p.id] || { price: '', label: 'OFERTA' };
                  const promoNum = Number(draft.price);
                  const discountPct =
                    promoNum > 0 && promoNum < Number(p.sale_price)
                      ? Math.round(((Number(p.sale_price) - promoNum) / Number(p.sale_price)) * 100)
                      : 0;

                  return (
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
                            <p className="font-black text-slate-900 dark:text-white truncate max-w-[180px]">
                              {p.name}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Stock: {p.stock} {p.unit || 'und'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                        {formatCurrency(p.sale_price, currency)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={draft.price}
                            onChange={(e) => updateDraft(p.id, { price: e.target.value })}
                            placeholder="Ej: 12.00"
                            className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 font-mono font-black text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
                          />
                          {discountPct > 0 && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-orange-500/15 text-orange-500 text-[10px] font-black">
                              <Percent className="w-2.5 h-2.5" />-{discountPct}%
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          maxLength={14}
                          value={draft.label}
                          onChange={(e) => updateDraft(p.id, { label: e.target.value })}
                          placeholder="OFERTA"
                          className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-900 dark:text-white uppercase focus:outline-none focus:border-orange-500"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        {p.is_promo ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-500/15 text-orange-500 border border-orange-500/30 text-[10px] font-black uppercase">
                            <CheckCircle2 className="w-3 h-3" /> Activa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-400 text-[10px] font-bold uppercase">
                            Normal
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            disabled={savingId === p.id}
                            onClick={() => handleSavePromo(p, true)}
                            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-rose-600 hover:from-orange-400 hover:to-rose-500 text-white text-[11px] font-black cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            {savingId === p.id ? 'Guardando...' : p.is_promo ? 'Actualizar' : 'Activar Oferta'}
                          </button>
                          {p.is_promo && (
                            <button
                              type="button"
                              disabled={savingId === p.id}
                              onClick={() => handleSavePromo(p, false)}
                              className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 cursor-pointer disabled:opacity-50"
                              title="Quitar oferta"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
