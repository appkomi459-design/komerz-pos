import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  TrendingDown,
  Plus,
  Search,
  DollarSign,
  Calendar,
  Tag,
  FileText,
  Trash2,
  Check,
  X,
  AlertTriangle,
  Wallet,
  Building,
  User,
  Zap,
  Home,
  Users,
  ShoppingBag,
  Sparkles,
  Truck,
  Receipt,
  Filter,
  Eye,
  Printer,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { recordTrashItem } from '@/utils/trash';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/utils/formatters';
import { appNotify } from '@/utils/appNotify';
import type { Expense, CashSession } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';

// Categorías predefinidas comunes para retail/minimarket/carnicería
const PRESET_CATEGORIES = [
  { id: 'Servicios Básicos', label: 'Servicios (Luz, Agua, Gas, Internet)', icon: Zap, color: 'amber' },
  { id: 'Alquiler / Renta', label: 'Alquiler del Local Comercial', icon: Home, color: 'blue' },
  { id: 'Sueldos / Adelantos', label: 'Sueldos, Jornales y Adelantos', icon: Users, color: 'emerald' },
  { id: 'Insumos y Empaques', label: 'Bolsas, Papel Film, Empaques', icon: ShoppingBag, color: 'purple' },
  { id: 'Limpieza y Mantenimiento', label: 'Limpieza y Reparaciones', icon: Sparkles, color: 'teal' },
  { id: 'Transporte y Fletes', label: 'Fletes, Gasolina y Taxi', icon: Truck, color: 'indigo' },
  { id: 'Impuestos y Trámites', label: 'Patentes, Impuestos y Contador', icon: Receipt, color: 'rose' },
  { id: 'Otros Gastos', label: 'Otros Gastos Menores', icon: Tag, color: 'gray' },
];

const getLocalDateStr = (d: Date = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getRelativeDateStr = (daysAgo: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateStr(d);
};

export const ExpensesPage: React.FC = () => {
  const { activeBusiness } = useBusiness();
  const { profile } = useAuth();
  const { t } = useLanguage();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState<'today' | 'yesterday' | 'days_ago' | 'month' | 'custom' | 'all'>('month');
  const [daysAgo, setDaysAgo] = useState<number>(2);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');

  // Cajas abiertas para sincronizar gastos de Caja Chica
  const [openCashSessions, setOpenCashSessions] = useState<CashSession[]>([]);
  const [selectedCashSessionId, setSelectedCashSessionId] = useState<string>('');

  // Modal Detalle de Gasto
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  // Modal Registrar Gasto
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Formulario de Gasto
  const [category, setCategory] = useState(PRESET_CATEGORIES[0].id);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentSource, setPaymentSource] = useState<'cash_register' | 'bank_account' | 'owner_funds'>('cash_register');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [paidTo, setPaidTo] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => getLocalDateStr());

  // Modal Confirmar Eliminar
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);

  /* ─────────────────────────── Carga de datos ─────────────────────────── */
  const fetchExpenses = useCallback(async () => {
    if (!activeBusiness?.id) return;
    try {
      setLoading(true);
      const [expRes, sessRes] = await Promise.all([
        supabase
          .from('expenses')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .order('expense_date', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase
          .from('cash_sessions')
          .select('*')
          .eq('business_id', activeBusiness.id)
          .eq('status', 'open')
          .order('opened_at', { ascending: false }),
      ]);

      if (expRes.error) throw expRes.error;
      setExpenses((expRes.data || []) as Expense[]);

      const openList = (sessRes.data || []) as CashSession[];
      setOpenCashSessions(openList);

      let savedSessionId = '';
      try {
        savedSessionId = localStorage.getItem(`komerz_cash_session_${activeBusiness.id}`) || '';
      } catch {}

      const preferred =
        openList.find((s) => s.user_id === profile?.id)?.id ||
        openList.find((s) => s.id === savedSessionId)?.id ||
        openList[0]?.id ||
        '';
      setSelectedCashSessionId((prev) =>
        prev && openList.some((s) => s.id === prev) ? prev : preferred
      );
    } catch (err) {
      console.error('Error al cargar gastos:', err);
    } finally {
      setLoading(false);
    }
  }, [activeBusiness?.id, profile?.id]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  /* ─────────────────── Guardar Gasto y Sincronizar con Caja ───────────── */
  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness?.id) return;

    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      setError('Ingresa un monto válido mayor a 0.');
      return;
    }
    if (!description.trim()) {
      setError('Escribe una breve descripción del gasto.');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      // 1. Insertar el gasto
      const { data: newExpense, error: expError } = await supabase
        .from('expenses')
        .insert({
          business_id: activeBusiness.id,
          user_id: profile?.id || null,
          category,
          description: description.trim(),
          amount: numAmount,
          payment_source: paymentSource,
          receipt_number: receiptNumber.trim() || null,
          paid_to: paidTo.trim() || null,
          expense_date: expenseDate,
        })
        .select()
        .single();

      if (expError) throw expError;

      // 2. Si se pagó con la caja del día, sincronizar con un movimiento de caja
      let syncedCashName: string | null = null;
      if (paymentSource === 'cash_register') {
        const targetSession =
          openCashSessions.find((s) => s.id === selectedCashSessionId) ||
          openCashSessions.find((s) => s.user_id === profile?.id) ||
          openCashSessions[0] ||
          null;

        if (targetSession) {
          const detailParts = [
            `Gasto: ${description.trim()} (${category})`,
            paidTo.trim() ? `Pagado a: ${paidTo.trim()}` : '',
            receiptNumber.trim() ? `Recibo: ${receiptNumber.trim()}` : '',
          ].filter(Boolean);

          const { error: movErr } = await supabase.from('cash_movements').insert({
            business_id: activeBusiness.id,
            session_id: targetSession.id,
            type: 'expense',
            amount: numAmount,
            description: detailParts.join(' · '),
            created_by: profile?.full_name || profile?.email || 'Sistema',
          });
          if (!movErr) {
            syncedCashName = targetSession.opened_by || 'Caja';
          }
        }
      }

      setIsModalOpen(false);
      resetForm();
      appNotify(
        syncedCashName
          ? `Gasto guardado y descontado como Salida en la caja de ${syncedCashName}.`
          : 'Gasto registrado correctamente.',
        'success',
        'Gasto guardado'
      );
      await fetchExpenses();
    } catch (err: any) {
      console.error('Error al guardar gasto:', err);
      setError(err?.message || 'Error al guardar el gasto.');
    } finally {
      setSaving(false);
    }
  };

  /* ─────────────────── Eliminar Gasto ─────────────────────────────────── */
  const handleDeleteExpense = async () => {
    if (!expenseToDelete) return;
    try {
      setDeleting(true);
      const { error: delErr } = await supabase
        .from('expenses')
        .delete()
        .eq('id', expenseToDelete.id);

      if (delErr) throw delErr;

      if (activeBusiness) {
        await recordTrashItem({
          businessId: activeBusiness.id,
          itemType: 'expense',
          itemId: expenseToDelete.id,
          title: expenseToDelete.description || expenseToDelete.category || 'Gasto',
          subtitle: `Monto: ${expenseToDelete.amount} · Categoría: ${expenseToDelete.category}`,
          payload: expenseToDelete as unknown as Record<string, any>,
        });
      }

      setExpenseToDelete(null);
      await fetchExpenses();
    } catch (err: any) {
      alert(err.message || 'Error al eliminar el gasto.');
    } finally {
      setDeleting(false);
    }
  };

  const resetForm = () => {
    setCategory(PRESET_CATEGORIES[0].id);
    setDescription('');
    setAmount('');
    setPaymentSource('cash_register');
    setReceiptNumber('');
    setPaidTo('');
    setExpenseDate(new Date().toISOString().split('T')[0]);
    setError(null);
  };

  /* ─────────────────── Métricas Calculadas ────────────────────────────── */
  const metrics = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const todayStr = now.toISOString().split('T')[0];

    const thisMonthExpenses = expenses.filter((e) => {
      const d = new Date(e.expense_date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const todayExpenses = expenses.filter((e) => e.expense_date === todayStr);

    const totalMonth = thisMonthExpenses.reduce((acc, e) => acc + Number(e.amount), 0);
    const totalToday = todayExpenses.reduce((acc, e) => acc + Number(e.amount), 0);

    const cashExpenses = thisMonthExpenses
      .filter((e) => e.payment_source === 'cash_register')
      .reduce((acc, e) => acc + Number(e.amount), 0);

    // Mayor rubro
    const catTotals: Record<string, number> = {};
    thisMonthExpenses.forEach((e) => {
      catTotals[e.category] = (catTotals[e.category] || 0) + Number(e.amount);
    });

    let topCatName = 'Sin gastos';
    let topCatAmount = 0;
    Object.entries(catTotals).forEach(([cat, val]) => {
      if (val > topCatAmount) {
        topCatAmount = val;
        topCatName = cat;
      }
    });

    return {
      totalMonth,
      totalToday,
      cashExpenses,
      topCatName,
      topCatAmount,
      countMonth: thisMonthExpenses.length,
    };
  }, [expenses]);

  /* ─────────────────── Filtrado de Gastos ─────────────────────────────── */
  const filteredExpenses = useMemo(() => {
    const todayStr = getLocalDateStr();
    const yesterdayStr = getRelativeDateStr(1);
    const daysAgoStr = getRelativeDateStr(daysAgo);
    const currentMonthPrefix = todayStr.slice(0, 7);

    return expenses.filter((e) => {
      const matchesSearch =
        e.description.toLowerCase().includes(search.toLowerCase()) ||
        (e.receipt_number && e.receipt_number.toLowerCase().includes(search.toLowerCase())) ||
        (e.paid_to && e.paid_to.toLowerCase().includes(search.toLowerCase()));

      const matchesCat = categoryFilter === 'all' || e.category === categoryFilter;
      const matchesSource = sourceFilter === 'all' || e.payment_source === sourceFilter;

      let matchesPeriod = true;
      if (periodFilter === 'today') {
        matchesPeriod = e.expense_date === todayStr;
      } else if (periodFilter === 'yesterday') {
        matchesPeriod = e.expense_date === yesterdayStr;
      } else if (periodFilter === 'days_ago') {
        matchesPeriod = e.expense_date === daysAgoStr;
      } else if (periodFilter === 'month') {
        matchesPeriod = (e.expense_date || '').slice(0, 7) === currentMonthPrefix;
      } else if (periodFilter === 'custom') {
        if (dateFrom && e.expense_date < dateFrom) matchesPeriod = false;
        if (dateTo && e.expense_date > dateTo) matchesPeriod = false;
      }

      return matchesSearch && matchesCat && matchesSource && matchesPeriod;
    });
  }, [expenses, search, categoryFilter, sourceFilter, periodFilter, daysAgo, dateFrom, dateTo]);

  const getSourceLabel = (src: string) =>
    src === 'cash_register' ? 'Caja Chica (Efectivo)' : src === 'bank_account' ? 'Banco / Transferencia' : 'Fondos del Propietario';

  const getPeriodLabel = () => {
    const fmtStr = (s: string) => {
      const [y, m, d] = s.split('-');
      return `${d}/${m}/${y}`;
    };
    if (periodFilter === 'today') return `Hoy (${fmtStr(getLocalDateStr())})`;
    if (periodFilter === 'yesterday') return `Ayer (${fmtStr(getRelativeDateStr(1))})`;
    if (periodFilter === 'days_ago') return `Hace ${daysAgo} ${daysAgo === 1 ? 'día' : 'días'} (${fmtStr(getRelativeDateStr(daysAgo))})`;
    if (periodFilter === 'month') return `Este mes (${new Date().toLocaleDateString('es-BO', { month: 'long', year: 'numeric' })})`;
    if (periodFilter === 'custom') {
      if (dateFrom && dateTo) return `Del ${fmtStr(dateFrom)} al ${fmtStr(dateTo)}`;
      if (dateFrom) return `Desde ${fmtStr(dateFrom)}`;
      if (dateTo) return `Hasta ${fmtStr(dateTo)}`;
      return 'Rango de fechas';
    }
    return 'Todos los gastos';
  };

  const escapeHtml = (str: string) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  /* ─── Imprimir PDF de TODOS los gastos filtrados (botón de arriba) ─── */
  const handlePrintExpensesReportPDF = () => {
    const totalFiltered = filteredExpenses.reduce((acc, e) => acc + Number(e.amount || 0), 0);
    const totalCashReg = filteredExpenses.filter((e) => e.payment_source === 'cash_register').reduce((a, e) => a + Number(e.amount || 0), 0);
    const totalBank = filteredExpenses.filter((e) => e.payment_source === 'bank_account').reduce((a, e) => a + Number(e.amount || 0), 0);
    const totalOwner = filteredExpenses.filter((e) => e.payment_source === 'owner_funds').reduce((a, e) => a + Number(e.amount || 0), 0);

    const rowsHtml =
      filteredExpenses.length === 0
        ? `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:18px;">No hay gastos registrados en el período seleccionado.</td></tr>`
        : filteredExpenses
            .map((exp, idx) => `
              <tr>
                <td style="color:#64748b;">${idx + 1}</td>
                <td style="font-family:monospace;white-space:nowrap;">${escapeHtml(exp.expense_date)}</td>
                <td><span class="cat-badge">${escapeHtml(exp.category)}</span></td>
                <td style="font-weight:700;">${escapeHtml(exp.description)}</td>
                <td>${escapeHtml(exp.paid_to || '—')}${exp.receipt_number ? `<br/><span style="font-size:9px;color:#64748b;font-family:monospace;">Rec: ${escapeHtml(exp.receipt_number)}</span>` : ''}</td>
                <td>${escapeHtml(getSourceLabel(exp.payment_source))}</td>
                <td class="num bold text-rose">− Bs ${Number(exp.amount).toFixed(2)}</td>
              </tr>
            `)
            .join('');

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Reporte_Gastos_${escapeHtml((activeBusiness?.name || 'Komerz').replace(/\s+/g, '_'))}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; color: #0f172a; margin: 0; font-size: 11px; line-height: 1.45; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e11d48; padding-bottom: 12px; margin-bottom: 16px; }
    .brand h1 { margin: 0; font-size: 20px; font-weight: 800; color: #881337; }
    .brand p { margin: 3px 0 0; color: #475569; font-size: 11px; font-weight: 600; }
    .meta { text-align: right; font-size: 10.5px; color: #334155; }
    .pill { display: inline-block; background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; font-weight: 800; font-size: 10px; padding: 3px 8px; border-radius: 6px; margin-bottom: 4px; text-transform: uppercase; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; background: #fff; }
    .kpi.rose { background: #fff1f2; border-color: #fecdd3; }
    .kpi label { display: block; font-size: 9px; text-transform: uppercase; font-weight: 700; color: #64748b; margin-bottom: 4px; }
    .kpi .val { font-size: 14px; font-weight: 800; font-family: monospace; color: #0f172a; }
    .kpi.rose .val { color: #be123c; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    th { background: #f1f5f9; color: #475569; font-size: 9px; text-transform: uppercase; font-weight: 800; text-align: left; padding: 7px 8px; border-bottom: 1px solid #cbd5e1; }
    td { padding: 6px 8px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
    .num { text-align: right; font-family: monospace; white-space: nowrap; }
    .bold { font-weight: 800; }
    .text-rose { color: #be123c; }
    .cat-badge { display: inline-block; background: #fff1f2; color: #9f1239; border: 1px solid #fecdd3; padding: 2px 6px; border-radius: 4px; font-size: 8.5px; font-weight: 800; white-space: nowrap; }
    .footer-note { margin-top: 18px; text-align: center; font-size: 9.5px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <h1>${escapeHtml(activeBusiness?.name || 'Mi Negocio')}</h1>
      <p>Control de Egresos y Gastos Operativos</p>
    </div>
    <div class="meta">
      <div class="pill">Reporte de Gastos (PDF)</div>
      <div><strong>Período:</strong> ${escapeHtml(getPeriodLabel())}</div>
      ${categoryFilter !== 'all' ? `<div><strong>Categoría:</strong> ${escapeHtml(categoryFilter)}</div>` : ''}
      ${sourceFilter !== 'all' ? `<div><strong>Origen:</strong> ${escapeHtml(getSourceLabel(sourceFilter))}</div>` : ''}
      <div><strong>Impreso:</strong> ${new Date().toLocaleDateString('es-BO')} ${new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi rose">
      <label>Total Gastado (${filteredExpenses.length})</label>
      <div class="val">Bs ${totalFiltered.toFixed(2)}</div>
    </div>
    <div class="kpi">
      <label>Caja Chica</label>
      <div class="val">Bs ${totalCashReg.toFixed(2)}</div>
    </div>
    <div class="kpi">
      <label>Banco / QR</label>
      <div class="val">Bs ${totalBank.toFixed(2)}</div>
    </div>
    <div class="kpi">
      <label>Fondos Propios</label>
      <div class="val">Bs ${totalOwner.toFixed(2)}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:26px;">#</th>
        <th style="width:76px;">Fecha</th>
        <th style="width:120px;">Categoría</th>
        <th>Descripción</th>
        <th style="width:120px;">Pagado a / Recibo</th>
        <th style="width:110px;">Origen</th>
        <th style="width:90px;text-align:right;">Monto</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
    ${filteredExpenses.length > 0 ? `
    <tfoot>
      <tr style="background:#fff1f2;font-weight:800;">
        <td colspan="6" style="text-align:right;padding:8px;color:#881337;">TOTAL GASTADO EN EL PERÍODO (${filteredExpenses.length} registros):</td>
        <td class="num text-rose" style="padding:8px;font-size:12px;">− Bs ${totalFiltered.toFixed(2)}</td>
      </tr>
    </tfoot>` : ''}
  </table>

  <div class="footer-note">Documento generado por Komerz POS · Puedes guardarlo como PDF desde el diálogo de impresión</div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=950,height=780');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => { win.print(); }, 250);
    }
  };

  /* ─── Imprimir PDF de UN SOLO Gasto seleccionado (desde detalle) ─── */
  const handlePrintSingleExpensePDF = (exp: Expense) => {
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Comprobante_Gasto_${escapeHtml(exp.expense_date)}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; color: #0f172a; margin: 0; font-size: 12px; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .card { border: 1.5px solid #e2e8f0; border-radius: 14px; overflow: hidden; max-width: 680px; margin: 0 auto; }
    .top { background: linear-gradient(135deg, #e11d48, #be123c); color: #fff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center; }
    .top h1 { margin: 0; font-size: 18px; font-weight: 800; }
    .top p { margin: 2px 0 0; font-size: 11px; opacity: 0.9; }
    .badge { background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.4); padding: 4px 10px; border-radius: 8px; font-size: 10px; font-weight: 800; text-transform: uppercase; }
    .body { padding: 20px 22px; }
    .amount-box { background: #fff1f2; border: 1px solid #fecdd3; border-radius: 12px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
    .amount-box label { font-size: 10px; text-transform: uppercase; font-weight: 800; color: #9f1239; letter-spacing: 0.5px; }
    .amount-box .val { font-size: 22px; font-weight: 900; font-family: monospace; color: #be123c; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .field { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; }
    .field.full { grid-column: 1 / -1; }
    .field label { display: block; font-size: 9.5px; text-transform: uppercase; font-weight: 800; color: #64748b; margin-bottom: 3px; }
    .field span { font-weight: 700; color: #0f172a; font-size: 12px; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 42px; padding-top: 10px; }
    .sig { border-top: 1px solid #94a3b8; text-align: center; padding-top: 6px; font-size: 10.5px; color: #475569; font-weight: 600; }
    .foot { margin-top: 20px; text-align: center; font-size: 9.5px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="card">
    <div class="top">
      <div>
        <h1>${escapeHtml(activeBusiness?.name || 'Mi Negocio')}</h1>
        <p>Comprobante de Gasto Operativo</p>
      </div>
      <div class="badge">Comprobante PDF</div>
    </div>
    <div class="body">
      <div class="amount-box">
        <div>
          <label>Monto Total del Egreso</label>
          <div style="font-size:11px;color:#475569;font-weight:600;margin-top:2px;">Fecha: ${escapeHtml(exp.expense_date)}</div>
        </div>
        <div class="val">− Bs ${Number(exp.amount).toFixed(2)}</div>
      </div>
      <div class="grid">
        <div class="field">
          <label>Categoría</label>
          <span>${escapeHtml(exp.category)}</span>
        </div>
        <div class="field">
          <label>Origen del Dinero</label>
          <span>${escapeHtml(getSourceLabel(exp.payment_source))}</span>
        </div>
        <div class="field full">
          <label>Concepto / Descripción</label>
          <span>${escapeHtml(exp.description)}</span>
        </div>
        <div class="field">
          <label>Pagado A / Proveedor</label>
          <span>${escapeHtml(exp.paid_to || 'No especificado')}</span>
        </div>
        <div class="field">
          <label>N° de Recibo / Factura</label>
          <span>${escapeHtml(exp.receipt_number || 'Sin recibo')}</span>
        </div>
        <div class="field full">
          <label>Fecha y Hora de Registro</label>
          <span>${escapeHtml(formatDate(exp.created_at))}</span>
        </div>
      </div>
      <div class="sigs">
        <div class="sig">Entregado / Autorizado por</div>
        <div class="sig">Recibido por (${escapeHtml(exp.paid_to || 'Proveedor')})</div>
      </div>
      <div class="foot">Generado por Komerz POS · ${new Date().toLocaleDateString('es-BO')} ${new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}</div>
    </div>
  </div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=800,height=720');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => { win.print(); }, 250);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ======================================================== */}
      {/* CABECERA PRINCIPAL CON ESTILO CORPORATIVO                */}
      {/* ======================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-600 to-rose-700 flex items-center justify-center text-white shadow-lg shadow-rose-600/20">
            <TrendingDown className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-100 tracking-tight">
              {t('expenses.title', 'Gastos')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
              {t('expenses.subtitle', 'Control de egresos y gastos operativos')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handlePrintExpensesReportPDF}
            className="px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-black flex items-center gap-2 cursor-pointer transition-all shadow-xs"
            title="Imprimir o guardar en PDF los gastos del período seleccionado"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir PDF</span>
          </button>

          <Button
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="bg-gradient-to-r from-rose-600 via-rose-700 to-rose-800 hover:from-rose-700 hover:to-rose-800 text-white shadow-md shadow-rose-600/20 rounded-xl px-4 py-2.5 text-xs font-black flex items-center gap-2 cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>{t('expenses.new', 'Nuevo Gasto')}</span>
          </Button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TARJETAS DE MÉTRICAS / KPIS (VIBRANTES CON GRADIENTES)  */}
      {/* ======================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* 1. TOTAL DEL MES (Rojo Carmesí) */}
        <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-[#eb3349] to-[#f45c43] text-white shadow-xl shadow-rose-500/25 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-rose-500/30">
          <div className="flex items-start justify-between mb-4">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
              <DollarSign className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-black/15 text-white/90 px-2.5 py-0.5 rounded-full">
              Mes
            </span>
          </div>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none">
            <svg width="88" height="88" viewBox="0 0 72 72" fill="none">
              <circle cx="36" cy="36" r="34" fill="white" fillOpacity="0.15"/>
              <polyline points="16,52 26,38 36,42 46,28 56,20" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              <circle cx="56" cy="20" r="4" fill="white"/>
            </svg>
          </div>
          <p className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight drop-shadow-xs truncate relative z-10 font-mono">
            Bs {metrics.totalMonth.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-sm font-black uppercase tracking-wider text-white/95 mt-2 relative z-10">
            {t('expenses.month', 'Gastos del Mes')}
          </p>
          <p className="text-xs text-white/75 font-medium truncate mt-1 relative z-10">
            {metrics.countMonth} {t('expenses.title', 'gastos')}
          </p>
        </div>

        {/* 2. GASTOS DE HOY (Ámbar / Naranja) */}
        <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-[#f2994a] to-[#f2c94c] text-white shadow-xl shadow-amber-500/25 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-amber-500/30">
          <div className="flex items-start justify-between mb-4">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
              <Calendar className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-black/15 text-white/90 px-2.5 py-0.5 rounded-full">
              Hoy
            </span>
          </div>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none">
            <svg width="88" height="88" viewBox="0 0 72 72" fill="none">
              <circle cx="36" cy="36" r="34" fill="white" fillOpacity="0.15"/>
              <rect x="20" y="22" width="32" height="32" rx="4" stroke="white" strokeWidth="3" fill="none"/>
              <line x1="20" y1="32" x2="52" y2="32" stroke="white" strokeWidth="2.5"/>
            </svg>
          </div>
          <p className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight drop-shadow-xs truncate relative z-10 font-mono">
            Bs {metrics.totalToday.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-sm font-black uppercase tracking-wider text-white/95 mt-2 relative z-10">
            {t('expenses.today', 'Gastos de Hoy')}
          </p>
          <p className="text-xs text-white/75 font-medium truncate mt-1 relative z-10">
            Salidas de la jornada
          </p>
        </div>

        {/* 3. SALIDAS DE CAJA CHICA (Verde Esmeralda) */}
        <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-[#00b09b] to-[#96c93d] text-white shadow-xl shadow-emerald-500/25 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-emerald-500/30">
          <div className="flex items-start justify-between mb-4">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-black/15 text-white/90 px-2.5 py-0.5 rounded-full">
              Caja Chica
            </span>
          </div>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none">
            <svg width="88" height="88" viewBox="0 0 72 72" fill="none">
              <circle cx="36" cy="36" r="34" fill="white" fillOpacity="0.15"/>
              <rect x="18" y="24" width="36" height="26" rx="4" stroke="white" strokeWidth="3" fill="none"/>
              <circle cx="42" cy="37" r="3" fill="white"/>
            </svg>
          </div>
          <p className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight drop-shadow-xs truncate relative z-10 font-mono">
            Bs {metrics.cashExpenses.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-sm font-black uppercase tracking-wider text-white/95 mt-2 relative z-10">
            Salidas de Caja Chica
          </p>
          <p className="text-xs text-white/75 font-medium truncate mt-1 relative z-10">
            Descontado en arqueo
          </p>
        </div>

        {/* 4. MAYOR RUBRO (Púrpura / Índigo) */}
        <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-[#8e2de2] to-[#4a00e0] text-white shadow-xl shadow-purple-500/25 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-purple-500/30">
          <div className="flex items-start justify-between mb-4">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
              <Tag className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-black/15 text-white/90 px-2.5 py-0.5 rounded-full">
              Rubro Top
            </span>
          </div>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none">
            <svg width="88" height="88" viewBox="0 0 72 72" fill="none">
              <circle cx="36" cy="36" r="34" fill="white" fillOpacity="0.15"/>
              <path d="M22 22h14l18 18-14 14-18-18V22z" stroke="white" strokeWidth="3" fill="none"/>
              <circle cx="28" cy="28" r="3" fill="white"/>
            </svg>
          </div>
          <p className="text-xl sm:text-2xl font-black tracking-tight drop-shadow-xs truncate relative z-10" title={metrics.topCatName}>
            {metrics.topCatName}
          </p>
          <p className="text-sm font-black uppercase tracking-wider text-white/95 mt-2 relative z-10">
            Mayor Rubro de Gasto
          </p>
          <p className="text-xs text-white/75 font-medium truncate mt-1 relative z-10 font-mono">
            {metrics.topCatAmount > 0 ? `Bs ${metrics.topCatAmount.toFixed(2)}` : 'Sin registros'}
          </p>
        </div>
      </div>

      {/* ======================================================== */}
      {/* BARRA DE BÚSQUEDA Y FILTROS                              */}
      {/* ======================================================== */}
      <Card className="p-3 sm:p-4 rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Buscador */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar gasto por descripción, proveedor o N° de recibo..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 text-xs font-bold rounded-xl border border-slate-200 dark:border-zinc-700 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Filtro por Categoría */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-zinc-700 focus:outline-none focus:border-rose-500 transition-all cursor-pointer"
            >
              <option value="all">Todas las Categorías</option>
              {PRESET_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </select>

            {/* Filtro por Origen del Dinero */}
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-xl border border-slate-200 dark:border-zinc-700 focus:outline-none focus:border-rose-500 transition-all cursor-pointer"
            >
              <option value="all">Todos los Orígenes</option>
              <option value="cash_register">💵 Caja Chica (Efectivo)</option>
              <option value="bank_account">🏦 Banco / Transferencia</option>
              <option value="owner_funds">👤 Fondos del Propietario</option>
            </select>

            {/* Pestañas de Período */}
            <div className="flex items-center flex-wrap gap-1 bg-slate-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-slate-200 dark:border-zinc-700/60 text-xs font-bold">
              <button
                type="button"
                onClick={() => setPeriodFilter('today')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  periodFilter === 'today'
                    ? 'bg-white dark:bg-zinc-900 text-rose-700 dark:text-rose-400 shadow-xs font-black'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800'
                }`}
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => setPeriodFilter('yesterday')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  periodFilter === 'yesterday'
                    ? 'bg-white dark:bg-zinc-900 text-rose-700 dark:text-rose-400 shadow-xs font-black'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800'
                }`}
              >
                Ayer
              </button>
              <select
                aria-label="Filtrar gastos por días anteriores"
                value={periodFilter === 'days_ago' ? String(daysAgo) : ''}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val >= 1 && val <= 7) {
                    setDaysAgo(val);
                    setPeriodFilter('days_ago');
                  }
                }}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer focus:outline-none ${
                  periodFilter === 'days_ago'
                    ? 'bg-white dark:bg-zinc-900 text-rose-700 dark:text-rose-400 shadow-xs font-black'
                    : 'bg-transparent text-slate-600 dark:text-zinc-300'
                }`}
              >
                <option value="" className="bg-white text-slate-800">Hace días...</option>
                <option value="1" className="bg-white text-slate-800">Hace 1 día</option>
                <option value="2" className="bg-white text-slate-800">Hace 2 días</option>
                <option value="3" className="bg-white text-slate-800">Hace 3 días</option>
                <option value="4" className="bg-white text-slate-800">Hace 4 días</option>
                <option value="5" className="bg-white text-slate-800">Hace 5 días</option>
                <option value="6" className="bg-white text-slate-800">Hace 6 días</option>
                <option value="7" className="bg-white text-slate-800">Hace 7 días</option>
              </select>
              <button
                type="button"
                onClick={() => setPeriodFilter('month')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  periodFilter === 'month'
                    ? 'bg-white dark:bg-zinc-900 text-rose-700 dark:text-rose-400 shadow-xs font-black'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800'
                }`}
              >
                Este Mes
              </button>
              <button
                type="button"
                onClick={() => setPeriodFilter('all')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  periodFilter === 'all'
                    ? 'bg-white dark:bg-zinc-900 text-rose-700 dark:text-rose-400 shadow-xs font-black'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800'
                }`}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => setPeriodFilter('custom')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  periodFilter === 'custom'
                    ? 'bg-white dark:bg-zinc-900 text-rose-700 dark:text-rose-400 shadow-xs font-black'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800'
                }`}
              >
                📅 Fecha
              </button>
            </div>
          </div>
        </div>

        {/* Rango de fechas personalizado */}
        {periodFilter === 'custom' && (
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap items-center gap-3">
            <Calendar className="w-4 h-4 text-rose-500 flex-shrink-0" />
            <label className="text-[11px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Desde</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="text-xs font-bold bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-rose-500 cursor-pointer"
            />
            <span className="text-slate-300 dark:text-zinc-600 font-black">→</span>
            <label className="text-[11px] font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider">Hasta</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="text-xs font-bold bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-rose-500 cursor-pointer"
            />
            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => { setDateFrom(''); setDateTo(''); }}
                className="ml-auto text-[11px] font-black text-rose-500 hover:text-rose-700 cursor-pointer flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Limpiar
              </button>
            )}
          </div>
        )}
      </Card>

      {/* ======================================================== */}
      {/* TABLA PRINCIPAL DE GASTOS                                */}
      {/* ======================================================== */}
      <Card className="overflow-hidden rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-3 border-rose-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">
              Cargando gastos operativos...
            </p>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-3.5">
              <TrendingDown className="w-7 h-7" />
            </div>
            <h3 className="text-sm font-black text-slate-800 dark:text-zinc-200">
              {search || categoryFilter !== 'all' || sourceFilter !== 'all'
                ? 'No se encontraron gastos con los filtros seleccionados'
                : 'No tienes gastos registrados en este período'}
            </h3>
            <p className="text-xs text-slate-400 dark:text-zinc-500 max-w-sm mx-auto mt-1 mb-5">
              Registra los pagos de luz, bolsas, alquiler y compras menores para mantener tu caja cuadrada y calcular tu ganancia real.
            </p>
            <Button
              onClick={() => {
                resetForm();
                setIsModalOpen(true);
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl px-4 py-2 cursor-pointer shadow-xs inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Primer Gasto</span>
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 dark:bg-zinc-800/40 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 border-b border-slate-100 dark:border-zinc-800">
                <tr>
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Categoría</th>
                  <th className="py-3 px-4">Descripción</th>
                  <th className="py-3 px-4">Pagado A / Recibo</th>
                  <th className="py-3 px-4">Origen del Dinero</th>
                  <th className="py-3 px-4 text-right">Monto</th>
                  <th className="py-3 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 font-bold">
                {filteredExpenses.map((exp) => (
                  <tr
                    key={exp.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    {/* Fecha */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-slate-800 dark:text-zinc-200 font-mono text-[11px]">
                        {exp.expense_date}
                      </div>
                      <div className="text-[10px] text-slate-400 font-medium">
                        {formatDate(exp.created_at)}
                      </div>
                    </td>

                    {/* Categoría */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
                        <Tag className="w-3 h-3 text-rose-500" />
                        {exp.category}
                      </span>
                    </td>

                    {/* Descripción */}
                    <td className="py-3.5 px-4">
                      <div className="text-slate-900 dark:text-zinc-100 font-black">
                        {exp.description}
                      </div>
                    </td>

                    {/* Pagado A y Recibo */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-slate-700 dark:text-zinc-300">
                        {exp.paid_to || '—'}
                      </div>
                      {exp.receipt_number && (
                        <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                          <Receipt className="w-2.5 h-2.5" />
                          <span>{exp.receipt_number}</span>
                        </div>
                      )}
                    </td>

                    {/* Origen del Dinero */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge
                        variant={
                          exp.payment_source === 'cash_register'
                            ? 'emerald'
                            : exp.payment_source === 'bank_account'
                            ? 'blue'
                            : 'gray'
                        }
                        size="sm"
                      >
                        {exp.payment_source === 'cash_register'
                          ? '💵 Caja Chica'
                          : exp.payment_source === 'bank_account'
                          ? '🏦 Banco / QR'
                          : '👤 Fondos Propios'}
                      </Badge>
                    </td>

                    {/* Monto */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-right font-mono font-black text-rose-600 dark:text-rose-400 text-sm">
                      − Bs {Number(exp.amount).toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                    </td>

                    {/* Acciones: Ver detalle (ojito) + Eliminar */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedExpense(exp)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
                          title="Ver detalle e imprimir PDF"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpenseToDelete(exp)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                          title="Eliminar gasto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ======================================================== */}
      {/* MODAL: DETALLE DEL GASTO + IMPRIMIR PDF                  */}
      {/* ======================================================== */}
      {selectedExpense && (
        <Modal
          isOpen={!!selectedExpense}
          onClose={() => setSelectedExpense(null)}
          className="max-w-md p-0 overflow-hidden shadow-2xl"
        >
          <div className="bg-gradient-to-r from-rose-600 to-rose-700 px-5 py-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Eye className="w-5 h-5 text-rose-200" />
              <div>
                <h3 className="text-sm font-black">Detalle del Gasto</h3>
                <p className="text-[10px] text-rose-100/80">Comprobante e información completa</p>
              </div>
            </div>
            <button type="button" onClick={() => setSelectedExpense(null)} className="text-white/70 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4 bg-white dark:bg-zinc-900">
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-300">Monto del Egreso</p>
                <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 mt-0.5">Fecha: {selectedExpense.expense_date}</p>
              </div>
              <span className="text-2xl font-black font-mono text-rose-600 dark:text-rose-400">
                − Bs {Number(selectedExpense.amount).toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60">
                <span className="block text-[10px] font-black uppercase text-slate-400 mb-0.5">Categoría</span>
                <span className="font-bold text-slate-800 dark:text-zinc-100">{selectedExpense.category}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60">
                <span className="block text-[10px] font-black uppercase text-slate-400 mb-0.5">Origen del Dinero</span>
                <span className="font-bold text-slate-800 dark:text-zinc-100">{getSourceLabel(selectedExpense.payment_source)}</span>
              </div>
              <div className="col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60">
                <span className="block text-[10px] font-black uppercase text-slate-400 mb-0.5">Concepto / Descripción</span>
                <span className="font-bold text-slate-900 dark:text-zinc-100">{selectedExpense.description}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60">
                <span className="block text-[10px] font-black uppercase text-slate-400 mb-0.5">Pagado A / Proveedor</span>
                <span className="font-bold text-slate-800 dark:text-zinc-100">{selectedExpense.paid_to || 'No especificado'}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60">
                <span className="block text-[10px] font-black uppercase text-slate-400 mb-0.5">N° Recibo / Factura</span>
                <span className="font-bold font-mono text-slate-800 dark:text-zinc-100">{selectedExpense.receipt_number || 'Sin recibo'}</span>
              </div>
              <div className="col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60">
                <span className="block text-[10px] font-black uppercase text-slate-400 mb-0.5">Registrado el</span>
                <span className="font-bold text-slate-600 dark:text-zinc-300">{formatDate(selectedExpense.created_at)}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setSelectedExpense(null)}
                className="px-3.5 py-2 text-xs font-bold border border-slate-300 dark:border-zinc-700 rounded-xl cursor-pointer text-slate-700 dark:text-zinc-300"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => handlePrintSingleExpensePDF(selectedExpense)}
                className="px-4 py-2 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white text-xs font-black rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir PDF</span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* MODAL: REGISTRAR NUEVO GASTO (COMPACTO Y CENTRADO)       */}
      {/* ======================================================== */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          className="max-w-lg p-0 overflow-hidden shadow-2xl"
        >
          {/* Cabecera estilizada compacta en Rose */}
          <div className="bg-gradient-to-r from-rose-600 via-rose-700 to-rose-800 px-5 py-3.5 text-white flex items-center justify-between relative">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center text-white border border-white/20">
                <TrendingDown className="w-4 h-4 text-rose-200" />
              </div>
              <div>
                <h3 className="text-sm font-black text-white tracking-tight leading-none">
                  Registrar Gasto del Negocio
                </h3>
                <p className="text-[10px] text-rose-100/90 mt-0.5">
                  Registra salidas de dinero por servicios, alquiler, insumos o caja chica
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveExpense} className="p-4 sm:p-5 space-y-3 bg-white dark:bg-zinc-900 max-h-[80vh] overflow-y-auto">
            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Fila 1: Monto y Fecha */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Monto del Gasto (Bs) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <DollarSign className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Ej. 150.00"
                    autoFocus
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-sm font-black rounded-lg border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 font-mono transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Fecha del Gasto <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-lg border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-rose-500 transition-all font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Fila 2: Categoría */}
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Categoría del Gasto <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-lg border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-rose-500 transition-all cursor-pointer"
                >
                  {PRESET_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Fila 3: Descripción del Gasto */}
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Descripción / Concepto <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej. Pago de luz del mes CRE, 5 paquetes de bolsas plásticas, etc."
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-lg border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-all"
              />
            </div>

            {/* Fila 4: Origen del Dinero (Caja vs Banco vs Propios) */}
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                ¿De dónde salió el dinero? <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaymentSource('cash_register')}
                  className={`p-2 rounded-lg border text-center transition-all cursor-pointer ${
                    paymentSource === 'cash_register'
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-700 dark:text-rose-300 font-black'
                      : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:border-slate-300'
                  }`}
                >
                  <Wallet className="w-4 h-4 mx-auto mb-1 text-rose-600" />
                  <span className="block text-[10px] leading-tight">Caja Chica (Efectivo)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentSource('bank_account')}
                  className={`p-2 rounded-lg border text-center transition-all cursor-pointer ${
                    paymentSource === 'bank_account'
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300 font-black'
                      : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:border-slate-300'
                  }`}
                >
                  <Building className="w-4 h-4 mx-auto mb-1 text-blue-600" />
                  <span className="block text-[10px] leading-tight">Banco / Transferencia</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentSource('owner_funds')}
                  className={`p-2 rounded-lg border text-center transition-all cursor-pointer ${
                    paymentSource === 'owner_funds'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-700 dark:text-amber-300 font-black'
                      : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:border-slate-300'
                  }`}
                >
                  <User className="w-4 h-4 mx-auto mb-1 text-amber-600" />
                  <span className="block text-[10px] leading-tight">Fondos del Dueño</span>
                </button>
              </div>

              {paymentSource === 'cash_register' ? (
                <div className="mt-2 space-y-2">
                  {openCashSessions.length > 0 ? (
                    <>
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                          Caja abierta de donde sale el dinero
                        </label>
                        <select
                          value={selectedCashSessionId}
                          onChange={(e) => setSelectedCashSessionId(e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-lg border border-emerald-300 dark:border-emerald-700 focus:outline-none focus:border-emerald-500 cursor-pointer"
                        >
                          {openCashSessions.map((sess) => (
                            <option key={sess.id} value={sess.id}>
                              {sess.opened_by || 'Cajero'} · Fondo Bs {Number(sess.opening_balance).toFixed(2)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1">
                        <Check className="w-3 h-3 flex-shrink-0" />
                        <span>
                          Se registrará automáticamente una <strong>Salida</strong> en la caja seleccionada y se descontará del Efectivo Esperado.
                        </span>
                      </p>
                    </>
                  ) : (
                    <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 flex-shrink-0" />
                      <span>No hay ninguna caja abierta ahora. El gasto se guardará aquí, pero NO afectará el arqueo de caja.</span>
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-bold mt-1.5">
                  Este gasto NO descuenta dinero de la Caja física del turno; queda registrado solo en Gastos.
                </p>
              )}
            </div>

            {/* Fila 5: Beneficiario y N° Factura */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Pagado A / Beneficiario (Opcional)
                </label>
                <input
                  type="text"
                  value={paidTo}
                  onChange={(e) => setPaidTo(e.target.value)}
                  placeholder="Ej. CRE, Don Juan, Propietario"
                  className="w-full px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-lg border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-rose-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  N° Recibo / Factura (Opcional)
                </label>
                <input
                  type="text"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                  placeholder="Ej. FAC-8921 o Recibo #04"
                  className="w-full px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs font-bold rounded-lg border border-slate-300 dark:border-zinc-700 focus:outline-none focus:border-rose-500 font-mono transition-all"
                />
              </div>
            </div>

            {/* Botones de acción */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white text-xs font-black shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Registrar Gasto</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ======================================================== */}
      {/* MODAL: CONFIRMAR ELIMINACIÓN                             */}
      {/* ======================================================== */}
      {expenseToDelete && (
        <Modal
          isOpen={!!expenseToDelete}
          onClose={() => setExpenseToDelete(null)}
          className="max-w-sm p-0 overflow-hidden shadow-2xl"
        >
          <div className="p-5 text-center bg-white dark:bg-zinc-900 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100">
                ¿Eliminar este gasto?
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                Se eliminará el gasto de <strong>Bs {Number(expenseToDelete.amount).toFixed(2)}</strong> ({expenseToDelete.description}).
              </p>
            </div>

            <div className="flex justify-center gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setExpenseToDelete(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteExpense}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {deleting ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
