import React, { useEffect, useState, useMemo } from 'react';
import {
  BookOpen, Plus, Search, DollarSign, MessageCircle, CheckCircle2, Trash2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { appNotify } from '@/utils/appNotify';
import { formatCurrency } from '@/utils/formatters';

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
  const { activeBusiness } = useBusiness();
  const { user, profile } = useAuth();

  const [credits, setCredits] = useState<CreditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | CreditRecord['status']>('all');

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [projectName, setProjectName] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [initialPayment, setInitialPayment] = useState('0');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [payTarget, setPayTarget] = useState<CreditRecord | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [payNotes, setPayNotes] = useState('');

  const currency = activeBusiness?.currency || 'BOB';

  const loadCredits = async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('credits')
        .select('*')
        .eq('business_id', activeBusiness.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setCredits((data || []) as CreditRecord[]);
    } catch (err: any) {
      appNotify(err?.message || 'Error al cargar cuentas por cobrar', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCredits();
  }, [activeBusiness?.id]);

  const filteredCredits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return credits.filter((c) => {
      if (filterStatus !== 'all' && c.status !== filterStatus) return false;
      if (!q) return true;
      return (
        c.customer_name.toLowerCase().includes(q) ||
        (c.project_name || '').toLowerCase().includes(q) ||
        (c.customer_phone || '').toLowerCase().includes(q)
      );
    });
  }, [credits, searchTerm, filterStatus]);

  const totalPendingBalance = useMemo(
    () => credits.filter((c) => c.status !== 'paid').reduce((s, c) => s + Number(c.balance), 0),
    [credits]
  );

  const handleCreateCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    const total = Number(totalAmount) || 0;
    const paid = Math.min(total, Math.max(0, Number(initialPayment) || 0));
    const balance = Math.max(0, Number((total - paid).toFixed(2)));
    if (!customerName.trim() || total <= 0) {
      appNotify('Ingresa el nombre del cliente y el monto total', 'warning');
      return;
    }
    setSaving(true);
    try {
      const status: CreditRecord['status'] =
        balance <= 0 ? 'paid' : paid > 0 ? 'partial' : 'open';
      const { error } = await supabase.from('credits').insert({
        business_id: activeBusiness.id,
        user_id: user?.id || null,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim() || null,
        project_name: projectName.trim() || null,
        total_amount: total,
        paid_amount: paid,
        balance,
        due_date: dueDate || null,
        status,
        notes: notes.trim() || null,
      });
      if (error) throw error;
      appNotify('Cuenta registrada correctamente', 'success', 'Cuentas por Cobrar');
      setIsNewOpen(false);
      setCustomerName('');
      setCustomerPhone('');
      setProjectName('');
      setTotalAmount('');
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
    const msg = encodeURIComponent(
      `Hola ${c.customer_name}, te saludamos de *${activeBusiness?.name || 'Komerz'}*. ` +
        `Te recordamos tu saldo pendiente de *${formatCurrency(c.balance, currency)}*` +
        (c.project_name ? ` (${c.project_name})` : '') +
        (c.due_date ? ` con fecha límite ${c.due_date}` : '') +
        `. ¡Muchas gracias!`
    );
    window.open(phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/20">
              <BookOpen className="w-6 h-6" />
            </span>
            Cuentas por Cobrar / Fiados
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Controla saldos pendientes de clientes u obras, registra abonos parciales y envía recordatorios.
          </p>
        </div>
        <Button onClick={() => setIsNewOpen(true)} className="bg-amber-600 hover:bg-amber-700 text-white">
          <Plus className="w-4 h-4 mr-2" /> Registrar Fiado / Crédito
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 border-l-4 border-rose-500">
          <span className="text-xs font-bold text-slate-500 uppercase">Saldo Total por Cobrar</span>
          <p className="text-2xl font-black text-rose-600 mt-1">{formatCurrency(totalPendingBalance, currency)}</p>
        </Card>
        <Card className="p-4 border-l-4 border-amber-500">
          <span className="text-xs font-bold text-slate-500 uppercase">Cuentas Activas</span>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {credits.filter((c) => c.status !== 'paid').length}
          </p>
        </Card>
        <Card className="p-4 border-l-4 border-emerald-500">
          <span className="text-xs font-bold text-slate-500 uppercase">Cuentas Pagadas</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">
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
            placeholder="Buscar cliente, obra o teléfono..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl"
          />
        </div>
        <div className="flex gap-1.5">
          {(['all', 'open', 'partial', 'paid'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                filterStatus === st ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {st === 'all' ? 'Todos' : STATUS_MAP[st].label}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-slate-400">Cargando cuentas...</Card>
      ) : filteredCredits.length === 0 ? (
        <Card className="p-10 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-700">Sin cuentas pendientes</p>
          <p className="text-xs text-slate-400 mt-1">Registra aquí tus ventas a crédito o fiados de confianza.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCredits.map((c) => (
            <Card key={c.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{c.customer_name}</h3>
                  {c.project_name && <p className="text-xs font-semibold text-amber-700">{c.project_name}</p>}
                  <p className="text-xs text-slate-400">
                    {c.customer_phone || 'Sin teléfono'} {c.due_date ? `· Vence: ${c.due_date}` : ''}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${STATUS_MAP[c.status].cls}`}>
                  {STATUS_MAP[c.status].label}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-3 text-center">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Total</span>
                  <span className="text-sm font-bold text-slate-800">{formatCurrency(c.total_amount, currency)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Abonado</span>
                  <span className="text-sm font-bold text-emerald-600">{formatCurrency(c.paid_amount, currency)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Saldo</span>
                  <span className="text-sm font-black text-rose-600">{formatCurrency(c.balance, currency)}</span>
                </div>
              </div>

              {c.notes && <p className="text-xs text-slate-500 italic">{c.notes}</p>}

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
                {c.status !== 'paid' && (
                  <>
                    <button
                      onClick={() => sendWhatsAppReminder(c)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Recordar
                    </button>
                    <button
                      onClick={() => {
                        setPayTarget(c);
                        setPayAmount(String(c.balance));
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <DollarSign className="w-3.5 h-3.5" /> Registrar Abono
                    </button>
                  </>
                )}
                {c.status === 'paid' && (
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 mr-auto">
                    <CheckCircle2 className="w-4 h-4" /> Saldado
                  </span>
                )}
                <button
                  onClick={() => deleteCredit(c.id)}
                  className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50"
                  title="Eliminar"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={isNewOpen} onClose={() => setIsNewOpen(false)} title="Registrar Cuenta por Cobrar">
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Obra / Referencia (Opcional)</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Ej. Obra Edificio Norte / Fiado semanal"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Monto Total ({currency}) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Notas</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Detalle de productos..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsNewOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="bg-amber-600 hover:bg-amber-700 text-white">
              {saving ? 'Guardando...' : 'Guardar Cuenta'}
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
    </div>
  );
};
