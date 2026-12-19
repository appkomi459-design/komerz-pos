import React, { useEffect, useState, useMemo } from 'react';
import { CakeSlice, Plus, Calendar, CheckCircle2, Trash2, MessageCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { appNotify } from '@/utils/appNotify';
import { formatCurrency } from '@/utils/formatters';

interface BakeryOrder {
  id: string;
  business_id: string;
  order_number: string;
  customer_name: string;
  customer_phone?: string;
  cake_description: string;
  dedication?: string;
  delivery_date: string;
  delivery_time?: string;
  total_amount: number;
  deposit_amount: number;
  balance: number;
  status: 'pending' | 'baking' | 'ready' | 'delivered';
  notes?: string;
  created_at: string;
}

const STATUS_LABELS: Record<BakeryOrder['status'], { label: string; cls: string }> = {
  pending: { label: 'Agendada', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  baking: { label: 'En Horno / Decoración', cls: 'bg-sky-100 text-sky-800 border-sky-200' },
  ready: { label: 'Lista para Entregar', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  delivered: { label: 'Entregada', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const BakeryOrdersPage: React.FC = () => {
  const { activeBusiness, currentRole } = useBusiness();
  const { user } = useAuth();
  const [orders, setOrders] = useState<BakeryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [cakeDescription, setCakeDescription] = useState('');
  const [dedication, setDedication] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [deliveryTime, setDeliveryTime] = useState('15:00');
  const [totalAmount, setTotalAmount] = useState('');
  const [depositAmount, setDepositAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const currency = activeBusiness?.currency || 'BOB';

  const loadOrders = async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('bakery_orders')
        .select('*')
        .eq('business_id', activeBusiness.id)
        .order('delivery_date', { ascending: true });
      if (error) throw error;
      const rawOrders = (data || []) as BakeryOrder[];
      const scopedOrders =
        currentRole === 'cashier' && user?.id
          ? rawOrders.filter((o) => (o.notes || '').includes(`[seller:${user.id}]`))
          : rawOrders.filter((o) => !(o.notes || '').includes('[seller:'));
      setOrders(scopedOrders);
    } catch (err: any) {
      appNotify(err?.message || 'Error al cargar agenda de tortas', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [activeBusiness?.id]);

  const upcomingCount = useMemo(
    () => orders.filter((o) => o.status !== 'delivered').length,
    [orders]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    const total = Number(totalAmount) || 0;
    const deposit = Math.min(total, Math.max(0, Number(depositAmount) || 0));
    const balance = Math.max(0, Number((total - deposit).toFixed(2)));
    if (!customerName.trim() || !cakeDescription.trim()) {
      appNotify('Ingresa el cliente y la descripción de la torta/pedido', 'warning');
      return;
    }
    setSaving(true);
    try {
      const orderNumber = `TRT-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const sellerTag = currentRole === 'cashier' && user?.id ? `[seller:${user.id}]` : '';
      const composedNotes = [notes.trim(), sellerTag].filter(Boolean).join(' ');
      const { error } = await supabase.from('bakery_orders').insert({
        business_id: activeBusiness.id,
        order_number: orderNumber,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim() || null,
        cake_description: cakeDescription.trim(),
        dedication: dedication.trim() || null,
        delivery_date: deliveryDate,
        delivery_time: deliveryTime || null,
        total_amount: total,
        deposit_amount: deposit,
        balance,
        status: 'pending',
        notes: composedNotes || null,
      });
      if (error) throw error;
      appNotify(`Pedido ${orderNumber} agendado`, 'success', 'Agenda de Tortas');
      setIsModalOpen(false);
      setCustomerName('');
      setCustomerPhone('');
      setCakeDescription('');
      setDedication('');
      setTotalAmount('');
      setDepositAmount('0');
      setNotes('');
      loadOrders();
    } catch (err: any) {
      appNotify(err?.message || 'Error al agendar pedido', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, status: BakeryOrder['status']) => {
    try {
      const { error } = await supabase.from('bakery_orders').update({ status }).eq('id', id);
      if (error) throw error;
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      appNotify('Estado actualizado', 'success');
    } catch (err: any) {
      appNotify(err?.message || 'Error al actualizar', 'error');
    }
  };

  const deleteOrder = async (id: string) => {
    try {
      const { error } = await supabase.from('bakery_orders').delete().eq('id', id);
      if (error) throw error;
      setOrders((prev) => prev.filter((o) => o.id !== id));
    } catch (err: any) {
      appNotify(err?.message || 'Error al eliminar', 'error');
    }
  };

  const notifyCustomer = (o: BakeryOrder) => {
    const phone = (o.customer_phone || '').replace(/\D/g, '');
    const msg = encodeURIComponent(
      `Hola ${o.customer_name}! Tu pedido *${o.order_number}* (${o.cake_description}) en *${activeBusiness?.name || 'nuestra pastelería'}* está listo para recoger. Saldo pendiente: *${formatCurrency(o.balance, currency)}*.`
    );
    window.open(phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-lg shadow-pink-500/20">
              <CakeSlice className="w-6 h-6" />
            </span>
            Agenda de Tortas y Pedidos
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Organiza entregas por fecha y hora, dedicatorias, adelantos y saldos por cobrar ({upcomingCount} pendientes).
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="bg-pink-600 hover:bg-pink-700 text-white">
          <Plus className="w-4 h-4 mr-2" /> Agendar Torta / Pedido
        </Button>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-slate-400">Cargando agenda...</Card>
      ) : orders.length === 0 ? (
        <Card className="p-10 text-center">
          <CakeSlice className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-700">No hay pedidos agendados</p>
          <p className="text-xs text-slate-400 mt-1">Registra encargos personalizados con fecha de entrega y seña.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((o) => (
            <Card key={o.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-black text-pink-600">{o.order_number}</span>
                  <h3 className="text-base font-extrabold text-slate-900">{o.customer_name}</h3>
                  <p className="text-xs font-bold text-slate-600 flex items-center gap-1 mt-0.5">
                    <Calendar className="w-3.5 h-3.5 text-pink-500" />
                    Entrega: {o.delivery_date} {o.delivery_time ? `a las ${o.delivery_time}` : ''}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${STATUS_LABELS[o.status].cls}`}>
                  {STATUS_LABELS[o.status].label}
                </span>
              </div>

              <div className="bg-pink-50/60 border border-pink-100 rounded-xl p-3 space-y-1">
                <p className="text-sm font-bold text-slate-800">{o.cake_description}</p>
                {o.dedication && <p className="text-xs text-pink-700 italic">Dedicatoria: "{o.dedication}"</p>}
              </div>

              <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-2.5 text-center text-xs">
                <div>
                  <span className="text-slate-400 block">Total</span>
                  <span className="font-bold text-slate-800">{formatCurrency(o.total_amount, currency)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Adelanto</span>
                  <span className="font-bold text-emerald-600">{formatCurrency(o.deposit_amount, currency)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Saldo</span>
                  <span className="font-black text-rose-600">{formatCurrency(o.balance, currency)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <select
                  value={o.status}
                  onChange={(e) => updateStatus(o.id, e.target.value as BakeryOrder['status'])}
                  className="text-xs font-bold border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white"
                >
                  <option value="pending">Agendada</option>
                  <option value="baking">En Horno / Decoración</option>
                  <option value="ready">Lista para Entregar</option>
                  <option value="delivered">Entregada</option>
                </select>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => notifyCustomer(o)}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Avisar
                  </button>
                  {o.status !== 'delivered' && (
                    <button
                      onClick={() => updateStatus(o.id, 'delivered')}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Entregar
                    </button>
                  )}
                  <button
                    onClick={() => deleteOrder(o.id)}
                    className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Agendar Torta / Pedido Especial">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Cliente *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ej. María López"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Ej. 70012345"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Descripción de la Torta / Sabor *</label>
              <input
                type="text"
                required
                value={cakeDescription}
                onChange={(e) => setCakeDescription(e.target.value)}
                placeholder="Ej. Torta 3 leches 25 porciones, temática floral"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Dedicatoria / Texto en la torta</label>
              <input
                type="text"
                value={dedication}
                onChange={(e) => setDedication(e.target.value)}
                placeholder="Ej. Feliz Cumpleaños Mamá"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fecha de Entrega *</label>
              <input
                type="date"
                required
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hora de Entrega</label>
              <input
                type="time"
                value={deliveryTime}
                onChange={(e) => setDeliveryTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Precio Total ({currency}) *</label>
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Adelanto / Seña ({currency})</label>
              <input
                type="number"
                step="0.01"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="bg-pink-600 hover:bg-pink-700 text-white">
              {saving ? 'Guardando...' : 'Guardar Pedido'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
