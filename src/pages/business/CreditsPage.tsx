import React, { useEffect, useState, useMemo } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  DollarSign,
  MessageCircle,
  CheckCircle2,
  Trash2,
  ShoppingBag,
  X,
  Printer,
  FileSpreadsheet,
  Eye,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { appNotify } from '@/utils/appNotify';
import { formatCurrency } from '@/utils/formatters';
import { normalizeBusinessKind } from '@/utils/businessUnits';

interface CreditCatalogProduct {
  id: string;
  name: string;
  sale_price: number;
  unit?: string;
}

interface CreditItem {
  product_id?: string;
  name: string;
  unit?: string;
  qty: number;
  price: number;
  subtotal: number;
}

interface CreditRecord {
  id: string;
  business_id: string;
  customer_name: string;
  customer_phone?: string;
  project_name?: string;
  total_amount: number;
  paid_amount: number;
  balance: number;
  due_date?: string;
  status: 'open' | 'partial' | 'paid';
  notes?: string;
  created_at: string;
}

const STATUS_MAP: Record<CreditRecord['status'], { label: string; cls: string }> = {
  open: { label: 'Pendiente', cls: 'bg-rose-100 text-rose-700 border-rose-200' },
  partial: { label: 'Abono Parcial', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  paid: { label: 'Pagado', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
};

export const CreditsPage: React.FC = () => {
  const { activeBusiness, currentRole } = useBusiness();
  const { user, profile } = useAuth();

  const [credits, setCredits] = useState<CreditRecord[]>([]);
  const [products, setProducts] = useState<CreditCatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | CreditRecord['status']>('all');

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [projectName, setProjectName] = useState('');
  const [selectedItems, setSelectedItems] = useState<CreditItem[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [manualTotal, setManualTotal] = useState('');
  const [initialPayment, setInitialPayment] = useState('0');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [payTarget, setPayTarget] = useState<CreditRecord | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [payNotes, setPayNotes] = useState('');

  const [detailTarget, setDetailTarget] = useState<CreditRecord | null>(null);
  const [detailPayments, setDetailPayments] = useState<
    Array<{ id: string; amount: number; payment_method: string; notes?: string; created_by?: string; created_at: string }>
  >([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  const openDetailModal = async (credit: CreditRecord) => {
    setDetailTarget(credit);
    setDetailPayments([]);
    setLoadingPayments(true);
    try {
      const { data } = await supabase
        .from('credit_payments')
        .select('*')
        .eq('credit_id', credit.id)
        .order('created_at', { ascending: false });
      setDetailPayments((data || []) as any[]);
    } catch {
      setDetailPayments([]);
    } finally {
      setLoadingPayments(false);
    }
  };

  const currency = activeBusiness?.currency || 'BOB';
  const businessKind = normalizeBusinessKind(activeBusiness?.business_type);
  const isHardware = businessKind === 'hardware';

  const loadCredits = async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      let creditsQuery = supabase
        .from('credits')
        .select('*')
        .eq('business_id', activeBusiness.id);

      if (currentRole === 'cashier' && user?.id) {
        creditsQuery = creditsQuery.eq('user_id', user.id);
      }

      const [{ data, error }, { data: prodData }] = await Promise.all([
        creditsQuery.order('created_at', { ascending: false }),
        supabase
          .from('products')
          .select('id, name, sale_price, unit')
          .eq('business_id', activeBusiness.id)
          .eq('is_active', true)
          .order('name'),
      ]);
      if (error) throw error;
      setCredits((data || []) as CreditRecord[]);
      setProducts((prodData || []) as CreditCatalogProduct[]);
    } catch (err: any) {
      appNotify(err?.message || 'Error al cargar cuentas por cobrar', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCredits();
  }, [activeBusiness?.id]);

  const filteredCatalog = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 10);
  }, [products, productSearch]);

  const itemsTotal = useMemo(
    () => Number(selectedItems.reduce((s, i) => s + i.subtotal, 0).toFixed(2)),
    [selectedItems]
  );

  const effectiveTotal = selectedItems.length > 0 ? itemsTotal : Number(manualTotal) || 0;

  const addProductToCredit = (prod: CreditCatalogProduct) => {
    setSelectedItems((prev) => {
      const idx = prev.findIndex((i) => i.product_id === prod.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx].qty += 1;
        next[idx].subtotal = Number((next[idx].qty * next[idx].price).toFixed(2));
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
    setSelectedItems((prev) => [
      ...prev,
      { name: 'Producto / Ítem', unit: 'unidad', qty: 1, price: 0, subtotal: 0 },
    ]);
  };

  const updateItemField = (idx: number, field: 'name' | 'qty' | 'price', val: string) => {
    setSelectedItems((prev) => {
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

  const filteredCredits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return credits.filter((c) => {
      if (filterStatus !== 'all' && c.status !== filterStatus) return false;
      if (!q) return true;
      return (
        c.customer_name.toLowerCase().includes(q) ||
        (c.project_name || '').toLowerCase().includes(q) ||
        (c.notes || '').toLowerCase().includes(q) ||
        (c.customer_phone || '').toLowerCase().includes(q)
      );
    });
  }, [credits, searchTerm, filterStatus]);

  const totalPendingBalance = useMemo(
    () => credits.filter((c) => c.status !== 'paid').reduce((s, c) => s + Number(c.balance), 0),
    [credits]
  );

  const totalCollected = useMemo(
    () => credits.reduce((s, c) => s + Number(c.paid_amount), 0),
    [credits]
  );

  const handleCreateCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    const total = effectiveTotal;
    const paid = Math.min(total, Math.max(0, Number(initialPayment) || 0));
    const balance = Math.max(0, Number((total - paid).toFixed(2)));
    if (!customerName.trim() || total <= 0) {
      appNotify('Ingresa el cliente y selecciona productos (o un monto válido)', 'warning');
      return;
    }

    const itemsSummary = selectedItems
      .map((i) => `${i.qty}x ${i.name} (${formatCurrency(i.subtotal, currency)})`)
      .join(' · ');

    const combinedNotes = [itemsSummary ? `Productos: ${itemsSummary}` : '', notes.trim()]
      .filter(Boolean)
      .join(' | ');

    setSaving(true);
    try {
      const status: CreditRecord['status'] =
        balance <= 0 ? 'paid' : paid > 0 ? 'partial' : 'open';
      const { error } = await supabase.from('credits').insert({
        business_id: activeBusiness.id,
        user_id: user?.id || null,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim() || null,
        project_name: projectName.trim() || (itemsSummary ? itemsSummary.slice(0, 120) : null),
        total_amount: total,
        paid_amount: paid,
        balance,
        due_date: dueDate || null,
        status,
        notes: combinedNotes || null,
      });
      if (error) throw error;
      appNotify('Fiado registrado en la planilla', 'success', 'Cuentas por Cobrar');
      setIsNewOpen(false);
      setCustomerName('');
      setCustomerPhone('');
      setProjectName('');
      setSelectedItems([]);
      setManualTotal('');
      setInitialPayment('0');
      setDueDate('');
      setNotes('');
      loadCredits();
    } catch (err: any) {
      appNotify(err?.message || 'Error al registrar cuenta', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRegisterPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness || !payTarget) return;
    const amount = Number(payAmount) || 0;
    if (amount <= 0) {
      appNotify('Ingresa un monto de abono válido', 'warning');
      return;
    }
    setSaving(true);
    try {
      const applied = Math.min(amount, Number(payTarget.balance));
      const newPaid = Number((Number(payTarget.paid_amount) + applied).toFixed(2));
      const newBalance = Math.max(0, Number((Number(payTarget.total_amount) - newPaid).toFixed(2)));
      const newStatus: CreditRecord['status'] = newBalance <= 0 ? 'paid' : 'partial';

      const { error: payErr } = await supabase.from('credit_payments').insert({
        credit_id: payTarget.id,
        business_id: activeBusiness.id,
        amount: applied,
        payment_method: payMethod,
        notes: payNotes.trim() || null,
        created_by: profile?.full_name || user?.email || 'Usuario',
      });
      if (payErr) throw payErr;

      const { error: updErr } = await supabase
        .from('credits')
        .update({ paid_amount: newPaid, balance: newBalance, status: newStatus })
        .eq('id', payTarget.id);
      if (updErr) throw updErr;

      appNotify(
        newBalance <= 0 ? '¡Cuenta liquidada por completo!' : `Abono de ${formatCurrency(applied, currency)} registrado`,
        'success',
        'Abono Registrado'
      );
      setPayTarget(null);
      setPayAmount('');
      setPayNotes('');
      loadCredits();
    } catch (err: any) {
      appNotify(err?.message || 'Error al registrar abono', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deleteCredit = async (id: string) => {
    try {
      const { error } = await supabase.from('credits').delete().eq('id', id);
      if (error) throw error;
      setCredits((prev) => prev.filter((c) => c.id !== id));
      appNotify('Registro eliminado', 'success');
    } catch (err: any) {
      appNotify(err?.message || 'Error al eliminar', 'error');
    }
  };

  const sendWhatsAppReminder = (c: CreditRecord) => {
    const phone = (c.customer_phone || '').replace(/\D/g, '');
    const detail = c.notes || c.project_name || '';
    const msg = encodeURIComponent(
      `Hola ${c.customer_name}, te saludamos de *${activeBusiness?.name || 'Komerz'}*.\n` +
        `Detalle de tu cuenta:\n` +
        (detail ? `• ${detail}\n` : '') +
        `• Total: ${formatCurrency(c.total_amount, currency)}\n` +
        `• Abonado: ${formatCurrency(c.paid_amount, currency)}\n` +
        `• *Saldo pendiente: ${formatCurrency(c.balance, currency)}*` +
        (c.due_date ? `\n• Fecha límite: ${c.due_date}` : '') +
        `\n¡Muchas gracias!`
    );
    window.open(phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`, '_blank');
  };

  const printSheetPDF = (list: CreditRecord[], title = 'Planilla de Cuentas por Cobrar / Fiados') => {
    const win = window.open('', '_blank', 'width=960,height=800');
    if (!win) {
      appNotify('Permite ventanas emergentes para imprimir la planilla', 'warning');
      return;
    }
    const rows = list
      .map(
        (c, i) => `
      <tr>
        <td style="padding:8px;border:1px solid #cbd5e1;text-align:center;">${i + 1}</td>
        <td style="padding:8px;border:1px solid #cbd5e1;"><strong>${c.customer_name}</strong><br/><span style="font-size:11px;color:#64748b;">${c.customer_phone || ''}</span></td>
        <td style="padding:8px;border:1px solid #cbd5e1;font-size:12px;">${c.notes || c.project_name || '-'}</td>
        <td style="padding:8px;border:1px solid #cbd5e1;text-align:right;">${formatCurrency(c.total_amount, currency)}</td>
        <td style="padding:8px;border:1px solid #cbd5e1;text-align:right;color:#059669;">${formatCurrency(c.paid_amount, currency)}</td>
        <td style="padding:8px;border:1px solid #cbd5e1;text-align:right;font-weight:700;color:#e11d48;">${formatCurrency(c.balance, currency)}</td>
        <td style="padding:8px;border:1px solid #cbd5e1;text-align:center;font-size:11px;">${STATUS_MAP[c.status].label}</td>
      </tr>`
      )
      .join('');

    const sumBalance = list.reduce((s, c) => s + Number(c.balance), 0);
    win.document.write(`
      <html>
        <head><title>${title}</title></head>
        <body style="font-family:Arial,sans-serif;padding:24px;color:#0f172a;">
          <h2 style="margin:0;">${activeBusiness?.name || 'Komerz POS'} — ${title}</h2>
          <p style="font-size:12px;color:#64748b;margin:4px 0 16px;">Emitido: ${new Date().toLocaleString('es-BO')}</p>
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead>
              <tr style="background:#0f172a;color:#fff;">
                <th style="padding:8px;border:1px solid #0f172a;">#</th>
                <th style="padding:8px;border:1px solid #0f172a;text-align:left;">Cliente</th>
                <th style="padding:8px;border:1px solid #0f172a;text-align:left;">Productos Fiados / Detalle</th>
                <th style="padding:8px;border:1px solid #0f172a;text-align:right;">Total</th>
                <th style="padding:8px;border:1px solid #0f172a;text-align:right;">Abonado</th>
                <th style="padding:8px;border:1px solid #0f172a;text-align:right;">Saldo</th>
                <th style="padding:8px;border:1px solid #0f172a;">Estado</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div style="margin-top:16px;text-align:right;font-size:16px;font-weight:900;">
            SALDO TOTAL POR COBRAR: ${formatCurrency(sumBalance, currency)}
          </div>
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
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/20">
              <FileSpreadsheet className="w-6 h-6" />
            </span>
            Planilla de Fiados y Cuentas por Cobrar
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Selecciona los productos fiados, calcula automáticamente la deuda y controla los abonos en una planilla ordenada.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {filteredCredits.length > 0 && (
            <Button
              variant="outline"
              onClick={() => printSheetPDF(filteredCredits)}
              className="border-slate-300 text-slate-700"
            >
              <Printer className="w-4 h-4 mr-2" /> Imprimir Planilla
            </Button>
          )}
          <Button onClick={() => setIsNewOpen(true)} className="bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/20">
            <Plus className="w-4 h-4 mr-2" /> Registrar Fiado / Crédito
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="p-4 border-l-4 border-rose-500">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Saldo por Cobrar</span>
          <p className="text-2xl font-black text-rose-600 mt-1">{formatCurrency(totalPendingBalance, currency)}</p>
        </Card>
        <Card className="p-4 border-l-4 border-emerald-500">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Total Cobrado</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{formatCurrency(totalCollected, currency)}</p>
        </Card>
        <Card className="p-4 border-l-4 border-amber-500">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Cuentas Activas</span>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {credits.filter((c) => c.status !== 'paid').length}
          </p>
        </Card>
        <Card className="p-4 border-l-4 border-sky-500">
          <span className="text-[11px] font-bold text-slate-500 uppercase">Cuentas Saldadas</span>
          <p className="text-2xl font-black text-sky-700 mt-1">
            {credits.filter((c) => c.status === 'paid').length}
          </p>
        </Card>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isHardware ? 'Buscar cliente, obra, producto o teléfono...' : 'Buscar cliente, producto o teléfono...'}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'open', 'partial', 'paid'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filterStatus === st ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'all' ? 'Todos' : STATUS_MAP[st].label}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-slate-400">Cargando planilla...</Card>
      ) : filteredCredits.length === 0 ? (
        <Card className="p-10 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-700">Sin cuentas pendientes</p>
          <p className="text-xs text-slate-400 mt-1">Registra un fiado seleccionando los productos que lleva tu cliente.</p>
        </Card>
      ) : (
        <Card className="overflow-hidden border border-slate-200 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white text-[11px] uppercase tracking-wider">
                  <th className="py-3.5 px-4 font-bold">Cliente / Fecha</th>
                  <th className="py-3.5 px-4 font-bold">Productos Fiados / Referencia</th>
                  <th className="py-3.5 px-4 font-bold text-right">Total</th>
                  <th className="py-3.5 px-4 font-bold text-right">Abonado</th>
                  <th className="py-3.5 px-4 font-bold text-right">Saldo</th>
                  <th className="py-3.5 px-4 font-bold text-center">Estado</th>
                  <th className="py-3.5 px-4 font-bold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredCredits.map((c, idx) => (
                  <tr
                    key={c.id}
                    className={`transition-colors hover:bg-amber-50/40 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}
                  >
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-extrabold text-slate-900">{c.customer_name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {c.customer_phone || 'Sin teléfono'}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Reg: {new Date(c.created_at).toLocaleDateString('es-BO')}
                        {c.due_date ? ` · Vence: ${c.due_date}` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-middle max-w-[240px]">
                      <button
                        type="button"
                        onClick={() => openDetailModal(c)}
                        className="w-full text-left group flex items-center justify-between gap-2 rounded-xl bg-slate-100/80 hover:bg-amber-50 border border-slate-200/80 hover:border-amber-300 px-3 py-2 transition-colors cursor-pointer"
                        title="Ver detalle completo de productos fiados y abonos"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-800 truncate">
                            {c.project_name || 'Detalle del fiado'}
                          </div>
                          {c.notes && (
                            <div className="text-[11px] text-slate-500 truncate">
                              {c.notes}
                            </div>
                          )}
                        </div>
                        <span className="shrink-0 p-1 rounded-lg bg-white text-amber-700 border border-slate-200 group-hover:border-amber-300 shadow-2xs">
                          <Eye className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    </td>

                    <td className="py-3.5 px-4 align-middle text-right font-bold text-slate-800 whitespace-nowrap">
                      {formatCurrency(c.total_amount, currency)}
                    </td>
                    <td className="py-3.5 px-4 align-middle text-right font-bold text-emerald-600 whitespace-nowrap">
                      {formatCurrency(c.paid_amount, currency)}
                    </td>
                    <td className="py-3.5 px-4 align-middle text-right font-black text-rose-600 whitespace-nowrap">
                      {formatCurrency(c.balance, currency)}
                    </td>

                    <td className="py-3.5 px-4 align-middle text-center whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap ${STATUS_MAP[c.status].cls}`}>
                        {STATUS_MAP[c.status].label}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 align-middle">
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          onClick={() => openDetailModal(c)}
                          className="p-1.5 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-800"
                          title="Ver detalle de productos y abonos"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {c.status !== 'paid' ? (
                          <>
                            <button
                              onClick={() => sendWhatsAppReminder(c)}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1"
                              title="Enviar detalle de deuda por WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                            </button>
                            <button
                              onClick={() => {
                                setPayTarget(c);
                                setPayAmount(String(c.balance));
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1 shadow-sm"
                            >
                              <DollarSign className="w-3.5 h-3.5" /> Abonar
                            </button>
                          </>
                        ) : (
                          <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 px-2">
                            <CheckCircle2 className="w-4 h-4" /> Saldado
                          </span>
                        )}
                        <button
                          onClick={() => printSheetPDF([c], `Estado de Cuenta — ${c.customer_name}`)}
                          className="p-1.5 rounded-xl text-slate-600 hover:bg-slate-200/70"
                          title="Imprimir comprobante"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteCredit(c.id)}
                          className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal isOpen={isNewOpen} onClose={() => setIsNewOpen(false)} title="Registrar Fiado / Cuenta por Cobrar">
        <form onSubmit={handleCreateCredit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Cliente *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ej. Juan Pérez"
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
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isHardware ? 'Obra / Proyecto (Opcional)' : 'Referencia / Nota rápida (Opcional)'}
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder={isHardware ? 'Ej. Obra Edificio Norte' : 'Ej. Fiado semanal / Cuenta familiar'}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="border border-amber-200 rounded-xl p-3 bg-amber-50/50 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-amber-600" /> Productos que se está fiando
              </span>
              <button
                type="button"
                onClick={addManualItem}
                className="text-xs font-bold text-amber-700 hover:underline"
              >
                + Ítem manual
              </button>
            </div>
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Buscar producto de tu inventario para agregar..."
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
            />
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {filteredCatalog.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addProductToCredit(p)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-500 text-xs font-semibold text-slate-700 transition-colors"
                >
                  + {p.name} ({formatCurrency(p.sale_price, currency)})
                </button>
              ))}
            </div>

            {selectedItems.length > 0 && (
              <div className="space-y-1.5 max-h-44 overflow-y-auto pt-1">
                {selectedItems.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center bg-white border border-slate-200 rounded-lg p-1.5">
                    <input
                      type="text"
                      value={it.name}
                      onChange={(e) => updateItemField(idx, 'name', e.target.value)}
                      className="col-span-5 text-xs font-semibold border border-slate-200 rounded-md px-2 py-1"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={it.qty}
                      onChange={(e) => updateItemField(idx, 'qty', e.target.value)}
                      className="col-span-2 text-xs text-center border border-slate-200 rounded-md px-1 py-1"
                      title="Cantidad"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={it.price}
                      onChange={(e) => updateItemField(idx, 'price', e.target.value)}
                      className="col-span-3 text-xs text-right border border-slate-200 rounded-md px-2 py-1"
                      title="Precio Unitario"
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-2 text-rose-500 hover:text-rose-700 flex justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Monto Total ({currency}) *
              </label>
              {selectedItems.length > 0 ? (
                <div className="w-full px-3 py-2 text-sm font-black bg-amber-50 border border-amber-300 text-amber-950 rounded-xl">
                  {formatCurrency(effectiveTotal, currency)} (calculado de productos)
                </div>
              ) : (
                <input
                  type="number"
                  step="0.01"
                  required
                  value={manualTotal}
                  onChange={(e) => setManualTotal(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl font-bold"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Adelanto / Abono Inicial</label>
              <input
                type="number"
                step="0.01"
                value={initialPayment}
                onChange={(e) => setInitialPayment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fecha Límite de Pago</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Observaciones adicionales</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Paga fin de semana"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsNewOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="bg-amber-600 hover:bg-amber-700 text-white">
              {saving ? 'Guardando...' : 'Guardar en Planilla'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!payTarget} onClose={() => setPayTarget(null)} title={`Registrar Abono — ${payTarget?.customer_name || ''}`}>
        <form onSubmit={handleRegisterPayment} className="space-y-4">
          {payTarget && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm">
              Saldo actual pendiente: <strong>{formatCurrency(payTarget.balance, currency)}</strong>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Monto del Abono ({currency}) *</label>
            <input
              type="number"
              step="0.01"
              required
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Método de Pago</label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            >
              <option value="cash">Efectivo</option>
              <option value="transfer">QR / Transferencia</option>
              <option value="card">Tarjeta</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nota (Opcional)</label>
            <input
              type="text"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              placeholder="Ej. Abono parcial quincena"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPayTarget(null)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {saving ? 'Registrando...' : 'Confirmar Abono'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!detailTarget}
        onClose={() => setDetailTarget(null)}
        title={`Detalle de Fiado — ${detailTarget?.customer_name || ''}`}
      >
        {detailTarget && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div>
                <div className="text-sm font-extrabold text-slate-900">{detailTarget.customer_name}</div>
                <div className="text-xs text-slate-500">
                  {detailTarget.customer_phone || 'Sin teléfono'} · Registrado:{' '}
                  {new Date(detailTarget.created_at).toLocaleDateString('es-BO')}
                  {detailTarget.due_date ? ` · Vence: ${detailTarget.due_date}` : ''}
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${STATUS_MAP[detailTarget.status].cls}`}>
                {STATUS_MAP[detailTarget.status].label}
              </span>
            </div>

            {detailTarget.project_name && (
              <div>
                <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                  {isHardware ? 'Obra / Referencia' : 'Referencia'}
                </span>
                <p className="text-sm font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {detailTarget.project_name}
                </p>
              </div>
            )}

            <div>
              <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Productos Fiados y Notas
              </span>
              <div className="text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-3 leading-relaxed whitespace-pre-wrap">
                {detailTarget.notes || 'Sin detalle adicional registrado.'}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-slate-900 text-white rounded-xl p-3 text-center">
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Total</span>
                <span className="text-sm font-bold">{formatCurrency(detailTarget.total_amount, currency)}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Abonado</span>
                <span className="text-sm font-bold text-emerald-400">{formatCurrency(detailTarget.paid_amount, currency)}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-slate-400 block">Saldo</span>
                <span className="text-sm font-black text-rose-400">{formatCurrency(detailTarget.balance, currency)}</span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1.5">
                Historial de Abonos
              </span>
              {loadingPayments ? (
                <p className="text-xs text-slate-400">Cargando abonos...</p>
              ) : detailPayments.length === 0 ? (
                <p className="text-xs text-slate-400 italic">Aún no se han registrado abonos para esta cuenta.</p>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {detailPayments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between text-xs bg-emerald-50/60 border border-emerald-100 rounded-lg px-3 py-2"
                    >
                      <div>
                        <span className="font-bold text-emerald-800">{formatCurrency(p.amount, currency)}</span>
                        <span className="text-slate-500 ml-2">
                          ({p.payment_method === 'cash' ? 'Efectivo' : p.payment_method === 'transfer' ? 'QR / Transf.' : 'Tarjeta'})
                        </span>
                        {p.notes && <span className="text-slate-500 ml-1">· {p.notes}</span>}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(p.created_at).toLocaleDateString('es-BO')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => printSheetPDF([detailTarget], `Estado de Cuenta — ${detailTarget.customer_name}`)}
              >
                <Printer className="w-4 h-4 mr-1.5" /> Imprimir
              </Button>
              {detailTarget.status !== 'paid' && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => sendWhatsAppReminder(detailTarget)}
                    className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                  >
                    <MessageCircle className="w-4 h-4 mr-1.5" /> WhatsApp
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      const target = detailTarget;
                      setDetailTarget(null);
                      setPayTarget(target);
                      setPayAmount(String(target.balance));
                    }}
                    className="bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    <DollarSign className="w-4 h-4 mr-1.5" /> Registrar Abono
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
