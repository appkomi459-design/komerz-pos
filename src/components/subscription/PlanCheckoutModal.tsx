import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  QrCode,
  ExternalLink,
  Upload,
  Copy,
  Check,
  AlertCircle,
  Download,
  ShoppingBag,
  Smartphone,
  CheckCircle2,
  FileText,
  Loader2,
} from 'lucide-react';
import { usePlatform } from '@/hooks/usePlatform';
import { useAuth } from '@/contexts/AuthContext';
import { useBusiness } from '@/contexts/BusinessContext';
import { supabase } from '@/integrations/supabase/client';
import { WhatsAppIcon } from '@/components/common/WhatsAppIcon';
import { BOLIVIA_PLAN_PRICES, isBoliviaBusiness } from '@/utils/planLimits';

const APP_WEB_URL = 'https://komerz-pos.vercel.app';
const WHATSAPP_NUMBER = '59178652447';
const BINANCE_PAY_ID = '749138402';
const BOB_RATE = 10; // Bs 10 por cada $1 USD

const HOTMART_CHECKOUT_URLS: Record<string, string> = {
  pro_monthly: 'https://pay.hotmart.com/X108691610E?checkoutMode=10',
  pro_yearly: 'https://pay.hotmart.com/M108692891C?checkoutMode=10',
  enterprise_monthly: 'https://pay.hotmart.com/A108693100E?checkoutMode=10',
  enterprise_yearly: 'https://pay.hotmart.com/D108693269L?checkoutMode=10',
};

type PaymentMethod = 'hotmart' | 'binance' | 'qr' | null;
type BillingCycle = 'monthly' | 'yearly' | 'lifetime';

interface PlanCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  planCode: 'pro' | 'enterprise';
  planName: string;
  billingCycle: BillingCycle;
  monthlyPrice: number;
  yearlyPrice: number;
  businessName?: string;
}

const fileToCompressedDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      if (file.size > 2 * 1024 * 1024) {
        reject(new Error('El archivo PDF no debe superar los 2 MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('No se pudo procesar la imagen.'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });

export const PlanCheckoutModal: React.FC<PlanCheckoutModalProps> = ({
  isOpen,
  onClose,
  planCode,
  planName,
  billingCycle,
  monthlyPrice,
  yearlyPrice,
  businessName,
}) => {
  const { isTWA } = usePlatform();
  const { user } = useAuth();
  const { activeBusiness, refreshBusinesses } = useBusiness();
  const isBolivia = isBoliviaBusiness(activeBusiness);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const normalizeCycle = (c: BillingCycle): BillingCycle => {
    if (isBolivia && c === 'yearly') return 'lifetime';
    if (!isBolivia && c === 'lifetime') return 'yearly';
    return c;
  };

  const [cycle, setCycle] = useState<BillingCycle>(normalizeCycle(billingCycle));
  const [method, setMethod] = useState<PaymentMethod>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedWeb, setCopiedWeb] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCycle(normalizeCycle(billingCycle));
      setMethod(null);
      setProofFile(null);
      setProofPreview(null);
      setSubmitting(false);
      setSubmitError(null);
      setSubmitted(false);
      setCopiedId(false);
      setCopiedWeb(false);
    }
  }, [isOpen, billingCycle, planCode, isBolivia]);

  useEffect(() => {
    return () => {
      if (proofPreview) URL.revokeObjectURL(proofPreview);
    };
  }, [proofPreview]);

  if (!isOpen) return null;

  const boPlan =
    planCode === 'enterprise' ? BOLIVIA_PLAN_PRICES.enterprise : BOLIVIA_PLAN_PRICES.pro;
  const isLifetime = isBolivia && cycle === 'lifetime';
  const isAnnual = !isBolivia && cycle === 'yearly';
  const totalUsd = isAnnual ? yearlyPrice : monthlyPrice;
  const totalBs = isBolivia
    ? isLifetime
      ? boPlan.lifetime
      : boPlan.monthly
    : totalUsd * BOB_RATE;
  const checkoutKey = `${planCode}_${isAnnual ? 'yearly' : 'monthly'}`;
  const hotmartUrl = HOTMART_CHECKOUT_URLS[checkoutKey];

  const handleCopyBinanceId = () => {
    navigator.clipboard?.writeText(BINANCE_PAY_ID).catch(() => {});
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofFile(file);
    setSubmitError(null);
    setSubmitted(false);
    if (file.type.startsWith('image/')) {
      setProofPreview(URL.createObjectURL(file));
    } else {
      setProofPreview(null);
    }
  };

  const buildWhatsAppUrl = () => {
    const methodLabels: Record<Exclude<PaymentMethod, null>, string> = {
      hotmart: 'Hotmart',
      binance: `Binance Pay (ID: ${BINANCE_PAY_ID})`,
      qr: `QR Bolivia (${totalBs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Bs)`,
    };
    const bizText = (businessName || activeBusiness?.name) ? ` para *${businessName || activeBusiness?.name}*` : '';
    const cycleText = isLifetime
      ? 'De por vida (Pago único)'
      : isAnnual
      ? 'Anual (12 meses)'
      : 'Mensual (1 mes)';
    const amountText = isBolivia
      ? `${totalBs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Bs`
      : `$${totalUsd} USD`;
    const msg =
      `¡Hola! Envié mi comprobante del *Plan ${planName}*${bizText} (${cycleText}) por *${method ? methodLabels[method] : ''}* (${amountText}).`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  };

  const handleSendProof = async () => {
    if (!proofFile || !method || submitting) return;

    if (!activeBusiness?.id) {
      setSubmitError('No se encontró un negocio activo. Recarga la página e intenta de nuevo.');
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError(null);

      const dataUrl = await fileToCompressedDataUrl(proofFile);

      const { error } = await supabase.rpc('submit_payment_proof_and_activate', {
        p_business_id: activeBusiness.id,
        p_business_name: businessName || activeBusiness.name || 'Mi Negocio',
        p_user_email: user?.email || null,
        p_plan_code: planCode,
        p_plan_name: planName,
        p_billing_cycle: cycle,
        p_payment_method: method,
        p_amount_usd: totalUsd,
        p_amount_bob: method === 'qr' ? totalBs : null,
        p_proof_data_url: dataUrl,
        p_proof_filename: proofFile.name,
      });

      if (error) throw error;

      await refreshBusinesses();
      setSubmitted(true);
    } catch (err: any) {
      console.error('Error al enviar comprobante:', err);
      setSubmitError(
        err?.message || 'No se pudo registrar el comprobante. Intenta nuevamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    setMethod(null);
    setSubmitted(false);
    setSubmitError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`bg-white dark:bg-[#0f131a] rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl w-full ${
          method === 'qr' && !isTWA ? 'max-w-lg' : 'max-w-md'
        } max-h-[92vh] flex flex-col overflow-hidden animate-scale-in transition-all`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="px-6 pt-5 pb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
              {isTWA
                ? `Plan ${planName}`
                : submitted
                ? '¡Suscripción activada!'
                : method === null
                ? 'Elige tu método de pago'
                : 'Completa tu pago'}
            </h2>
            {!isTWA && !submitted && (
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                Plan <strong className="text-slate-900 dark:text-white font-bold">{planName}</strong> —{' '}
                {isBolivia ? (
                  <>
                    <strong className="text-slate-900 dark:text-white font-bold">
                      {totalBs.toLocaleString('en-US')} Bs
                    </strong>{' '}
                    {isLifetime ? '· De por vida (pago único)' : 'por mes'}
                  </>
                ) : (
                  <>
                    <strong className="text-slate-900 dark:text-white font-bold">${totalUsd} USD</strong>{' '}
                    {isAnnual ? 'por año' : 'por mes'}
                  </>
                )}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-4">
          {isTWA ? (
            /* ── Vista Android / TWA ── */
            <div className="flex flex-col items-center gap-5 py-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center">
                <Smartphone className="w-8 h-8 text-emerald-600" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Gestiona tu suscripción desde la web
                </h3>
                <p className="text-[13px] text-slate-600 dark:text-zinc-400 leading-relaxed">
                  Para adquirir o renovar tu <strong>Plan {planName}</strong>, visita nuestra plataforma web desde tu navegador:
                </p>
                <div className="mt-2 p-3 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                  <p className="text-[13px] font-black text-emerald-600 dark:text-emerald-400 select-all">
                    {APP_WEB_URL}
                  </p>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-500 leading-relaxed">
                  {isBolivia
                    ? 'Una vez en la web puedes pagar con QR Bolivia en bolivianos.'
                    : 'Una vez en la web puedes pagar con Hotmart o Binance Pay.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(APP_WEB_URL).catch(() => {});
                  setCopiedWeb(true);
                  setTimeout(() => setCopiedWeb(false), 1800);
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md flex items-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                {copiedWeb ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedWeb ? 'Enlace copiado' : 'Copiar enlace de la web'}</span>
              </button>
            </div>
          ) : submitted ? (
            /* ── Confirmación de comprobante enviado y plan activado ── */
            <div className="py-4 flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Tu Plan {planName} ya está activo
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Recibimos tu comprobante correctamente. El administrador lo revisará en breve; mientras tanto ya puedes usar todas las funciones de tu plan.
                </p>
              </div>
              <div className="w-full space-y-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md cursor-pointer transition-all active:scale-95"
                >
                  Continuar usando Komerz POS
                </button>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                  <span>Avisar también por WhatsApp</span>
                </a>
              </div>
            </div>
          ) : method === null ? (
            /* ── PASO 1: Elegir ciclo + método de pago ── */
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setCycle('monthly')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    !isAnnual && !isLifetime
                      ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isBolivia ? `Mensual (${boPlan.monthly} Bs)` : `Mensual ($${monthlyPrice} USD)`}
                </button>
                {isBolivia ? (
                  <button
                    type="button"
                    onClick={() => setCycle('lifetime')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isLifetime
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    De por vida ({boPlan.lifetime.toLocaleString('en-US')} Bs)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCycle('yearly')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isAnnual
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Anual (${yearlyPrice} USD · 2 gratis)
                  </button>
                )}
              </div>

              {!isBolivia && (
                <>
                  <button
                    type="button"
                    onClick={() => setMethod('hotmart')}
                    className="w-full p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 hover:border-orange-500/70 bg-slate-50/60 dark:bg-[#151a23] hover:bg-orange-50/30 dark:hover:bg-[#191d26] flex items-center justify-between gap-3 transition-all cursor-pointer text-left group"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center flex-shrink-0">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900 dark:text-white">Hotmart</p>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">
                          Tarjeta de crédito, débito, PayPal, PIX
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-orange-500 transition-colors flex-shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setMethod('binance')}
                    className="w-full p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 hover:border-amber-500/70 bg-slate-50/60 dark:bg-[#151a23] hover:bg-amber-50/30 dark:hover:bg-[#191d26] flex items-center justify-between gap-3 transition-all cursor-pointer text-left group"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center flex-shrink-0 font-black text-lg">
                        ₿
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900 dark:text-white">Binance Pay</p>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">
                          USDT, BTC u otras criptomonedas
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-amber-400 transition-colors flex-shrink-0" />
                  </button>
                </>
              )}

              {isBolivia && (
                <button
                  type="button"
                  onClick={() => setMethod('qr')}
                  className="w-full p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 hover:border-emerald-500/70 bg-slate-50/60 dark:bg-[#151a23] hover:bg-emerald-50/30 dark:hover:bg-[#191d26] flex items-center justify-between gap-3 transition-all cursor-pointer text-left group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center flex-shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-black text-slate-900 dark:text-white">QR Bolivia</p>
                        <span className="text-[10px] font-black text-emerald-500 uppercase">BO</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        Pago QR bancario en bolivianos (BOB)
                      </p>
                    </div>
                  </div>
                </button>
              )}
            </div>
          ) : (
            /* ── PASO 2: Detalle del método elegido + adjuntar captura ── */
            <div className="space-y-4">
              {method === 'hotmart' && (
                <>
                  <a
                    href={hotmartUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black text-sm shadow-lg shadow-orange-600/20 flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Adquiere el plan aquí (${totalUsd} USD)</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 flex items-start gap-2.5 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
                    <p>
                      <strong>Importante:</strong> después de pagar en Hotmart, debes enviar{' '}
                      <strong>sí o sí</strong> la captura del comprobante desde tu dispositivo. Tu plan se activará al instante y será verificado por el administrador.
                    </p>
                  </div>
                </>
              )}

              {method === 'binance' && (
                <>
                  <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/35 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          BINANCE PAY ID
                        </p>
                        <p className="text-xl font-black text-amber-500 tracking-wide mt-0.5">
                          {BINANCE_PAY_ID}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyBinanceId}
                        className="px-3 py-2 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500 text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        {copiedId ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="pt-1 border-t border-amber-500/15">
                      <p className="text-xs text-slate-500 dark:text-zinc-400">Monto a enviar:</p>
                      <p className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                        ${totalUsd} USDT
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 flex items-start gap-2.5 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
                    <p>
                      <strong>Importante:</strong> envía el pago en Binance al Pay ID de arriba y luego adjunta{' '}
                      <strong>sí o sí</strong> la captura del comprobante desde tu dispositivo. Tu plan se activará al instante y el admin lo verificará.
                    </p>
                  </div>
                </>
              )}

              {method === 'qr' && (
                <>
                  <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-[#151a23] flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
                    <div className="bg-white p-2 rounded-2xl shadow-md flex-shrink-0">
                      <img
                        src="/qr-bolivia.png"
                        alt="QR Bolivia Komerz POS"
                        className="w-36 h-36 sm:w-40 sm:h-40 object-contain rounded-xl"
                      />
                    </div>
                    <div className="flex-1 flex flex-col items-center sm:items-start text-center sm:text-left space-y-2.5">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">Monto a pagar:</p>
                        <p className="text-2xl sm:text-3xl font-black text-emerald-500 mt-0.5 leading-none">
                          Bs {totalBs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">
                          {isLifetime ? 'Pago único · Acceso de por vida ♾️' : 'Suscripción mensual (BOB)'}
                        </p>
                      </div>
                      <a
                        href="/qr-bolivia.png"
                        download="QR-Bolivia-Komerz-POS.png"
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar QR</span>
                      </a>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 flex items-start gap-2.5 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
                    <p>
                      <strong>Importante:</strong> escanea el QR y paga desde tu app bancaria. Luego envía{' '}
                      <strong>sí o sí</strong> la captura del comprobante desde tu dispositivo. Tu plan se activará al instante y el admin lo verificará.
                    </p>
                  </div>
                </>
              )}

              {/* Zona para adjuntar captura de pago */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full p-4 rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 text-center ${
                  proofFile
                    ? 'border-emerald-500/70 bg-emerald-500/5'
                    : 'border-slate-300 dark:border-zinc-700 hover:border-emerald-500/60 bg-slate-50/40 dark:bg-zinc-900/40'
                }`}
              >
                {proofFile ? (
                  <div className="flex items-center gap-3 w-full text-left">
                    {proofPreview ? (
                      <img
                        src={proofPreview}
                        alt="Comprobante"
                        className="w-12 h-12 rounded-xl object-cover border border-emerald-500/40 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 truncate">
                        {proofFile.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {(proofFile.size / 1024).toFixed(0)} KB · Clic para cambiar archivo
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-slate-400" />
                    <p className="text-xs font-black text-slate-800 dark:text-white">
                      Adjuntar captura de pago
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      JPG, PNG o PDF desde tu dispositivo
                    </p>
                  </>
                )}
              </button>

              {submitError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 text-xs text-rose-500 font-semibold">
                  {submitError}
                </div>
              )}

              {/* Botones Volver / Enviar comprobante */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleBack}
                  className="py-2.5 px-4 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-200 font-bold text-xs cursor-pointer transition-colors disabled:opacity-50"
                >
                  Volver
                </button>
                <button
                  type="button"
                  disabled={!proofFile || submitting}
                  onClick={handleSendProof}
                  className={`py-2.5 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 ${
                    proofFile && !submitting
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md cursor-pointer active:scale-95'
                      : 'bg-emerald-900/40 text-emerald-300/50 cursor-not-allowed'
                  }`}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Activando...</span>
                    </>
                  ) : (
                    <span>Enviar comprobante</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
