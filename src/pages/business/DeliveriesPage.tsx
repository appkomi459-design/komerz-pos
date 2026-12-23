import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Truck,
  Plus,
  Search,
  Eye,
  Printer,
  Trash2,
  MapPin,
  Phone,
  Calendar,
  CheckCircle2,
  Clock,
  Navigation,
  X,
  Package,
  User,
  DollarSign,
  AlertTriangle,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useBusiness } from '@/contexts/BusinessContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { appNotify } from '@/utils/appNotify';
import { formatDate } from '@/utils/formatters';
import { getBusinessShippingConfig } from '@/utils/businessShipping';
import { isSecondaryBranchSession, upsertBranchStock } from '@/utils/branchStock';
import { isComboProduct, recordComboPickupEntry } from '@/utils/promotions';
import { WhatsAppIcon } from '@/components/common/WhatsAppIcon';

export interface DeliveryRecord {
  id: string;
  business_id: string;
  branch_id?: string | null;
  sale_id?: string | null;
  order_id?: string | null;
  user_id?: string | null;
  delivery_number: string;
  customer_name: string;
  customer_phone?: string | null;
  delivery_address: string;
  transport_type: string;
  driver_name?: string | null;
  vehicle_plate?: string | null;
  items_summary?: string | null;
  shipping_cost: number;
  order_total: number;
  payment_status: 'paid' | 'cod' | string;
  status: 'pending' | 'in_transit' | 'delivered' | 'cancelled' | string;
  scheduled_date: string;
  notes?: string | null;
  dispatched_at?: string | null;
  delivered_at?: string | null;
  created_at: string;
}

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

export const DeliveriesPage: React.FC = () => {
  const { activeBusiness, currentRole, activeMembership, mainBranch } = useBusiness();
  const { user } = useAuth();
  const isCashier = currentRole === 'cashier';
  const activeBranchId = activeMembership?.branch_id || mainBranch?.id || null;
  const isSecondaryBranch = isSecondaryBranchSession(currentRole, activeMembership?.branch_id, mainBranch?.id);

  const shippingConfig = useMemo(
    () => getBusinessShippingConfig(activeBusiness?.business_type),
    [activeBusiness?.business_type]
  );

  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'in_transit' | 'delivered' | 'cancelled'>('all');
  const [periodFilter, setPeriodFilter] = useState<'today' | 'yesterday' | 'days_ago' | 'month' | 'custom' | 'all'>('all');
  const [daysAgo, setDaysAgo] = useState<number>(2);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modal Nuevo / Editar Envío
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDelivery, setEditingDelivery] = useState<DeliveryRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Formulario
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [transportType, setTransportType] = useState(shippingConfig.defaultMethod);
  const [driverName, setDriverName] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [itemsSummary, setItemsSummary] = useState('');
  const [shippingCost, setShippingCost] = useState('');
  const [orderTotal, setOrderTotal] = useState('');
  const [catalogProducts, setCatalogProducts] = useState<{ id: string; name: string; sale_price: number }[]>([]);
  const [cargoProductSearch, setCargoProductSearch] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'cod'>('paid');
  const [scheduledDate, setScheduledDate] = useState(() => getLocalDateStr());
  const [notes, setNotes] = useState('');
  const [linkedSaleId, setLinkedSaleId] = useState<string | null>(null);
  const [linkedOrderId, setLinkedOrderId] = useState<string | null>(null);
  const [customMethods, setCustomMethods] = useState<string[]>([]);
  const [addingMethod, setAddingMethod] = useState(false);
  const [newMethodName, setNewMethodName] = useState('');

  useEffect(() => {
    if (!activeBusiness?.id) return;
    try {
      const saved = localStorage.getItem(`komerz_custom_shipping_${activeBusiness.id}`);
      const parsed = saved ? JSON.parse(saved) : [];
      setCustomMethods(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
    } catch {
      setCustomMethods([]);
    }
  }, [activeBusiness?.id]);

  const allShippingMethods = useMemo(
    () => Array.from(new Set([...shippingConfig.methods, ...customMethods])),
    [shippingConfig.methods, customMethods]
  );

  const handleAddCustomMethod = () => {
    const clean = newMethodName.trim();
    if (!clean) return;
    const next = Array.from(new Set([...customMethods, clean]));
    setCustomMethods(next);
    setTransportType(clean);
    setNewMethodName('');
    setAddingMethod(false);
    if (activeBusiness?.id) {
      try {
        localStorage.setItem(`komerz_custom_shipping_${activeBusiness.id}`, JSON.stringify(next));
      } catch {}
    }
  };

  // Detalle (Ojito)
  const [detailDelivery, setDetailDelivery] = useState<DeliveryRecord | null>(null);
  const [deliveryToDelete, setDeliveryToDelete] = useState<DeliveryRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setTransportType(shippingConfig.defaultMethod);
  }, [shippingConfig.defaultMethod]);

  const fetchDeliveries = useCallback(async () => {
    if (!activeBusiness?.id) return;
    try {
      setLoading(true);
      let query = supabase
        .from('deliveries')
        .select('*')
        .eq('business_id', activeBusiness.id);

      if (isCashier && user?.id) {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query
        .order('scheduled_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      const onlyShipping = ((data || []) as DeliveryRecord[]).filter(
        (d) => d.transport_type !== 'COMBO_PICKUP'
      );
      setDeliveries(onlyShipping);
    } catch (err) {
      console.error('Error cargando envíos:', err);
    } finally {
      setLoading(false);
    }
  }, [activeBusiness?.id, isCashier, user?.id]);

  useEffect(() => {
    fetchDeliveries();
  }, [fetchDeliveries]);

  useEffect(() => {
    if (!activeBusiness?.id) return;
    supabase
      .from('products')
      .select('id, name, sale_price')
      .eq('business_id', activeBusiness.id)
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => {
        setCatalogProducts((data || []) as { id: string; name: string; sale_price: number }[]);
      });
  }, [activeBusiness?.id]);

  const filteredCargoProducts = useMemo(() => {
    const q = cargoProductSearch.trim().toLowerCase();
    if (!q) return catalogProducts.slice(0, 6);
    return catalogProducts.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8);
  }, [catalogProducts, cargoProductSearch]);

  const handleAddProductToCargo = (prod: { id: string; name: string; sale_price: number }) => {
    setItemsSummary((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${trimmed}, 1x ${prod.name}` : `1x ${prod.name}`;
    });
    const currentTotal = parseFloat(orderTotal) || 0;
    const nextTotal = Number((currentTotal + (Number(prod.sale_price) || 0)).toFixed(2));
    if (nextTotal > 0) setOrderTotal(String(nextTotal));
  };

  // Leer pre-llenado si viene desde Pedidos WhatsApp o Todas las Ventas
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('komerz_pending_delivery');
      if (raw) {
        sessionStorage.removeItem('komerz_pending_delivery');
        const payload = JSON.parse(raw);
        setEditingDelivery(null);
        setCustomerName(payload.customerName || '');
        setCustomerPhone(payload.customerPhone || '');
        setDeliveryAddress(payload.deliveryAddress || '');
        setTransportType(shippingConfig.defaultMethod);
        setDriverName('');
        setVehiclePlate('');
        setItemsSummary(payload.itemsSummary || '');
        setShippingCost('');
        setOrderTotal(payload.orderTotal ? String(payload.orderTotal) : '');
        setCargoProductSearch('');
        setPaymentStatus(payload.paymentStatus === 'cod' ? 'cod' : 'paid');
        setScheduledDate(getLocalDateStr());
        setNotes(payload.notes || '');
        setLinkedSaleId(payload.saleId || null);
        setLinkedOrderId(payload.orderId || null);
        setFormError(null);
        setIsModalOpen(true);
      }
    } catch {}
  }, [shippingConfig.defaultMethod]);

  const resetForm = () => {
    setEditingDelivery(null);
    setCustomerName('');
    setCustomerPhone('');
    setDeliveryAddress('');
    setTransportType(shippingConfig.defaultMethod);
    setDriverName('');
    setVehiclePlate('');
    setItemsSummary('');
    setShippingCost('');
    setOrderTotal('');
    setCargoProductSearch('');
    setPaymentStatus('paid');
    setScheduledDate(getLocalDateStr());
    setNotes('');
    setLinkedSaleId(null);
    setLinkedOrderId(null);
    setFormError(null);
  };

  const openNewModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (d: DeliveryRecord) => {
    setEditingDelivery(d);
    setCustomerName(d.customer_name || '');
    setCustomerPhone(d.customer_phone || '');
    setDeliveryAddress(d.delivery_address || '');
    setTransportType(d.transport_type || shippingConfig.defaultMethod);
    setDriverName(d.driver_name || '');
    setVehiclePlate(d.vehicle_plate || '');
    setItemsSummary(d.items_summary || '');
    setShippingCost(d.shipping_cost ? String(d.shipping_cost) : '');
    setOrderTotal(d.order_total ? String(d.order_total) : '');
    setCargoProductSearch('');
    setPaymentStatus(d.payment_status === 'cod' ? 'cod' : 'paid');
    setScheduledDate(d.scheduled_date || getLocalDateStr());
    setNotes(d.notes || '');
    setLinkedSaleId(d.sale_id || null);
    setLinkedOrderId(d.order_id || null);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness?.id) return;
    if (!customerName.trim() || !deliveryAddress.trim()) {
      setFormError('El nombre del cliente y la dirección/destino son obligatorios.');
      return;
    }

    try {
      setSaving(true);
      setFormError(null);
      const payload = {
        business_id: activeBusiness.id,
        user_id: user?.id || null,
        sale_id: linkedSaleId,
        order_id: linkedOrderId,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim() || null,
        delivery_address: deliveryAddress.trim(),
        transport_type: transportType.trim() || shippingConfig.defaultMethod,
        driver_name: driverName.trim() || null,
        vehicle_plate: vehiclePlate.trim() || null,
        items_summary: itemsSummary.trim() || null,
        shipping_cost: parseFloat(shippingCost) || 0,
        order_total: parseFloat(orderTotal) || 0,
        payment_status: paymentStatus,
        scheduled_date: scheduledDate || getLocalDateStr(),
        notes: notes.trim() || null,
      };

      if (editingDelivery) {
        const { error } = await supabase.from('deliveries').update(payload).eq('id', editingDelivery.id);
        if (error) throw error;
        appNotify('Envío actualizado correctamente.', 'success', 'Envío actualizado');
      } else {
        const deliveryNumber = `ENV-${Math.floor(1000 + Math.random() * 9000)}`;
        const { error } = await supabase.from('deliveries').insert({
          ...payload,
          delivery_number: deliveryNumber,
          status: 'pending',
        });
        if (error) throw error;
        appNotify(`Envío ${deliveryNumber} programado correctamente.`, 'success', 'Envío registrado');
      }

      setIsModalOpen(false);
      resetForm();
      await fetchDeliveries();
    } catch (err: any) {
      setFormError(err?.message || 'Error al guardar el envío.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeStatus = async (d: DeliveryRecord, nextStatus: 'in_transit' | 'delivered' | 'cancelled') => {
    try {
      const updateObj: any = { status: nextStatus };
      if (nextStatus === 'in_transit') updateObj.dispatched_at = new Date().toISOString();
      if (nextStatus === 'delivered') {
        updateObj.delivered_at = new Date().toISOString();
        updateObj.payment_status = 'paid';
      }

      const { error } = await supabase.from('deliveries').update(updateObj).eq('id', d.id);
      if (error) throw error;

      // Si es contraentrega ligado a un pedido de WhatsApp, completarlo y registrar la venta
      if (nextStatus === 'delivered' && d.order_id && activeBusiness?.id) {
        try {
          const { data: order } = await supabase
            .from('catalog_orders')
            .select('*')
            .eq('id', d.order_id)
            .maybeSingle();

          if (order && order.status !== 'paid' && !order.sale_id) {
            let resolvedCustomerId: string | null = null;
            const cleanName = String(order.customer_name || d.customer_name || 'Consumidor Final').trim();
            const cleanPhone = String(order.customer_phone || d.customer_phone || '').trim();
            if (cleanName && cleanName.toLowerCase() !== 'consumidor final') {
              const { data: existingCust } = await supabase
                .from('customers')
                .select('id')
                .eq('business_id', activeBusiness.id)
                .ilike('name', cleanName)
                .limit(1)
                .maybeSingle();
              if (existingCust?.id) {
                resolvedCustomerId = existingCust.id;
              } else {
                const { data: newCust } = await supabase
                  .from('customers')
                  .insert({
                    business_id: activeBusiness.id,
                    name: cleanName,
                    phone: cleanPhone || null,
                    is_active: true,
                  })
                  .select('id')
                  .maybeSingle();
                if (newCust?.id) resolvedCustomerId = newCust.id;
              }
            }

            const orderTotal = Number(order.total || d.order_total || 0);
            const invoiceNumber = `FAC-${Math.floor(100000 + Math.random() * 900000)}`;
            const { data: saleData, error: saleErr } = await supabase
              .from('sales')
              .insert({
                business_id: activeBusiness.id,
                branch_id: d.branch_id || activeBranchId || null,
                user_id: user?.id || d.user_id || null,
                customer_id: resolvedCustomerId,
                invoice_number: invoiceNumber,
                subtotal: orderTotal,
                tax: 0,
                total: orderTotal,
                payment_method: 'contraentrega',
                status: 'completed',
              })
              .select()
              .single();

            if (!saleErr && saleData) {
              const orderItems = Array.isArray(order.items) ? order.items : [];
              for (const item of orderItems) {
                if (!item?.product_id) continue;
                await supabase.from('sale_items').insert({
                  sale_id: saleData.id,
                  product_id: item.product_id,
                  quantity: Number(item.quantity || 1),
                  unit_price: Number(item.price || 0),
                  total_price: Number(item.price || 0) * Number(item.quantity || 1),
                });

                const { data: prod } = await supabase
                  .from('products')
                  .select('id, name, sale_price, stock, description, is_promo, promo_type, promo_price, promo_label, promo_gift_product_name')
                  .eq('id', item.product_id)
                  .maybeSingle();

                if (isSecondaryBranch && activeBranchId) {
                  const { data: bs } = await supabase
                    .from('branch_stocks')
                    .select('stock')
                    .eq('branch_id', activeBranchId)
                    .eq('product_id', item.product_id)
                    .maybeSingle();
                  if (bs) {
                    await upsertBranchStock({
                      businessId: activeBusiness.id,
                      branchId: activeBranchId,
                      productId: item.product_id,
                      stock: Math.max(0, Number(bs.stock || 0) - Number(item.quantity || 1)),
                    });
                  }
                } else if (prod) {
                  await supabase
                    .from('products')
                    .update({
                      stock: Math.max(0, Number(prod.stock || 0) - Number(item.quantity || 1)),
                    })
                    .eq('id', item.product_id);
                }

                if (prod && isComboProduct(prod)) {
                  const sellerLabel =
                    d.driver_name ||
                    (user?.email ? user.email.split('@')[0] : 'Repartidor');
                  const specMatch = String(item.name || '').match(/\((.+)\)$/);
                  const itemSpecs = [specMatch ? specMatch[1] : '', order.customer_note, d.notes]
                    .filter(Boolean)
                    .join(' · ');
                  await recordComboPickupEntry(supabase, {
                    businessId: activeBusiness.id,
                    branchId: d.branch_id || activeBranchId || null,
                    branchName: mainBranch?.name || 'Sucursal Principal',
                    saleId: saleData.id,
                    userId: user?.id || d.user_id || null,
                    sellerName: sellerLabel,
                    customerName: d.customer_name || 'Cliente Envío',
                    orderRef: invoiceNumber,
                    product: prod,
                    qty: Number(item.quantity || 1),
                    lineTotal: Number(item.price || 0) * Number(item.quantity || 1),
                    channel: 'Envío',
                    specs: itemSpecs || null,
                    markDelivered: true,
                  });
                }
              }

              await supabase
                .from('catalog_orders')
                .update({
                  status: 'paid',
                  payment_method: 'contraentrega',
                  sale_id: saleData.id,
                  paid_at: new Date().toISOString(),
                  confirmed_at: order.confirmed_at || new Date().toISOString(),
                  handled_by: user?.id || null,
                  handled_by_name: user?.email?.split('@')[0] || 'Vendedor',
                })
                .eq('id', order.id);

              await supabase
                .from('deliveries')
                .update({ sale_id: saleData.id, payment_status: 'paid' })
                .eq('id', d.id);
            }
          }
        } catch (syncErr) {
          console.error('Error sincronizando contraentrega con ventas:', syncErr);
        }
      }

      const label =
        nextStatus === 'in_transit' ? 'En camino' : nextStatus === 'delivered' ? 'Entregado' : 'Cancelado';
      appNotify(
        nextStatus === 'delivered' && d.order_id
          ? `Envío ${d.delivery_number} Entregado: pedido marcado como Completado y Pagado (Contraentrega) y registrado en Ventas.`
          : `Envío ${d.delivery_number} marcado como ${label}.`,
        'success',
        'Estado actualizado'
      );
      await fetchDeliveries();
    } catch (err: any) {
      appNotify(err?.message || 'No se pudo actualizar el estado.', 'error', 'Error');
    }
  };

  const handleDeleteDelivery = async () => {
    if (!deliveryToDelete) return;
    try {
      setDeleting(true);
      const { error } = await supabase.from('deliveries').delete().eq('id', deliveryToDelete.id);
      if (error) throw error;
      setDeliveryToDelete(null);
      await fetchDeliveries();
    } catch (err: any) {
      appNotify(err?.message || 'Error al eliminar envío.', 'error', 'Error');
    } finally {
      setDeleting(false);
    }
  };

  const handleNotifyWhatsApp = (d: DeliveryRecord) => {
    const cleanPhone = (d.customer_phone || '').replace(/\D/g, '');
    if (!cleanPhone) {
      appNotify('Este envío no tiene un número de teléfono registrado.', 'warning', 'Sin teléfono');
      return;
    }
    const statusText =
      d.status === 'delivered'
        ? 'fue ENTREGADO'
        : d.status === 'in_transit'
        ? `salió EN CAMINO en ${d.transport_type}${d.driver_name ? ` (Chofer/Repartidor: ${d.driver_name})` : ''}`
        : `está PROGRAMADO para envío en ${d.transport_type}`;

    const msg = [
      `¡Hola ${d.customer_name}! 👋`,
      `Te informamos desde *${activeBusiness?.name || 'nuestra tienda'}* que tu envío *${d.delivery_number}* ${statusText}.`,
      `📍 *Destino:* ${d.delivery_address}`,
      d.items_summary ? `📦 *Detalle:* ${d.items_summary}` : '',
      d.payment_status === 'cod'
        ? `💵 *Monto a cobrar al entregar:* Bs ${(Number(d.order_total || 0) + Number(d.shipping_cost || 0)).toFixed(2)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const fullPhone = cleanPhone.length <= 8 ? `591${cleanPhone}` : cleanPhone;
    window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const metrics = useMemo(() => {
    const pending = deliveries.filter((d) => d.status === 'pending').length;
    const inTransit = deliveries.filter((d) => d.status === 'in_transit').length;
    const delivered = deliveries.filter((d) => d.status === 'delivered').length;
    const totalShipping = deliveries
      .filter((d) => d.status !== 'cancelled')
      .reduce((acc, d) => acc + Number(d.shipping_cost || 0), 0);
    return { pending, inTransit, delivered, totalShipping };
  }, [deliveries]);

  const filteredDeliveries = useMemo(() => {
    const todayStr = getLocalDateStr();
    const yesterdayStr = getRelativeDateStr(1);
    const daysAgoStr = getRelativeDateStr(daysAgo);
    const currentMonthPrefix = todayStr.slice(0, 7);

    return deliveries.filter((d) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        d.delivery_number.toLowerCase().includes(q) ||
        d.customer_name.toLowerCase().includes(q) ||
        (d.customer_phone || '').toLowerCase().includes(q) ||
        (d.driver_name || '').toLowerCase().includes(q) ||
        (d.items_summary || '').toLowerCase().includes(q) ||
        d.delivery_address.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'all' || d.status === statusFilter;

      let matchesPeriod = true;
      const dDate = d.scheduled_date || getLocalDateStr(new Date(d.created_at));
      if (periodFilter === 'today') matchesPeriod = dDate === todayStr;
      else if (periodFilter === 'yesterday') matchesPeriod = dDate === yesterdayStr;
      else if (periodFilter === 'days_ago') matchesPeriod = dDate === daysAgoStr;
      else if (periodFilter === 'month') matchesPeriod = dDate.slice(0, 7) === currentMonthPrefix;
      else if (periodFilter === 'custom') {
        if (dateFrom && dDate < dateFrom) matchesPeriod = false;
        if (dateTo && dDate > dateTo) matchesPeriod = false;
      }

      return matchesSearch && matchesStatus && matchesPeriod;
    });
  }, [deliveries, search, statusFilter, periodFilter, daysAgo, dateFrom, dateTo]);

  const escapeHtml = (str: string) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const handlePrintSingleGuidePDF = (d: DeliveryRecord) => {
    const statusLabel =
      d.status === 'pending'
        ? 'POR DESPACHAR'
        : d.status === 'in_transit'
        ? 'EN CAMINO'
        : d.status === 'delivered'
        ? 'ENTREGADO'
        : 'CANCELADO';

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Guia_Envio_${escapeHtml(d.delivery_number)}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; color: #0f172a; margin: 0; font-size: 11.5px; line-height: 1.45; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .card { max-width: 720px; margin: 0 auto; border: 1.5px solid #cbd5e1; border-radius: 14px; overflow: hidden; }
    .top { background: linear-gradient(135deg, #0f172a, #1e293b); color: #fff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center; }
    .top h1 { margin: 0; font-size: 18px; font-weight: 800; }
    .top p { margin: 2px 0 0; font-size: 11px; color: #cbd5e1; }
    .pill { background: #0284c7; color: #fff; padding: 4px 10px; border-radius: 8px; font-size: 11px; font-weight: 800; font-family: monospace; }
    .body { padding: 20px 22px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; }
    .box.full { grid-column: 1 / -1; }
    .box label { display: block; font-size: 9px; text-transform: uppercase; font-weight: 800; color: #64748b; margin-bottom: 3px; }
    .box strong { font-size: 12px; color: #0f172a; }
    .totals { background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 12px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; margin-top: 12px; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 46px; }
    .sig { border-top: 1px solid #94a3b8; text-align: center; padding-top: 6px; font-size: 10px; color: #475569; font-weight: 600; }
    .foot { margin-top: 18px; text-align: center; font-size: 9.5px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="card">
    <div class="top">
      <div>
        <h1>${escapeHtml(activeBusiness?.name || 'Mi Negocio')}</h1>
        <p>Guía de Envío / Control de Carga (${escapeHtml(shippingConfig.label)})</p>
      </div>
      <div class="pill">${escapeHtml(d.delivery_number)} · ${statusLabel}</div>
    </div>
    <div class="body">
      <div class="grid">
        <div class="box">
          <label>Cliente / Destinatario</label>
          <strong>${escapeHtml(d.customer_name)}</strong>
          <div style="font-size:10.5px;color:#475569;margin-top:2px;">Tel: ${escapeHtml(d.customer_phone || 'No especificado')}</div>
        </div>
        <div class="box">
          <label>Transporte y Chofer / Repartidor</label>
          <strong>${escapeHtml(d.transport_type)}</strong>
          <div style="font-size:10.5px;color:#475569;margin-top:2px;">
            ${escapeHtml(d.driver_name || 'Sin asignar')}${d.vehicle_plate ? ` · ${escapeHtml(d.vehicle_plate)}` : ''}
          </div>
        </div>
        <div class="box full">
          <label>Dirección / Destino de Entrega</label>
          <strong>${escapeHtml(d.delivery_address)}</strong>
          <div style="font-size:10px;color:#64748b;margin-top:2px;">Fecha programada: ${escapeHtml(d.scheduled_date)}</div>
        </div>
        <div class="box full">
          <label>Detalle de Carga / Productos a Entregar</label>
          <strong>${escapeHtml(d.items_summary || 'Sin detalle especificado')}</strong>
        </div>
      </div>

      <div class="totals">
        <div>
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#0369a1;">Condición de Pago</div>
          <div style="font-size:11.5px;font-weight:700;">
            ${d.payment_status === 'cod' ? 'COBRAR AL ENTREGAR (Contraentrega)' : 'YA PAGADO'}
          </div>
        </div>
        <div style="text-align:right;font-family:monospace;">
          <div style="font-size:10px;color:#475569;">Pedido: Bs ${Number(d.order_total || 0).toFixed(2)} · Flete: Bs ${Number(d.shipping_cost || 0).toFixed(2)}</div>
          <div style="font-size:17px;font-weight:900;color:#0369a1;">
            ${d.payment_status === 'cod' ? `Cobrar: Bs ${(Number(d.order_total || 0) + Number(d.shipping_cost || 0)).toFixed(2)}` : `Flete: Bs ${Number(d.shipping_cost || 0).toFixed(2)}`}
          </div>
        </div>
      </div>

      ${d.notes ? `<p style="margin-top:12px;font-size:10.5px;color:#475569;background:#f8fafc;padding:8px 12px;border-radius:8px;border:1px solid #e2e8f0;"><strong>Observaciones:</strong> ${escapeHtml(d.notes)}</p>` : ''}

      <div class="sigs">
        <div class="sig">Despachado por / Chofer (${escapeHtml(d.driver_name || 'Repartidor')})</div>
        <div class="sig">Recibido Conforme (${escapeHtml(d.customer_name)})</div>
      </div>

      <div class="foot">Documento generado por Komerz POS · Puedes guardarlo como PDF desde el diálogo de impresión</div>
    </div>
  </div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=850,height=760');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => { win.print(); }, 250);
    }
  };

  const handlePrintDeliveriesReportPDF = () => {
    const rowsHtml =
      filteredDeliveries.length === 0
        ? `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:18px;">No hay envíos registrados en el filtro seleccionado.</td></tr>`
        : filteredDeliveries
            .map((d, idx) => `
              <tr>
                <td style="color:#64748b;">${idx + 1}</td>
                <td style="font-family:monospace;font-weight:700;">${escapeHtml(d.delivery_number)}<br/><span style="font-size:9px;color:#64748b;">${escapeHtml(d.scheduled_date)}</span></td>
                <td><strong>${escapeHtml(d.customer_name)}</strong>${d.customer_phone ? `<br/><span style="font-size:9.5px;color:#64748b;">${escapeHtml(d.customer_phone)}</span>` : ''}</td>
                <td><strong>${escapeHtml(d.transport_type)}</strong>${d.driver_name ? `<br/><span style="font-size:9.5px;color:#64748b;">${escapeHtml(d.driver_name)}</span>` : ''}</td>
                <td>${escapeHtml(d.delivery_address)}<br/><span style="font-size:9.5px;color:#475569;">${escapeHtml(d.items_summary || '')}</span></td>
                <td>${d.status === 'delivered' ? 'Entregado' : d.status === 'in_transit' ? 'En Camino' : d.status === 'cancelled' ? 'Cancelado' : 'Por Despachar'}</td>
                <td class="num bold">Bs ${Number(d.shipping_cost || 0).toFixed(2)}</td>
              </tr>
            `)
            .join('');

    const totalFletes = filteredDeliveries.reduce((a, d) => a + Number(d.shipping_cost || 0), 0);
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Reporte_Envios_${escapeHtml((activeBusiness?.name || 'Komerz').replace(/\s+/g, '_'))}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; color: #0f172a; margin: 0; font-size: 10.5px; line-height: 1.45; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 16px; }
    .brand h1 { margin: 0; font-size: 20px; font-weight: 800; color: #0c4a6e; }
    .brand p { margin: 3px 0 0; color: #475569; font-size: 11px; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    th { background: #f1f5f9; color: #475569; font-size: 9px; text-transform: uppercase; font-weight: 800; text-align: left; padding: 7px 8px; border-bottom: 1px solid #cbd5e1; }
    td { padding: 6px 8px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
    .num { text-align: right; font-family: monospace; white-space: nowrap; }
    .bold { font-weight: 800; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <h1>${escapeHtml(activeBusiness?.name || 'Mi Negocio')}</h1>
      <p>Reporte de Envíos y Despachos (${escapeHtml(shippingConfig.label)})</p>
    </div>
    <div style="text-align:right;font-size:10px;color:#334155;">
      <div><strong>Total Envíos:</strong> ${filteredDeliveries.length}</div>
      <div><strong>Impreso:</strong> ${new Date().toLocaleDateString('es-BO')} ${new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:24px;">#</th>
        <th style="width:82px;">N° Envío</th>
        <th style="width:115px;">Cliente</th>
        <th style="width:105px;">Transporte</th>
        <th>Dirección y Carga</th>
        <th style="width:82px;">Estado</th>
        <th style="width:74px;text-align:right;">Flete</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
    ${filteredDeliveries.length > 0 ? `
    <tfoot>
      <tr style="background:#f0f9ff;font-weight:800;">
        <td colspan="6" style="text-align:right;padding:8px;">TOTAL FLETES (${filteredDeliveries.length} envíos):</td>
        <td class="num" style="padding:8px;color:#0369a1;">Bs ${totalFletes.toFixed(2)}</td>
      </tr>
    </tfoot>` : ''}
  </table>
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

  const getStatusBadge = (status: string) => {
    if (status === 'delivered') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-600 text-white shadow-xs">✓ Entregado</span>;
    }
    if (status === 'in_transit') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-sky-100 text-sky-800 border border-sky-300 dark:bg-sky-950/60 dark:text-sky-300">🚚 En Camino</span>;
    }
    if (status === 'cancelled') {
      return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-950/60 dark:text-rose-300">Cancelado</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300">⏳ Por Despachar</span>;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-600 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-sky-600/20">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-100 tracking-tight">
                Envíos y Despachos
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-[10px] font-black">
                {shippingConfig.label}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
              Controla entregas, transportes, cargas y despachos de tu negocio
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handlePrintDeliveriesReportPDF}
            className="px-3.5 py-2.5 rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-xs font-black flex items-center gap-2 cursor-pointer transition-all shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir PDF</span>
          </button>

          <Button
            onClick={openNewModal}
            className="bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white shadow-md shadow-sky-600/20 rounded-xl px-4 py-2.5 text-xs font-black flex items-center gap-2 cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Envío</span>
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-100">Por Despachar</span>
            <Clock className="w-5 h-5 text-white/80" />
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono mt-2">{metrics.pending}</div>
          <p className="text-[10px] text-amber-100 font-bold mt-0.5">Pendientes de salida</p>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-sky-100">En Camino</span>
            <Navigation className="w-5 h-5 text-white/80" />
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono mt-2">{metrics.inTransit}</div>
          <p className="text-[10px] text-sky-100 font-bold mt-0.5">En ruta de entrega</p>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-100">Entregados</span>
            <CheckCircle2 className="w-5 h-5 text-white/80" />
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono mt-2">{metrics.delivered}</div>
          <p className="text-[10px] text-emerald-100 font-bold mt-0.5">Completados con éxito</p>
        </div>

        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-lg shadow-purple-500/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-purple-100">Total Fletes</span>
            <DollarSign className="w-5 h-5 text-white/80" />
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono mt-2 truncate">Bs {metrics.totalShipping.toFixed(2)}</div>
          <p className="text-[10px] text-purple-100 font-bold mt-0.5">Costo de envíos</p>
        </div>
      </div>

      {/* Filtros */}
      <Card className="p-3 sm:p-4 rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por cliente, chofer, N° envío, dirección o carga..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 text-xs font-bold rounded-xl border border-slate-200 dark:border-zinc-700 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex items-center flex-wrap gap-1 bg-slate-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-slate-200 dark:border-zinc-700/60 text-xs font-bold">
            {([
              { id: 'all', label: 'Todos' },
              { id: 'pending', label: 'Por Despachar' },
              { id: 'in_transit', label: 'En Camino' },
              { id: 'delivered', label: 'Entregados' },
              { id: 'cancelled', label: 'Cancelados' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-zinc-900 text-sky-700 dark:text-sky-400 shadow-xs font-black'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center flex-wrap gap-1 bg-slate-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-slate-200 dark:border-zinc-700/60 text-xs font-bold">
            <button type="button" onClick={() => setPeriodFilter('today')} className={`px-3 py-1 rounded-lg cursor-pointer ${periodFilter === 'today' ? 'bg-white dark:bg-zinc-900 text-sky-700 font-black shadow-xs' : 'text-slate-500'}`}>Hoy</button>
            <button type="button" onClick={() => setPeriodFilter('yesterday')} className={`px-3 py-1 rounded-lg cursor-pointer ${periodFilter === 'yesterday' ? 'bg-white dark:bg-zinc-900 text-sky-700 font-black shadow-xs' : 'text-slate-500'}`}>Ayer</button>
            <select
              value={periodFilter === 'days_ago' ? String(daysAgo) : ''}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 1 && v <= 7) { setDaysAgo(v); setPeriodFilter('days_ago'); }
              }}
              className={`px-2.5 py-1 rounded-lg cursor-pointer focus:outline-none ${periodFilter === 'days_ago' ? 'bg-white dark:bg-zinc-900 text-sky-700 font-black shadow-xs' : 'bg-transparent text-slate-600 dark:text-zinc-300'}`}
            >
              <option value="">Hace días...</option>
              {[1,2,3,4,5,6,7].map((d) => <option key={d} value={d}>Hace {d} {d === 1 ? 'día' : 'días'}</option>)}
            </select>
            <button type="button" onClick={() => setPeriodFilter('month')} className={`px-3 py-1 rounded-lg cursor-pointer ${periodFilter === 'month' ? 'bg-white dark:bg-zinc-900 text-sky-700 font-black shadow-xs' : 'text-slate-500'}`}>Este Mes</button>
            <button type="button" onClick={() => setPeriodFilter('all')} className={`px-3 py-1 rounded-lg cursor-pointer ${periodFilter === 'all' ? 'bg-white dark:bg-zinc-900 text-sky-700 font-black shadow-xs' : 'text-slate-500'}`}>Todos</button>
            <button type="button" onClick={() => setPeriodFilter('custom')} className={`px-3 py-1 rounded-lg cursor-pointer ${periodFilter === 'custom' ? 'bg-white dark:bg-zinc-900 text-sky-700 font-black shadow-xs' : 'text-slate-500'}`}>📅 Fecha</button>
          </div>

          {periodFilter === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-sky-600" />
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="text-xs font-bold bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2 py-1" />
              <span className="text-slate-400 font-black">→</span>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="text-xs font-bold bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2 py-1" />
            </div>
          )}
        </div>
      </Card>

      {/* Tabla de Envíos */}
      <Card className="overflow-hidden rounded-2xl border border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-3 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-500">Cargando envíos y despachos...</p>
          </div>
        ) : filteredDeliveries.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 flex items-center justify-center mx-auto mb-3">
              <Truck className="w-7 h-7" />
            </div>
            <h3 className="text-sm font-black text-slate-800 dark:text-zinc-200">No hay envíos en este período</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
              Programa un nuevo despacho o envíalo directo desde Pedidos por WhatsApp o Todas las Ventas.
            </p>
            <Button onClick={openNewModal} className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-black rounded-xl px-4 py-2 inline-flex items-center gap-2 cursor-pointer">
              <Plus className="w-4 h-4" /><span>Registrar Primer Envío</span>
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 dark:bg-zinc-800/40 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 border-b border-slate-100 dark:border-zinc-800">
                <tr>
                  <th className="py-3 px-4">Envío / Fecha</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Transporte / Chofer</th>
                  <th className="py-3 px-4">Dirección y Carga</th>
                  <th className="py-3 px-4 text-right">Flete / Cobro</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 font-bold">
                {filteredDeliveries.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono font-black text-sky-700 dark:text-sky-400">{d.delivery_number}</div>
                      <div className="text-[10px] text-slate-400">{d.scheduled_date}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-900 dark:text-zinc-100 font-black">{d.customer_name}</div>
                      {d.customer_phone && (
                        <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                          <Phone className="w-2.5 h-2.5" />{d.customer_phone}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[10px] font-black">
                        {d.transport_type}
                      </span>
                      {(d.driver_name || d.vehicle_plate) && (
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {d.driver_name}{d.vehicle_plate ? ` · ${d.vehicle_plate}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="text-slate-800 dark:text-zinc-200 truncate" title={d.delivery_address}>
                        <MapPin className="w-3 h-3 inline mr-1 text-rose-500" />{d.delivery_address}
                      </div>
                      {d.items_summary && (
                        <div className="text-[10px] text-slate-500 truncate mt-0.5" title={d.items_summary}>
                          {d.items_summary}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap font-mono">
                      <div className="text-slate-900 dark:text-zinc-100 font-black">Flete: Bs {Number(d.shipping_cost || 0).toFixed(2)}</div>
                      <div className={`text-[10px] ${d.payment_status === 'cod' ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {d.payment_status === 'cod' ? `Cobrar: Bs ${(Number(d.order_total || 0) + Number(d.shipping_cost || 0)).toFixed(2)}` : 'Pagado'}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getStatusBadge(d.status)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {d.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleChangeStatus(d, 'in_transit')}
                            className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-black cursor-pointer shadow-sm inline-flex items-center gap-1.5 transition-all active:scale-95"
                            title="Marcar En Camino"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Despachar</span>
                          </button>
                        )}
                        {d.status === 'in_transit' && (
                          <button
                            type="button"
                            onClick={() => handleChangeStatus(d, 'delivered')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer shadow-sm inline-flex items-center gap-1.5 transition-all active:scale-95"
                            title="Marcar Entregado"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Entregar</span>
                          </button>
                        )}
                        {d.status === 'delivered' && (
                          <span className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-black inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Entregado</span>
                          </span>
                        )}
                        {d.customer_phone && (
                          <button
                            type="button"
                            onClick={() => handleNotifyWhatsApp(d)}
                            className="p-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer"
                            title="Avisar por WhatsApp"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailDelivery(d)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 cursor-pointer"
                          title="Ver detalle / Guía PDF"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintSingleGuidePDF(d)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                          title="Imprimir Guía de Carga (PDF)"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeliveryToDelete(d)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Eliminar"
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

      {/* Modal: Nuevo / Editar Envío */}
      {isModalOpen && (
        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} className="max-w-lg p-0 overflow-hidden shadow-2xl">
          <div className="bg-gradient-to-r from-sky-600 to-blue-700 px-5 py-3.5 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Truck className="w-5 h-5 text-sky-200" />
              <div>
                <h3 className="text-sm font-black">{editingDelivery ? `Editar ${editingDelivery.delivery_number}` : 'Programar Nuevo Envío'}</h3>
                <p className="text-[10px] text-sky-100/90">Adaptado a {shippingConfig.label}</p>
              </div>
            </div>
            <button type="button" onClick={() => setIsModalOpen(false)} className="text-white/70 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
          </div>

          <form onSubmit={handleSaveDelivery} className="flex flex-col max-h-[80vh] bg-white dark:bg-zinc-900 text-xs">
            <div className="p-5 space-y-3 overflow-y-auto flex-1">
            {formError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" /><span>{formError}</span>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400 mb-1.5">
                Forma de Envío / Transporte ({shippingConfig.label}) *
              </label>
              <div className="flex flex-wrap gap-1.5 items-center">
                {allShippingMethods.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTransportType(m)}
                    className={`px-3 py-1.5 rounded-xl font-black text-[11px] border transition-all cursor-pointer ${
                      transportType === m
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:border-sky-400'
                    }`}
                  >
                    {m}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAddingMethod((v) => !v)}
                  className="px-2.5 py-1.5 rounded-xl font-black text-[11px] border border-dashed border-sky-400 text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 flex items-center gap-1 cursor-pointer"
                  title="Agregar otra forma de envío"
                >
                  <Plus className="w-3.5 h-3.5" /> Más
                </button>
              </div>
              {addingMethod && (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={newMethodName}
                    onChange={(e) => setNewMethodName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomMethod();
                      }
                    }}
                    placeholder="Ej. Mototaxi, PedidosYa, Envío Aéreo..."
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-sky-300 dark:border-zinc-700 text-xs font-bold"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomMethod}
                    className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black cursor-pointer"
                  >
                    Agregar
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400 mb-1">Cliente / Destinatario *</label>
                <input type="text" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Nombre del cliente" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 font-bold" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400 mb-1">Celular / WhatsApp</label>
                <input type="text" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Ej. 70123456" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 font-bold font-mono" />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400 mb-1">Dirección / Obra / Destino *</label>
              <input type="text" required value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder={shippingConfig.addressPlaceholder} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 font-bold" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400 mb-1">
                  {shippingConfig.driverLabel} <span className="font-semibold text-slate-400">(Opcional)</span>
                </label>
                <input type="text" value={driverName} onChange={(e) => setDriverName(e.target.value)} placeholder={shippingConfig.driverPlaceholder} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 font-bold placeholder:font-normal placeholder:text-slate-400/70" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400 mb-1">
                  {shippingConfig.vehicleLabel} <span className="font-semibold text-slate-400">(Opcional)</span>
                </label>
                <input type="text" value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} placeholder={shippingConfig.vehiclePlaceholder} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 font-bold placeholder:font-normal placeholder:text-slate-400/70" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400">
                Detalle de Carga / Productos
              </label>
              {catalogProducts.length > 0 && (
                <div className="bg-slate-50 dark:bg-zinc-800/70 border border-slate-200 dark:border-zinc-700 rounded-xl p-2 space-y-1.5">
                  <input
                    type="text"
                    value={cargoProductSearch}
                    onChange={(e) => setCargoProductSearch(e.target.value)}
                    placeholder="Buscar producto rápido para agregar al envío..."
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg placeholder:text-slate-400/80"
                  />
                  <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                    {filteredCargoProducts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleAddProductToCargo(p)}
                        className="px-2 py-0.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 hover:border-blue-500 text-[11px] font-bold text-slate-700 dark:text-zinc-200 transition-colors"
                      >
                        + {p.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <textarea rows={2} value={itemsSummary} onChange={(e) => setItemsSummary(e.target.value)} placeholder={shippingConfig.cargoPlaceholder} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 font-bold placeholder:font-normal placeholder:text-slate-400/70" />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400 mb-1">Flete / Envío (Bs)</label>
                <input type="number" min="0" step="0.01" placeholder="0" value={shippingCost} onChange={(e) => setShippingCost(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 font-bold font-mono placeholder:text-slate-400/50" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400 mb-1">Total Pedido (Bs)</label>
                <input type="number" min="0" step="0.01" placeholder="0" value={orderTotal} onChange={(e) => setOrderTotal(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 font-bold font-mono placeholder:text-slate-400/50" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400 mb-1">Fecha Envío</label>
                <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 font-bold" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'paid', label: 'Ya Pagado' },
                { id: 'cod', label: 'Cobrar al Entregar (Contraentrega)' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentStatus(opt.id)}
                  className={`py-2 px-3 rounded-xl font-black text-[11px] border cursor-pointer ${
                    paymentStatus === opt.id
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 dark:bg-zinc-800 text-slate-600 border-slate-200 dark:border-zinc-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-slate-600 dark:text-zinc-400 mb-1">Observaciones (Opcional)</label>
              <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej. Llamar antes de llegar, descargar en portón" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 font-bold" />
            </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex justify-end gap-2 flex-shrink-0">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-zinc-700 font-bold cursor-pointer hover:bg-slate-50 dark:hover:bg-zinc-800">Cancelar</button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black cursor-pointer disabled:opacity-50 shadow-sm">
                {saving ? 'Guardando...' : editingDelivery ? 'Guardar Cambios' : 'Programar Envío'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Ver Detalle (Ojito) */}
      {detailDelivery && (
        <Modal isOpen={!!detailDelivery} onClose={() => setDetailDelivery(null)} className="max-w-md p-0 overflow-hidden shadow-2xl">
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Truck className="w-5 h-5 text-sky-400" />
              <div>
                <h3 className="text-sm font-black">Envío {detailDelivery.delivery_number}</h3>
                <p className="text-[10px] text-slate-300">{detailDelivery.transport_type} · {detailDelivery.scheduled_date}</p>
              </div>
            </div>
            <button type="button" onClick={() => setDetailDelivery(null)} className="text-white/70 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <div className="p-5 space-y-3 bg-white dark:bg-zinc-900 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 space-y-1">
              <div className="font-black text-slate-900 dark:text-white flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-sky-600" />{detailDelivery.customer_name}</div>
              <div className="text-slate-500"><MapPin className="w-3.5 h-3.5 inline mr-1 text-rose-500" />{detailDelivery.delivery_address}</div>
              {detailDelivery.customer_phone && <div className="font-mono text-slate-600"><Phone className="w-3 h-3 inline mr-1" />{detailDelivery.customer_phone}</div>}
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700">
              <span className="block text-[10px] font-black uppercase text-slate-400 mb-1"><Package className="w-3 h-3 inline mr-1" />Carga / Productos</span>
              <p className="font-bold text-slate-800 dark:text-zinc-200">{detailDelivery.items_summary || 'Sin detalle'}</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700">
                <span className="block text-[10px] font-black uppercase text-slate-400">{shippingConfig.driverLabel}</span>
                <span className="font-bold">{detailDelivery.driver_name || 'Sin asignar'}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700">
                <span className="block text-[10px] font-black uppercase text-slate-400">{shippingConfig.vehicleLabel}</span>
                <span className="font-bold">{detailDelivery.vehicle_plate || '—'}</span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button type="button" onClick={() => { openEditModal(detailDelivery); setDetailDelivery(null); }} className="px-3 py-2 rounded-xl border border-slate-300 font-bold cursor-pointer">Editar</button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setDetailDelivery(null)} className="px-3 py-2 rounded-xl border border-slate-300 font-bold cursor-pointer">Cerrar</button>
                <button type="button" onClick={() => handlePrintSingleGuidePDF(detailDelivery)} className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black flex items-center gap-1.5 cursor-pointer">
                  <Printer className="w-3.5 h-3.5" /><span>Guía PDF</span>
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Confirmar Eliminar */}
      {deliveryToDelete && (
        <Modal isOpen={!!deliveryToDelete} onClose={() => setDeliveryToDelete(null)} className="max-w-sm p-5 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
          <h3 className="text-sm font-black">¿Eliminar envío {deliveryToDelete.delivery_number}?</h3>
          <div className="flex justify-center gap-2 pt-2">
            <button type="button" onClick={() => setDeliveryToDelete(null)} className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer">Cancelar</button>
            <button type="button" disabled={deleting} onClick={handleDeleteDelivery} className="px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-black cursor-pointer">
              {deleting ? 'Eliminando...' : 'Sí, eliminar'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};
