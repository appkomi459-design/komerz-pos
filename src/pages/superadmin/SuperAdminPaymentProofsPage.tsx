import React, { useState, useEffect, useMemo } from 'react';
import {
  Receipt,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  X,
  FileText,
  Download,
  RefreshCw,
  AlertTriangle,
  Building2,
  Mail,
  Calendar,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatDate } from '@/utils/formatters';

interface PaymentProof {
  id: string;
  business_id: string;
  user_id: string | null;
  business_name: string;
  user_email: string | null;
  plan_code: 'pro' | 'enterprise';
  plan_name: string;
  billing_cycle: 'monthly' | 'yearly';
  payment_method: 'hotmart' | 'binance' | 'qr';
  amount_usd: number;
  amount_bob: number | null;
  proof_data_url: string;
  proof_filename: string | null;
  status: 'auto_activated' | 'approved' | 'rejected';
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
}

const METHOD_BADGES: Record<PaymentProof['payment_method'], { label: string; cls: string }> = {
  hotmart: { label: 'Hotmart', cls: 'bg-orange-500/15 text-orange-400 border-orange-500/30' },
  binance: { label: 'Binance Pay', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  qr: { label: 'QR Bolivia', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
};

const STATUS_BADGES: Record<PaymentProof['status'], { label: string; cls: string }> = {
  auto_activated: { label: 'Activado (Por revisar)', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  approved: { label: 'Verificado · Activo', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  rejected: { label: 'Cancelado / Rechazado', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
};

export const SuperAdminPaymentProofsPage: React.FC = () => {
  const [proofs, setProofs] = useState<PaymentProof[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'auto_activated' | 'approved' | 'rejected'>('all');
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'date' | 'all'>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [previewProof, setPreviewProof] = useState<PaymentProof | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PaymentProof | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchProofs = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const { data, error } = await supabase
        .from('payment_proofs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProofs((data || []) as PaymentProof[]);
      window.dispatchEvent(new Event('komerz:payment-proofs-updated'));
    } catch (err: any) {
      console.error('Error cargando comprobantes:', err);
      setErrorMsg(err?.message || 'No se pudieron cargar los comprobantes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProofs();

    const channel = supabase
      .channel('admin_payment_proofs')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payment_proofs' }, () => {
        fetchProofs();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const proofsByDate = useMemo(() => {
    if (dateFilter === 'all') return proofs;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    if (dateFilter === 'today') {
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      return proofs.filter((p) => {
        const d = new Date(p.created_at);
        return d >= startOfToday && d <= endOfToday;
      });
    }

    if (dateFilter === 'week') {
      const weekAgo = new Date(startOfToday);
      weekAgo.setDate(weekAgo.getDate() - 6); // últimos 7 días incluyendo hoy
      return proofs.filter((p) => new Date(p.created_at) >= weekAgo);
    }

    if (dateFilter === 'date' && selectedDate) {
      const [yy, mm, dd] = selectedDate.split('-').map(Number);
      const dayStart = new Date(yy, mm - 1, dd, 0, 0, 0, 0);
      const dayEnd = new Date(yy, mm - 1, dd, 23, 59, 59, 999);
      return proofs.filter((p) => {
        const d = new Date(p.created_at);
        return d >= dayStart && d <= dayEnd;
      });
    }

    return proofs;
  }, [proofs, dateFilter, selectedDate]);

  const stats = useMemo(() => {
    const pending = proofsByDate.filter((p) => p.status === 'auto_activated').length;
    const approved = proofsByDate.filter((p) => p.status === 'approved').length;
    const rejected = proofsByDate.filter((p) => p.status === 'rejected').length;
    return { total: proofsByDate.length, pending, approved, rejected };
  }, [proofsByDate]);

  const filtered = useMemo(() => {
    if (filter === 'all') return proofsByDate;
    return proofsByDate.filter((p) => p.status === filter);
  }, [proofsByDate, filter]);

  const handleApprove = async (proof: PaymentProof) => {
    try {
      setProcessingId(proof.id);
      setErrorMsg(null);
      const { error } = await supabase.rpc('review_payment_proof', {
        p_proof_id: proof.id,
        p_action: 'approve',
        p_reason: null,
      });
      if (error) throw error;
      await fetchProofs();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al aprobar comprobante.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    try {
      setProcessingId(rejectTarget.id);
      setErrorMsg(null);
      const { error } = await supabase.rpc('review_payment_proof', {
        p_proof_id: rejectTarget.id,
        p_action: 'reject',
        p_reason: rejectReason.trim() || 'Comprobante inválido o pago no recibido',
      });
      if (error) throw error;
      setRejectTarget(null);
      setRejectReason('');
      await fetchProofs();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al cancelar la suscripción.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-[11px] font-black uppercase tracking-wider mb-2">
            <Receipt className="w-3.5 h-3.5" />
            <span>Verificación de Pagos</span>
          </div>
          <h1 className="text-2xl font-black text-slate-950 dark:text-white tracking-tight">
            Comprobantes de Suscripción
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Los planes se activan al instante cuando el cliente sube su comprobante. Aquí puedes verificar las imágenes y cancelar cualquier suscripción con pago inválido.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchProofs}
          className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-bold flex items-center gap-2 self-start cursor-pointer transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      {/* Tarjetas resumen */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl p-4 bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-85">Por revisar</p>
          <p className="text-3xl font-black mt-1">{stats.pending}</p>
          <p className="text-[11px] opacity-85 mt-0.5">Activados esperando revisión</p>
        </div>
        <div className="rounded-2xl p-4 bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-85">Verificados</p>
          <p className="text-3xl font-black mt-1">{stats.approved}</p>
          <p className="text-[11px] opacity-85 mt-0.5">Comprobantes correctos</p>
        </div>
        <div className="rounded-2xl p-4 bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-85">Cancelados</p>
          <p className="text-3xl font-black mt-1">{stats.rejected}</p>
          <p className="text-[11px] opacity-85 mt-0.5">Suscripciones anuladas</p>
        </div>
        <div className="rounded-2xl p-4 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-85">Total enviados</p>
          <p className="text-3xl font-black mt-1">{stats.total}</p>
          <p className="text-[11px] opacity-85 mt-0.5">Historial completo</p>
        </div>
      </div>

      {/* Filtros de Período (Día / Semana / Fecha / Todos) y Estado */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white dark:bg-[#181514] border border-slate-200 dark:border-zinc-800 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 px-1.5 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-emerald-500" />
            Período:
          </span>
          {[
            { key: 'today', label: 'Hoy (Día)' },
            { key: 'week', label: 'Semana' },
            { key: 'date', label: 'Por Fecha' },
            { key: 'all', label: 'Todos' },
          ].map((dTab) => (
            <button
              key={dTab.key}
              type="button"
              onClick={() => setDateFilter(dTab.key as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                dateFilter === dTab.key
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm'
                  : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {dTab.label}
            </button>
          ))}

          {dateFilter === 'date' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: `Todos (${stats.total})` },
            { key: 'auto_activated', label: `Por revisar (${stats.pending})` },
            { key: 'approved', label: `Verificados (${stats.approved})` },
            { key: 'rejected', label: `Cancelados (${stats.rejected})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filter === tab.key
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Listado */}
      {loading && proofs.length === 0 ? (
        <div className="p-12 text-center text-sm text-slate-500 dark:text-zinc-400">
          Cargando comprobantes...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#181514] border border-slate-200 dark:border-zinc-800 rounded-3xl p-12 text-center space-y-2">
          <Receipt className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">
            No hay comprobantes en esta categoría
          </p>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Cuando tus clientes envíen una captura desde la ventana de pago, aparecerá aquí al instante.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((proof) => {
            const mBadge = METHOD_BADGES[proof.payment_method];
            const sBadge = STATUS_BADGES[proof.status];
            const isPdf = proof.proof_data_url.startsWith('data:application/pdf');
            const isBusy = processingId === proof.id;

            return (
              <div
                key={proof.id}
                className="bg-white dark:bg-[#181514] border border-slate-200 dark:border-zinc-800 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 shadow-sm"
              >
                {/* Miniatura de imagen del comprobante */}
                <button
                  type="button"
                  onClick={() => setPreviewProof(proof)}
                  className="w-full sm:w-36 h-44 rounded-2xl border border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-900 overflow-hidden relative group flex-shrink-0 cursor-pointer"
                >
                  {isPdf ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-zinc-400 p-3">
                      <FileText className="w-9 h-9 text-rose-500" />
                      <span className="text-[11px] font-bold">Archivo PDF</span>
                    </div>
                  ) : (
                    <img
                      src={proof.proof_data_url}
                      alt={`Comprobante ${proof.business_name}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  )}
                  <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="px-2.5 py-1 rounded-lg bg-white/90 text-slate-950 text-[11px] font-black flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      Ver grande
                    </span>
                  </div>
                </button>

                {/* Información y acciones */}
                <div className="flex-1 flex flex-col justify-between min-w-0 space-y-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black ${sBadge.cls}`}>
                        {sBadge.label}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black ${mBadge.cls}`}>
                        {mBadge.label}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                        <Building2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                        <span className="truncate">{proof.business_name}</span>
                      </h3>
                      {proof.user_email && (
                        <p className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5 truncate">
                          <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                          <span className="truncate">{proof.user_email}</span>
                        </p>
                      )}
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900/70 border border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-black text-slate-900 dark:text-white">
                          Plan {proof.plan_name}
                        </span>
                        <span className="text-slate-500 dark:text-zinc-400">
                          {' '}· {proof.billing_cycle === 'yearly' ? 'Anual' : 'Mensual'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-emerald-500">${proof.amount_usd} USD</span>
                        {proof.amount_bob && (
                          <span className="block text-[10px] text-slate-400">
                            (Bs {Number(proof.amount_bob).toFixed(2)})
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Enviado: {formatDate(proof.created_at)}</span>
                    </p>

                    {proof.status === 'rejected' && proof.rejection_reason && (
                      <p className="text-[11px] text-rose-500 font-semibold bg-rose-500/10 px-2.5 py-1.5 rounded-lg">
                        Motivo: {proof.rejection_reason}
                      </p>
                    )}
                  </div>

                  {/* Botones de acción */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {proof.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApprove(proof)}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Aprobar (Que siga)</span>
                      </button>
                    )}
                    {proof.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectTarget(proof);
                          setRejectReason('');
                        }}
                        className="flex-1 py-2 px-3 rounded-xl bg-rose-600/15 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-500/30 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancelar Suscripción</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Visor Grande de Comprobante */}
      {previewProof && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewProof(null)}
        >
          <div
            className="bg-white dark:bg-[#181514] border border-slate-200 dark:border-zinc-700 rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {previewProof.business_name} — Plan {previewProof.plan_name} (${previewProof.amount_usd} USD)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {METHOD_BADGES[previewProof.payment_method].label} · {previewProof.proof_filename || 'comprobante'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewProof.proof_data_url}
                  download={previewProof.proof_filename || `comprobante-${previewProof.id}.jpg`}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-emerald-500 hover:text-white transition-colors"
                  title="Descargar comprobante"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewProof(null)}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-slate-950/90 flex items-center justify-center">
              {previewProof.proof_data_url.startsWith('data:application/pdf') ? (
                <iframe
                  src={previewProof.proof_data_url}
                  title="Comprobante PDF"
                  className="w-full h-[70vh] rounded-xl bg-white"
                />
              ) : (
                <img
                  src={previewProof.proof_data_url}
                  alt="Comprobante en grande"
                  className="max-h-[72vh] max-w-full object-contain rounded-xl"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Confirmación Cancelar Suscripción */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRejectTarget(null)}
        >
          <div
            className="bg-white dark:bg-[#181514] border border-slate-200 dark:border-zinc-700 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Cancelar suscripción de {rejectTarget.business_name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                  Esto anulará su Plan {rejectTarget.plan_name} de inmediato y lo regresará a estado cancelado.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                Motivo (opcional)
              </label>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Ej. Comprobante borroso, monto incompleto o pago no recibido"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-300 cursor-pointer"
              >
                Volver
              </button>
              <button
                type="button"
                disabled={processingId === rejectTarget.id}
                onClick={handleConfirmReject}
                className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {processingId === rejectTarget.id ? 'Cancelando...' : 'Sí, cancelar plan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
