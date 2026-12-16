import React, { useEffect, useState, useMemo } from 'react';
import {
  FileText, Plus, Search, Printer, Truck, CheckCircle2, Trash2, X, ShoppingBag,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { appNotify } from '@/utils/appNotify';
import { formatCurrency } from '@/utils/formatters';
interface QuoteCatalogProduct {
  id: string;
  name: string;
  sale_price: number;
  stock: number;
  unit?: string;
}

interface QuoteItem {
  product_id?: string;
  name: string;
  unit?: string;
  qty: number;
  price: number;
  subtotal: number;
}

interface QuoteRecord {
  id: string;
  business_id: string;
  quote_number: string;
  customer_name: string;
  customer_phone?: string;
  customer_nit?: string;
  items: QuoteItem[];
  subtotal: number;
  discount: number;
  total: number;
  valid_until?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'converted';
  notes?: string;
  created_at: string;
}

const STATUS_BADGES: Record<QuoteRecord['status'], { label: string; cls: string }> = {
  pending: { label: 'Pendiente', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  accepted: { label: 'Aprobada', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  converted: { label: 'Convertida', cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  rejected: { label: 'Rechazada', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
};

export const QuotesPage: React.FC = () => {
  const { activeBusiness } = useBusiness();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [products, setProducts] = useState<QuoteCatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | QuoteRecord['status']>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNit, setCustomerNit] = useState('');
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [discount, setDiscount] = useState('0');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const currency = activeBusiness?.currency || 'BOB';

  const loadData = async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const [{ data: qData, error: qErr }, { data: pData }] = await Promise.all([
        supabase
          .from('quotes')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('products')
          .select('id, name, sale_price, stock, unit')
          .eq('business_id', activeBusiness.id)
          .eq('is_active', true)
          .order('name'),
      ]);
      if (qErr) throw qErr;
      setQuotes((qData || []) as QuoteRecord[]);
      setProducts((pData || []) as QuoteCatalogProduct[]);
    } catch (err: any) {
      appNotify(err?.message || 'Error al cargar cotizaciones', 'error', 'Cotizaciones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeBusiness?.id]);

  const filteredQuotes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return quotes.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.quote_number.toLowerCase().includes(q) ||
        item.customer_name.toLowerCase().includes(q) ||
        (item.customer_nit || '').toLowerCase().includes(q)
      );
    });
  }, [quotes, searchTerm, statusFilter]);

  const filteredCatalog = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 10);
  }, [products, productSearch]);

  const addProductToQuote = (prod: QuoteCatalogProduct) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.product_id === prod.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx].qty += 1;
        next[idx].subtotal = next[idx].qty * next[idx].price;
        return next;
      }
      return [
        ...prev,
        {
          product_id: prod.id,
          name: prod.name,
          unit: prod.unit || 'unidad',
          qty: 1,
          price: Number(prod.sale_price) || 0,
          subtotal: Number(prod.sale_price) || 0,
        },
      ];
    });
  };

  const addManualItem = () => {
    setItems((prev) => [
      ...prev,
      { name: 'Ítem personalizado', unit: 'unidad', qty: 1, price: 0, subtotal: 0 },
    ]);
  };

  const updateItemField = (idx: number, field: 'name' | 'qty' | 'price', val: string) => {
    setItems((prev) => {
      const next = [...prev];
      const item = { ...next[idx] };
      if (field === 'name') item.name = val;
      if (field === 'qty') item.qty = Math.max(0.01, Number(val) || 0);
      if (field === 'price') item.price = Math.max(0, Number(val) || 0);
      item.subtotal = Number((item.qty * item.price).toFixed(2));
      next[idx] = item;
      return next;
    });
  };

  const modalSubtotal = useMemo(() => items.reduce((s, i) => s + i.subtotal, 0), [items]);
  const modalTotal = Math.max(0, modalSubtotal - (Number(discount) || 0));

  const handleCreateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    if (!customerName.trim() || items.length === 0) {
      appNotify('Ingresa el cliente y al menos un producto', 'warning', 'Datos incompletos');
      return;
    }
    setSaving(true);
    try {
      const quoteNumber = `COT-${String(Math.floor(100000 + Math.random() * 900000))}`;
      const { error } = await supabase.from('quotes').insert({
        business_id: activeBusiness.id,
        user_id: user?.id || null,
        quote_number: quoteNumber,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim() || null,
        customer_nit: customerNit.trim() || null,
        items,
        subtotal: Number(modalSubtotal.toFixed(2)),
        discount: Number(discount) || 0,
        total: Number(modalTotal.toFixed(2)),
        valid_until: validUntil || null,
        status: 'pending',
        notes: notes.trim() || null,
      });
      if (error) throw error;
      appNotify(`Cotización ${quoteNumber} creada`, 'success', 'Proforma lista');
      setIsModalOpen(false);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerNit('');
      setItems([]);
      setNotes('');
      setDiscount('0');
      loadData();
    } catch (err: any) {
      appNotify(err?.message || 'Error al guardar cotización', 'error', 'Cotizaciones');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, status: QuoteRecord['status']) => {
    try {
      const { error } = await supabase.from('quotes').update({ status }).eq('id', id);
      if (error) throw error;
      setQuotes((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)));
      appNotify('Estado actualizado', 'success', 'Cotización');
    } catch (err: any) {
      appNotify(err?.message || 'Error al actualizar estado', 'error');
    }
  };

  const deleteQuote = async (id: string) => {
    try {
      const { error } = await supabase.from('quotes').delete().eq('id', id);
      if (error) throw error;
      setQuotes((prev) => prev.filter((q) => q.id !== id));
      appNotify('Cotización eliminada', 'success');
    } catch (err: any) {
      appNotify(err?.message || 'Error al eliminar', 'error');
    }
  };

  const sendQuoteToDelivery = async (q: QuoteRecord) => {
    const summary = q.items.map((i) => `${i.qty}x ${i.name}`).join(', ');
    localStorage.setItem(
      'komerz_pending_delivery',
      JSON.stringify({
        customer_name: q.customer_name,
        customer_phone: q.customer_phone || '',
        items_summary: summary,
        total_amount: q.total,
        is_paid: false,
        notes: `Desde Proforma ${q.quote_number}`,
      })
    );
    await updateStatus(q.id, 'converted');
    navigate('/app/deliveries');
  };

  const printQuotePDF = (q: QuoteRecord) => {
    const win = window.open('', '_blank', 'width=850,height=900');
    if (!win) {
      appNotify('Permite ventanas emergentes para imprimir la proforma', 'warning');
      return;
    }
    const rows = q.items
      .map(
        (i, idx) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${idx + 1}</td>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;font-weight:600;">${i.name}</td>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">${i.qty} ${i.unit || ''}</td>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;">${formatCurrency(i.price, currency)}</td>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">${formatCurrency(i.subtotal, currency)}</td>
      </tr>`
      )
      .join('');

    win.document.write(`
      <html>
        <head><title>Proforma ${q.quote_number}</title></head>
        <body style="font-family:Arial,sans-serif;padding:32px;color:#0f172a;max-width:780px;margin:auto;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0284c7;padding-bottom:16px;margin-bottom:20px;">
            <div>
              <h1 style="margin:0;font-size:22px;color:#0369a1;">${activeBusiness?.name || 'Komerz POS'}</h1>
              <p style="margin:4px 0 0;font-size:12px;color:#64748b;">${activeBusiness?.address || ''} ${activeBusiness?.phone ? '· Tel: ' + activeBusiness.phone : ''}</p>
            </div>
            <div style="text-align:right;">
              <div style="font-size:12px;text-transform:uppercase;color:#64748b;font-weight:700;">Cotización / Proforma</div>
              <div style="font-size:20px;font-weight:900;color:#0f172a;">${q.quote_number}</div>
              <div style="font-size:12px;color:#475569;">Fecha: ${new Date(q.created_at).toLocaleDateString('es-BO')}</div>
              ${q.valid_until ? `<div style="font-size:12px;color:#b45309;font-weight:700;">Válida hasta: ${q.valid_until}</div>` : ''}
            </div>
          </div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 16px;margin-bottom:20px;font-size:13px;">
            <strong>Cliente:</strong> ${q.customer_name}
            ${q.customer_nit ? ` &nbsp;|&nbsp; <strong>NIT/CI:</strong> ${q.customer_nit}` : ''}
            ${q.customer_phone ? ` &nbsp;|&nbsp; <strong>Tel:</strong> ${q.customer_phone}` : ''}
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
            <thead>
              <tr style="background:#0f172a;color:#fff;">
                <th style="padding:8px;text-align:left;">#</th>
                <th style="padding:8px;text-align:left;">Descripción</th>
                <th style="padding:8px;text-align:center;">Cant.</th>
                <th style="padding:8px;text-align:right;">P. Unit.</th>
                <th style="padding:8px;text-align:right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div style="display:flex;justify-content:flex-end;">
            <div style="width:260px;font-size:14px;">
              <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Subtotal:</span><span>${formatCurrency(q.subtotal, currency)}</span></div>
              ${q.discount > 0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;color:#059669;"><span>Descuento:</span><span>-${formatCurrency(q.discount, currency)}</span></div>` : ''}
              <div style="display:flex;justify-content:space-between;padding:8px 0;border-top:2px solid #0f172a;font-size:17px;font-weight:900;"><span>TOTAL:</span><span>${formatCurrency(q.total, currency)}</span></div>
            </div>
          </div>
          ${q.notes ? `<div style="margin-top:24px;font-size:12px;color:#475569;border-top:1px dashed #cbd5e1;padding-top:10px;"><strong>Notas:</strong> ${q.notes}</div>` : ''}
          <script>window.onload = () => { window.print(); };</script>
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
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/20">
              <FileText className="w-6 h-6" />
            </span>
            Cotizaciones y Proformas
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Genera presupuestos en PDF para obras o pedidos grandes y conviértelos en envío o venta.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="bg-sky-600 hover:bg-sky-700 text-white">
          <Plus className="w-4 h-4 mr-2" /> Nueva Cotización
        </Button>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por número, cliente o NIT..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'pending', 'accepted', 'converted'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === st ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'all' ? 'Todas' : STATUS_BADGES[st].label}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-slate-400">Cargando cotizaciones...</Card>
      ) : filteredQuotes.length === 0 ? (
        <Card className="p-10 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-700">No hay cotizaciones registradas</p>
          <p className="text-xs text-slate-400 mt-1">Crea tu primera proforma para enviarla en PDF a tu cliente.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredQuotes.map((q) => (
            <Card key={q.id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold text-sky-600">{q.quote_number}</span>
                    <h3 className="text-base font-extrabold text-slate-900">{q.customer_name}</h3>
                    <p className="text-xs text-slate-500">
                      {new Date(q.created_at).toLocaleDateString('es-BO')}
                      {q.valid_until ? ` · Válida hasta ${q.valid_until}` : ''}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${STATUS_BADGES[q.status].cls}`}>
                    {STATUS_BADGES[q.status].label}
                  </span>
                </div>

                <div className="mt-3 bg-slate-50 rounded-xl p-3 space-y-1">
                  {q.items.slice(0, 3).map((it, idx) => (
                    <div key={idx} className="flex justify-between text-xs text-slate-700">
                      <span>{it.qty}x {it.name}</span>
                      <span className="font-semibold">{formatCurrency(it.subtotal, currency)}</span>
                    </div>
                  ))}
                  {q.items.length > 3 && (
                    <p className="text-[11px] text-slate-400">+{q.items.length - 3} productos más...</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Proforma</span>
                  <span className="text-lg font-black text-slate-900">{formatCurrency(q.total, currency)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => printQuotePDF(q)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" /> PDF
                  </button>
                  {q.status === 'pending' && (
                    <button
                      onClick={() => updateStatus(q.id, 'accepted')}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Aprobar
                    </button>
                  )}
                  <button
                    onClick={() => sendQuoteToDelivery(q)}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold flex items-center gap-1"
                  >
                    <Truck className="w-3.5 h-3.5" /> A Envío
                  </button>
                  <button
                    onClick={() => deleteQuote(q.id)}
                    className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nueva Cotización / Proforma">
        <form onSubmit={handleCreateQuote} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Cliente / Constructora *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ej. Arq. Carlos Méndez"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono / WhatsApp</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Ej. 70012345"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">NIT / CI</label>
              <input
                type="text"
                value={customerNit}
                onChange={(e) => setCustomerNit(e.target.value)}
                placeholder="Opcional"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Válida hasta</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1">
                <ShoppingBag className="w-3.5 h-3.5 text-sky-600" /> Agregar productos
              </span>
              <button
                type="button"
                onClick={addManualItem}
                className="text-xs font-bold text-sky-600 hover:underline"
              >
                + Ítem manual
              </button>
            </div>
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Buscar producto de tu inventario..."
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
            />
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {filteredCatalog.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addProductToQuote(p)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-sky-400 text-xs font-semibold text-slate-700"
                >
                  + {p.name} ({formatCurrency(p.sale_price, currency)})
                </button>
              ))}
            </div>
          </div>

          {items.length > 0 && (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white border border-slate-200 rounded-xl p-2">
                  <input
                    type="text"
                    value={it.name}
                    onChange={(e) => updateItemField(idx, 'name', e.target.value)}
                    className="col-span-5 text-xs font-semibold border border-slate-200 rounded-lg px-2 py-1"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={it.qty}
                    onChange={(e) => updateItemField(idx, 'qty', e.target.value)}
                    className="col-span-2 text-xs text-center border border-slate-200 rounded-lg px-1 py-1"
                    title="Cantidad"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={it.price}
                    onChange={(e) => updateItemField(idx, 'price', e.target.value)}
                    className="col-span-3 text-xs text-right border border-slate-200 rounded-lg px-2 py-1"
                    title="Precio unitario"
                  />
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-2 text-rose-500 hover:text-rose-700 flex justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Descuento ({currency})</label>
              <input
                type="number"
                step="0.01"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 flex flex-col justify-center">
              <span className="text-[11px] font-bold text-sky-700">TOTAL PROFORMA</span>
              <span className="text-lg font-black text-sky-950">{formatCurrency(modalTotal, currency)}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Observaciones / Condiciones</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Entrega en obra sin costo adicional"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="bg-sky-600 hover:bg-sky-700 text-white">
              {saving ? 'Guardando...' : 'Guardar Cotización'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
