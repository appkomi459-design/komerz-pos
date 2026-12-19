import React, { useEffect, useState, useMemo } from 'react';
import { PackageCheck, Plus, CheckCircle2, Trash2, RotateCcw, MessageCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { appNotify } from '@/utils/appNotify';
import { formatCurrency } from '@/utils/formatters';

interface ContainerLoan {
  id: string;
  business_id: string;
  customer_name: string;
  customer_phone?: string;
  container_type: string;
  qty_out: number;
  qty_returned: number;
  deposit_amount: number;
  status: 'pending' | 'partial' | 'returned';
  notes?: string;
  created_at: string;
}

export const ContainersPage: React.FC = () => {
  const { activeBusiness, currentRole } = useBusiness();
  const { user } = useAuth();
  const [loans, setLoans] = useState<ContainerLoan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [containerType, setContainerType] = useState('Caja de Cerveza (12 unid.)');
  const [qtyOut, setQtyOut] = useState('1');
  const [depositAmount, setDepositAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const currency = activeBusiness?.currency || 'BOB';

  const loadLoans = async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('returnable_containers')
        .select('*')
        .eq('business_id', activeBusiness.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const rawLoans = (data || []) as ContainerLoan[];
      const scopedLoans =
        currentRole === 'cashier' && user?.id
          ? rawLoans.filter((l) => (l.notes || '').includes(`[seller:${user.id}]`))
          : rawLoans.filter((l) => !(l.notes || '').includes('[seller:'));
      setLoans(scopedLoans);
    } catch (err: any) {
      appNotify(err?.message || 'Error al cargar envases retornables', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLoans();
  }, [activeBusiness?.id]);

  const pendingQty = useMemo(
    () => loans.reduce((s, l) => s + Math.max(0, l.qty_out - l.qty_returned), 0),
    [loans]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    const out = Math.max(1, parseInt(qtyOut, 10) || 1);
    if (!customerName.trim()) {
      appNotify('Ingresa el nombre del cliente', 'warning');
      return;
    }
    setSaving(true);
    try {
      const sellerTag = currentRole === 'cashier' && user?.id ? `[seller:${user.id}]` : '';
      const composedNotes = [notes.trim(), sellerTag].filter(Boolean).join(' ');
      const { error } = await supabase.from('returnable_containers').insert({
        business_id: activeBusiness.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim() || null,
        container_type: containerType.trim(),
        qty_out: out,
        qty_returned: 0,
        deposit_amount: Number(depositAmount) || 0,
        status: 'pending',
        notes: composedNotes || null,
      });
      if (error) throw error;
      appNotify('Préstamo de envases registrado', 'success', 'Envases Retornables');
      setIsModalOpen(false);
      setCustomerName('');
      setCustomerPhone('');
      setQtyOut('1');
      setDepositAmount('0');
      setNotes('');
      loadLoans();
    } catch (err: any) {
      appNotify(err?.message || 'Error al registrar préstamo', 'error');
    } finally {
      setSaving(false);
    }
  };

  const registerReturnOne = async (loan: ContainerLoan, full = false) => {
    const nextReturned = full ? loan.qty_out : Math.min(loan.qty_out, loan.qty_returned + 1);
    const nextStatus: ContainerLoan['status'] =
      nextReturned >= loan.qty_out ? 'returned' : nextReturned > 0 ? 'partial' : 'pending';
    try {
      const { error } = await supabase
        .from('returnable_containers')
        .update({ qty_returned: nextReturned, status: nextStatus })
        .eq('id', loan.id);
      if (error) throw error;
      setLoans((prev) =>
        prev.map((l) => (l.id === loan.id ? { ...l, qty_returned: nextReturned, status: nextStatus } : l))
      );
      appNotify(
        nextStatus === 'returned' ? 'Envases devueltos por completo' : 'Devolución parcial registrada',
        'success'
      );
    } catch (err: any) {
      appNotify(err?.message || 'Error al actualizar devolución', 'error');
    }
  };

  const deleteLoan = async (id: string) => {
    try {
      const { error } = await supabase.from('returnable_containers').delete().eq('id', id);
      if (error) throw error;
      setLoans((prev) => prev.filter((l) => l.id !== id));
    } catch (err: any) {
      appNotify(err?.message || 'Error al eliminar', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/20">
              <PackageCheck className="w-6 h-6" />
            </span>
            Control de Envases Retornables
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Lleva el control de cajas, botellas o barriles prestados y sus garantías ({pendingQty} por devolver).
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white">
          <Plus className="w-4 h-4 mr-2" /> Registrar Salida de Envase
        </Button>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-slate-400">Cargando envases...</Card>
      ) : loans.length === 0 ? (
        <Card className="p-10 text-center">
          <PackageCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-700">Sin envases pendientes</p>
          <p className="text-xs text-slate-400 mt-1">Registra aquí cajas o botellas retornables entregadas a clientes.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loans.map((l) => {
            const pending = Math.max(0, l.qty_out - l.qty_returned);
            return (
              <Card key={l.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">{l.customer_name}</h3>
                    <p className="text-xs font-semibold text-indigo-700">{l.container_type}</p>
                    <p className="text-xs text-slate-400">
                      {l.customer_phone || 'Sin teléfono'} · Garantía: {formatCurrency(l.deposit_amount, currency)}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      pending === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {pending === 0 ? 'Devuelto' : `Faltan ${pending}`}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-2.5 text-center text-xs">
                  <div>
                    <span className="text-slate-400 block">Entregados</span>
                    <span className="font-bold text-slate-800">{l.qty_out}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Devueltos</span>
                    <span className="font-bold text-emerald-600">{l.qty_returned}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Pendientes</span>
                    <span className="font-black text-rose-600">{pending}</span>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
                  {pending > 0 ? (
                    <>
                      <button
                        onClick={() => {
                          const phone = (l.customer_phone || '').replace(/\D/g, '');
                          const msg = encodeURIComponent(
                            `Hola ${l.customer_name}, te saludamos de *${activeBusiness?.name || 'nuestro negocio'}*. ` +
                              `Te recordamos que tienes *${pending}* envase(s) pendiente(s) de devolución (${l.container_type}). ¡Muchas gracias!`
                          );
                          window.open(phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`, '_blank');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </button>
                      <button
                        onClick={() => registerReturnOne(l, false)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Devolvió +1
                      </button>
                      <button
                        onClick={() => registerReturnOne(l, true)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Todo Devuelto
                      </button>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 mr-auto">
                      <CheckCircle2 className="w-4 h-4" /> Completo
                    </span>
                  )}
                  <button onClick={() => deleteLoan(l.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Registrar Salida de Envases">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Cliente *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teléfono</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Envase *</label>
              <input
                type="text"
                required
                value={containerType}
                onChange={(e) => setContainerType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Cantidad *</label>
              <input
                type="number"
                min="1"
                required
                value={qtyOut}
                onChange={(e) => setQtyOut(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Garantía ({currency})</label>
              <input
                type="number"
                step="0.01"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
              {saving ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
