import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Store,
  Printer,
  ImageDown,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Package,
  MapPin,
  Phone,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/utils/formatters';
import { WhatsAppIcon } from '@/components/common/WhatsAppIcon';
import {
  getPublicInvoiceUrl,
  openInvoiceWhatsApp,
  shareInvoiceAsImage,
  type ShareableSale,
} from '@/utils/invoiceShare';
import type { InvoiceModalBusiness } from '@/components/sales/SaleInvoiceModal';

interface PublicInvoiceData extends ShareableSale {
  business?: InvoiceModalBusiness | null;
  receipt_footer?: string | null;
}

export const PublicInvoicePage: React.FC = () => {
  const { invoiceNumber } = useParams<{ invoiceNumber: string }>();
  const [invoice, setInvoice] = useState<PublicInvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [downloadingImg, setDownloadingImg] = useState(false);

  useEffect(() => {
    const loadInvoice = async () => {
      if (!invoiceNumber) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setNotFound(false);

        const { data: rpcData, error: rpcError } = await supabase.rpc('get_public_invoice', {
          p_invoice_number: invoiceNumber,
        });

        if (!rpcError && rpcData) {
          setInvoice(rpcData as PublicInvoiceData);
          return;
        }

        // Fallback si el usuario tiene sesión abierta o aún no se aplicó el RPC
        const { data: saleData } = await supabase
          .from('sales')
          .select(
            `
            *,
            customer:customers(name, identification),
            business:businesses(name, logo_url, address, city, phone, currency),
            items:sale_items(
              quantity,
              unit_price,
              total_price,
              product:products(name, sku)
            )
          `
          )
          .eq('invoice_number', invoiceNumber)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (saleData) {
          const s: any = saleData;
          setInvoice({
            id: s.id,
            invoice_number: s.invoice_number,
            created_at: s.created_at,
            subtotal: s.subtotal,
            tax: s.tax,
            total: s.total,
            payment_method: s.payment_method,
            customer_name: s.customer?.name || 'Consumidor Final',
            customer_nit: s.customer?.identification || 'S/N',
            business: s.business || null,
            items: s.items || [],
          });
        } else {
          setNotFound(true);
        }
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    loadInvoice();
  }, [invoiceNumber]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-[#0d0e11] flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center animate-pulse mb-3 shadow-lg">
          <Receipt className="w-6 h-6" />
        </div>
        <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">
          Cargando factura digital...
        </p>
      </div>
    );
  }

  if (notFound || !invoice) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-[#0d0e11] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-8 text-center space-y-3 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h1 className="text-lg font-black text-slate-900 dark:text-white">
            Comprobante no encontrado
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
            No encontramos la factura <span className="font-mono font-bold">{invoiceNumber}</span>.
            Verifica que el enlace esté completo o solicita al comercio que te lo reenvíe.
          </p>
        </div>
      </div>
    );
  }

  const business = invoice.business;
  const currency = business?.currency || 'BOB';
  const publicUrl = getPublicInvoiceUrl(invoice.invoice_number);

  const handleDownloadPng = async () => {
    try {
      setDownloadingImg(true);
      await shareInvoiceAsImage(invoice, business, '#047857', invoice.receipt_footer);
    } finally {
      setDownloadingImg(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#0d0e11] py-6 px-4 print:bg-white print:p-0">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Barra de acciones superior (oculta al imprimir) */}
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[11px] font-black">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Comprobante Digital Verificado</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => openInvoiceWhatsApp(invoice, business)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1fb958] text-white text-xs font-black shadow-xs cursor-pointer transition-colors"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 fill-white" />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              disabled={downloadingImg}
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-200 text-xs font-bold hover:bg-slate-50 cursor-pointer transition-colors disabled:opacity-50"
            >
              <ImageDown className="w-3.5 h-3.5 text-indigo-500" />
              <span>{downloadingImg ? 'Generando...' : 'Imagen PNG'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-zinc-800 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / PDF</span>
            </button>
          </div>
        </div>

        {/* Tarjeta de Factura Digital */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-xl overflow-hidden print:shadow-none print:border-slate-300">
          {/* Encabezado */}
          <div className="bg-gradient-to-br from-emerald-700 via-emerald-800 to-slate-900 text-white p-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {business?.logo_url ? (
                <img
                  src={business.logo_url}
                  alt={business.name || 'Logo'}
                  className="w-14 h-14 rounded-2xl object-cover border-2 border-white/25 flex-shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center flex-shrink-0">
                  <Store className="w-7 h-7 text-white" />
                </div>
              )}
              <div className="min-w-0">
                <span className="inline-block px-2 py-0.5 rounded-full bg-white/15 text-[9px] font-black uppercase tracking-widest mb-1">
                  Comprobante Digital
                </span>
                <h1 className="text-lg font-black truncate leading-tight">
                  {business?.name || 'Komerz POS'}
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-emerald-100/90 mt-1">
                  {(business?.city || business?.address) && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {[business?.address, business?.city].filter(Boolean).join(', ')}
                    </span>
                  )}
                  {business?.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {business.phone}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="text-right flex-shrink-0">
              <div className="px-3 py-1 rounded-xl bg-white/15 border border-white/25 font-mono font-black text-sm">
                #{invoice.invoice_number}
              </div>
              <p className="text-[11px] text-emerald-100/80 mt-1.5 font-medium">
                {new Date(invoice.created_at).toLocaleString('es-ES', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>

          {/* Cuerpo */}
          <div className="p-6 space-y-5 text-xs">
            {/* Datos cliente y pago */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/80 dark:border-zinc-700/60">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Cliente
                </p>
                <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                  {invoice.customer_name || 'Consumidor Final'}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                  NIT / CI: {invoice.customer_nit || 'S/N'}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Método de Pago
                </p>
                <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                  {invoice.payment_method === 'cash'
                    ? 'Efectivo'
                    : invoice.payment_method === 'transfer'
                    ? 'QR / Transferencia'
                    : 'Tarjeta'}
                </p>
                <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Pagado
                </p>
              </div>
            </div>

            {/* Lista de productos */}
            <div className="border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
              <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
                <span>Detalle de Compra</span>
                <span>Subtotal</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                {(invoice.items || []).map((item, idx) => {
                  const lineTotal = item.total_price ?? item.quantity * item.unit_price;
                  return (
                    <div key={idx} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0 text-slate-500">
                          <Package className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-zinc-100 truncate">
                            {item.product?.name || 'Producto'}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {item.quantity} x {formatCurrency(item.unit_price, currency)}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-black text-slate-900 dark:text-white whitespace-nowrap">
                        {formatCurrency(lineTotal, currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Totales + QR */}
            <div className="flex items-center justify-between gap-4 pt-2">
              <div className="p-2 bg-white rounded-xl border border-slate-200 flex flex-col items-center">
                <QRCodeSVG value={publicUrl} size={74} />
                <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase">
                  Verificar
                </span>
              </div>

              <div className="flex-1 max-w-xs space-y-1.5">
                <div className="flex justify-between text-slate-500 dark:text-zinc-400 font-bold">
                  <span>Subtotal:</span>
                  <span className="font-mono">{formatCurrency(invoice.subtotal, currency)}</span>
                </div>
                {invoice.tax > 0 && (
                  <div className="flex justify-between text-slate-500 dark:text-zinc-400 font-bold">
                    <span>IVA:</span>
                    <span className="font-mono">{formatCurrency(invoice.tax, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-2 border-t-2 border-slate-200 dark:border-zinc-700">
                  <span className="text-sm font-black uppercase text-slate-900 dark:text-white">
                    Total Pagado
                  </span>
                  <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(invoice.total, currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Pie */}
            <p className="text-center text-[11px] text-slate-400 dark:text-zinc-500 italic pt-3 border-t border-slate-100 dark:border-zinc-800">
              {invoice.receipt_footer ||
                'Gracias por su preferencia — Comprobante digital generado con Komerz POS'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
