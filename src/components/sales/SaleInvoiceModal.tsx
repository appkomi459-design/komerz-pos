import React from 'react';
import { createPortal } from 'react-dom';
import { X, Store, Package, QrCode, Smartphone, Receipt } from 'lucide-react';
import { formatCurrency } from '@/utils/formatters';
import { ShareInvoiceBar } from '@/components/sales/ShareInvoiceBar';

export interface InvoiceModalItem {
  quantity: number;
  unit_price: number;
  total_price?: number;
  product?: {
    name?: string;
    sku?: string | null;
    barcode?: string | null;
    image_url?: string | null;
  } | null;
}

export interface InvoiceModalSale {
  id?: string;
  invoice_number: string;
  created_at: string;
  customer_name?: string | null;
  customer_nit?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  cashier_name?: string | null;
  payment_method?: string | null;
  subtotal: number;
  tax: number;
  total: number;
  items?: InvoiceModalItem[];
}

export interface InvoiceModalBusiness {
  name?: string | null;
  logo_url?: string | null;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  currency?: string | null;
}

interface SaleInvoiceModalProps {
  sale: InvoiceModalSale | null;
  business: InvoiceModalBusiness | null | undefined;
  receiptFooter?: string | null;
  onClose: () => void;
}

const PRINT_COLORS = [
  { hex: '#6d28d9', label: 'Púrpura Real',      gradient: 'linear-gradient(135deg, #6d28d9 0%, #4c1d95 100%)' },
  { hex: '#be123c', label: 'Rojo Carmesí',      gradient: 'linear-gradient(135deg, #be123c 0%, #9f1239 100%)' },
  { hex: '#0369a1', label: 'Azul Oceánico',     gradient: 'linear-gradient(135deg, #0369a1 0%, #0c4a6e 100%)' },
  { hex: '#047857', label: 'Verde Esmeralda',   gradient: 'linear-gradient(135deg, #047857 0%, #064e3b 100%)' },
  { hex: '#c2410c', label: 'Naranja Volcánico', gradient: 'linear-gradient(135deg, #c2410c 0%, #9a3412 100%)' },
  { hex: '#db2777', label: 'Rosa Fucsia',       gradient: 'linear-gradient(135deg, #db2777 0%, #9d174d 100%)' },
  { hex: '#0f766e', label: 'Teal Profundo',     gradient: 'linear-gradient(135deg, #0f766e 0%, #134e4a 100%)' },
  { hex: '#7c2d12', label: 'Marrón Vino',       gradient: 'linear-gradient(135deg, #7c2d12 0%, #431407 100%)' },
  { hex: '#1d4ed8', label: 'Azul Zafiro',       gradient: 'linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%)' },
  { hex: '#b45309', label: 'Ámbar Dorado',      gradient: 'linear-gradient(135deg, #b45309 0%, #78350f 100%)' },
  { hex: '#7e22ce', label: 'Violeta Neon',      gradient: 'linear-gradient(135deg, #7e22ce 0%, #581c87 100%)' },
  { hex: '#0f172a', label: 'Negro Elegante',    gradient: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' },
];

const getPaymentMethodLabel = (method?: string | null) => {
  if (method === 'cash') return 'Efectivo';
  if (method === 'transfer') return 'QR / Trans.';
  return 'Tarjeta';
};

export const SaleInvoiceModal: React.FC<SaleInvoiceModalProps> = ({
  sale,
  business,
  receiptFooter,
  onClose,
}) => {
  if (!sale) return null;

  const savedColor = typeof window !== 'undefined' ? localStorage.getItem('komi_print_color') || '#6d28d9' : '#6d28d9';
  const activePrintColor = PRINT_COLORS.find((c) => c.hex === savedColor) || PRINT_COLORS[0];
  const currency = business?.currency || 'BOB';
  const cashierDisplay = sale.cashier_name || 'Vendedor';

  const handlePrintFormalInvoice = () => {
    const win = window.open('', '_blank', 'width=950,height=800');
    if (!win) return;

    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
      (typeof window !== 'undefined' ? window.location.origin : '') + '/factura/' + sale.invoice_number
    )}`;
    const dateStr = new Date(sale.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = new Date(sale.created_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Factura ${sale.invoice_number} - ${business?.name || 'Komerz POS'}</title>
        <style>
          @page { size: letter portrait; margin: 12mm 14mm; }
          * {
            margin: 0; padding: 0; box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            color: #0f172a; background: #ffffff; font-size: 11px; line-height: 1.4;
          }
          .invoice-container { max-width: 780px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 18px; overflow: hidden; }
          .header-banner {
            background: ${activePrintColor.gradient} !important;
            color: #ffffff; padding: 18px 24px;
            display: flex; align-items: center; justify-content: space-between; gap: 16px;
          }
          .logo-box { width: 58px; height: 58px; border-radius: 14px; object-fit: cover; display: block; box-shadow: 0 4px 14px rgba(0,0,0,0.28); flex-shrink: 0; }
          .avatar-box {
            width: 58px; height: 58px; border-radius: 12px;
            background: rgba(255,255,255,0.22); border: 3px solid rgba(255,255,255,0.4);
            display: flex; align-items: center; justify-content: center;
            font-size: 26px; font-weight: 900; color: #ffffff; flex-shrink: 0;
          }
          .badge-official {
            background: rgba(255,255,255,0.22); border: 1px solid rgba(255,255,255,0.4);
            color: #ffffff; font-size: 9px; font-weight: 800; letter-spacing: 1.5px;
            text-transform: uppercase; padding: 3px 12px; border-radius: 20px; display: inline-block; margin-bottom: 4px;
          }
          .biz-name { font-size: 22px; font-weight: 900; line-height: 1.1; color: #ffffff; }
          .biz-sub { font-size: 10px; color: rgba(255,255,255,0.8); margin-top: 3px; }
          .inv-pill {
            background: rgba(255,255,255,0.25); border: 1px solid rgba(255,255,255,0.4);
            color: #ffffff; font-size: 13px; font-weight: 900; font-family: monospace;
            padding: 6px 16px; border-radius: 20px; display: inline-block; margin-bottom: 4px;
          }
          .inv-meta { font-size: 10px; color: rgba(255,255,255,0.8); text-align: right; }
          .body-pad { padding: 20px 24px; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; }
          .info-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 14px; }
          .card-title { font-size: 9px; font-weight: 900; letter-spacing: 1.5px; text-transform: uppercase; color: #059669; margin-bottom: 4px; }
          .card-main { font-size: 13px; font-weight: 800; color: #0f172a; }
          .card-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
          .items-table { width: 100%; border-collapse: separate; border-spacing: 0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; margin-bottom: 18px; }
          .items-table th {
            background: #f1f5f9; color: #475569; font-size: 9px; font-weight: 900; letter-spacing: 1px;
            text-transform: uppercase; padding: 9px 12px; text-align: left; border-bottom: 1px solid #e2e8f0;
          }
          .items-table td { padding: 9px 12px; border-top: 1px solid #f1f5f9; vertical-align: middle; font-size: 11px; }
          .items-table tr:first-child td { border-top: none; }
          .cant-badge { display: inline-block; font-weight: 900; color: #0f172a; background: #f1f5f9; border: 1px solid #e2e8f0; padding: 2px 7px; border-radius: 6px; font-size: 11px; }
          .prod-img { width: 42px; height: 42px; border-radius: 8px; object-fit: cover; border: 1px solid #cbd5e1; flex-shrink: 0; background: #f8fafc; }
          .prod-avatar { width: 42px; height: 42px; border-radius: 8px; background: #f1f5f9; border: 1px solid #cbd5e1; display: flex; align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0; }
          .prod-name { font-weight: 800; font-size: 12px; color: #0f172a; line-height: 1.2; }
          .prod-sku { font-family: monospace; font-size: 10px; color: #64748b; margin-top: 2px; }
          .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: end; margin-bottom: 16px; }
          .cert-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; display: flex; align-items: center; gap: 12px; }
          .qr-code-img { width: 72px; height: 72px; border-radius: 8px; border: 1px solid #cbd5e1; background: #ffffff; padding: 2px; flex-shrink: 0; }
          .totals-wrap { display: flex; flex-direction: column; gap: 4px; }
          .tot-line { display: flex; justify-content: space-between; font-size: 11px; color: #475569; }
          .tot-line strong { color: #0f172a; font-family: monospace; }
          .tot-final-bar {
            background: linear-gradient(135deg, #064e3b 0%, #047857 100%) !important;
            color: #ffffff; padding: 10px 14px; border-radius: 10px;
            display: flex; justify-content: space-between; align-items: center;
            font-size: 13px; font-weight: 900; margin-top: 6px;
          }
          .footer-text { text-align: center; font-size: 10px; color: #64748b; font-style: italic; border-top: 1px solid #e2e8f0; padding-top: 12px; }
        </style>
      </head>
      <body>
        <div class="invoice-container">
          <div class="header-banner">
            <div style="display: flex; align-items: center; gap: 14px;">
              ${business?.logo_url ? `
                <img src="${business.logo_url}" alt="Logo" class="logo-box" />
              ` : `
                <div class="avatar-box">
                  ${(business?.name || 'K').charAt(0).toUpperCase()}
                </div>
              `}
              <div>
                <div class="badge-official">
                  Factura Oficial · ${(business?.name || 'Mi Negocio').toUpperCase()}
                </div>
                <div class="biz-name">${business?.name || 'Mi Negocio'}</div>
                <div class="biz-sub">
                  ${business?.address ? business.address + (business.city ? ' · ' + business.city : '') + ' · ' : ''}
                  ${business?.phone ? 'Tel: ' + business.phone : 'Comprobante Oficial de Entrega'}
                </div>
              </div>
            </div>

            <div style="text-align: right; flex-shrink: 0;">
              <div class="inv-pill">${sale.invoice_number}</div>
              <div class="inv-meta">${dateStr} · ${timeStr}</div>
            </div>
          </div>

          <div class="body-pad">
            <div class="info-grid">
              <div class="info-card">
                <div class="card-title">Datos del Cliente</div>
                <div class="card-main">${sale.customer_name || 'Consumidor Final'}</div>
                <div class="card-sub">NIT / CI: ${sale.customer_nit || 'S/N'}</div>
              </div>
              <div class="info-card" style="text-align: right;">
                <div class="card-title">Datos de Emisión</div>
                <div class="card-sub">Cajero: <strong style="color: #0f172a;">${cashierDisplay}</strong></div>
                <div class="card-sub">Método: <strong style="color: #0f172a; text-transform: capitalize;">${getPaymentMethodLabel(sale.payment_method)}</strong></div>
                <div class="card-sub">Estado: <strong style="color: #059669;">✓ Venta Confirmada</strong></div>
              </div>
            </div>

            <table class="items-table">
              <thead>
                <tr>
                  <th style="width: 55px; text-align: center;">Cant.</th>
                  <th>Producto / Detalle</th>
                  <th style="width: 100px; text-align: right;">P. Unit</th>
                  <th style="width: 110px; text-align: right;">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                ${(sale.items || []).map((item) => `
                  <tr>
                    <td style="text-align: center;">
                      <span class="cant-badge">x${item.quantity}</span>
                    </td>
                    <td>
                      <div style="display: flex; align-items: center; gap: 10px;">
                        ${item.product?.image_url ? `
                          <img src="${item.product.image_url}" alt="${item.product.name || 'Producto'}" class="prod-img" />
                        ` : `
                          <div class="prod-avatar">📦</div>
                        `}
                        <div style="min-width: 0;">
                          <div class="prod-name">${item.product?.name || 'Producto'}</div>
                          <div class="prod-sku">${item.product?.sku || item.product?.barcode || ''}</div>
                        </div>
                      </div>
                    </td>
                    <td style="text-align: right; font-family: monospace; color: #475569;">
                      ${formatCurrency(item.unit_price, currency)}
                    </td>
                    <td style="text-align: right; font-family: monospace; font-weight: 800; color: #0f172a;">
                      ${formatCurrency(item.total_price || item.unit_price * item.quantity, currency)}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <div class="summary-grid">
              <div class="cert-box">
                <img src="${qrUrl}" alt="QR Verificación" class="qr-code-img" />
                <div>
                  <div style="font-size: 10px; font-weight: 900; color: #0f172a;">COMPROBANTE VÁLIDO</div>
                  <div style="font-size: 9px; font-weight: 700; color: #059669; margin-top: 1px;">✓ Venta Registrada en Sistema</div>
                  <div style="font-size: 8px; color: #64748b; margin-top: 3px; line-height: 1.3;">
                    Escanea este código para validar la autenticidad de esta nota de venta oficial.
                  </div>
                </div>
              </div>

              <div class="totals-wrap">
                <div class="tot-line">
                  <span>Subtotal:</span>
                  <strong>${formatCurrency(sale.subtotal, currency)}</strong>
                </div>

                ${sale.tax > 0 ? `
                  <div class="tot-line">
                    <span>Impuesto (IVA):</span>
                    <strong>${formatCurrency(sale.tax, currency)}</strong>
                  </div>
                ` : ''}

                <div class="tot-final-bar">
                  <span>TOTAL A PAGAR:</span>
                  <span style="font-family: monospace;">${formatCurrency(sale.total, currency)}</span>
                </div>
              </div>
            </div>

            <div class="footer-text">
              ${receiptFooter || '"Gracias por su preferencia — Esta nota de venta avala la entrega formal de mercadería"'}
            </div>
          </div>
        </div>

        <script>
          window.addEventListener('load', function() {
            var imgs = Array.from(document.images);
            Promise.all(imgs.map(function(img) {
              if (img.complete) return Promise.resolve();
              return new Promise(function(resolve) {
                img.onload = resolve;
                img.onerror = resolve;
              });
            })).then(function() {
              setTimeout(function() {
                window.print();
              }, 250);
            });
          });
        </script>
      </body>
      </html>
    `);
    win.document.close();
  };

  const handlePrintThermalTicket = (format: '58mm' | '80mm' = '80mm') => {
    const is58 = format === '58mm';
    const win = window.open('', '_blank', `width=${is58 ? 340 : 420},height=750`);
    if (!win) return;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${is58 ? '100x100' : '120x120'}&data=${encodeURIComponent(
      (typeof window !== 'undefined' ? window.location.origin : '') + '/factura/' + sale.invoice_number
    )}`;
    const saleDate = new Date(sale.created_at);
    const dateStr = saleDate.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = saleDate.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>Ticket POS ${format} - ${sale.invoice_number}</title>
        <style>
          @page { size: ${is58 ? '58mm auto' : '80mm auto'}; margin: 0; }
          * {
            margin: 0; padding: 0; box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body {
            font-family: 'Courier New', Courier, monospace;
            font-size: ${is58 ? '10px' : '11px'}; line-height: 1.3;
            color: #000000; background: #ffffff;
            width: ${is58 ? '48mm' : '76mm'}; max-width: ${is58 ? '48mm' : '76mm'};
            margin: 0 auto;
            padding: ${is58 ? '4mm 2mm 8mm 2mm' : '6mm 4mm 14mm 4mm'};
          }
          .text-center { text-align: center; }
          .bold { font-weight: bold; }
          .biz-name { font-size: ${is58 ? '13px' : '15px'}; font-weight: 900; text-transform: uppercase; letter-spacing: 0.3px; margin-bottom: 2px; }
          .biz-sub { font-size: ${is58 ? '8.5px' : '10px'}; color: #333333; margin-bottom: 1px; }
          .divider-double { border-top: 1px dashed #000; border-bottom: 1px dashed #000; height: 3px; margin: 5px 0; }
          .divider-single { border-top: 1px dashed #000; margin: 4px 0; }
          .meta-row { display: flex; justify-content: space-between; font-size: ${is58 ? '8.5px' : '10px'}; margin-bottom: 2px; }
          .items-header { display: flex; justify-content: space-between; font-weight: bold; font-size: ${is58 ? '8.5px' : '10px'}; padding: 2px 0; }
          .item-block { margin-bottom: 4px; }
          .item-title { font-weight: bold; font-size: ${is58 ? '10px' : '11px'}; word-break: break-word; }
          .item-calc { display: flex; justify-content: space-between; font-size: ${is58 ? '8.5px' : '10px'}; padding-left: 4px; color: #222222; }
          .tot-row { display: flex; justify-content: space-between; font-size: ${is58 ? '9.5px' : '11px'}; margin-bottom: 2px; }
          .total-banner { font-size: ${is58 ? '12px' : '14px'}; font-weight: 900; display: flex; justify-content: space-between; padding: 3px 0; }
          .qr-box { margin: 6px auto 3px auto; text-align: center; }
          .qr-img { width: ${is58 ? '56px' : '72px'}; height: ${is58 ? '56px' : '72px'}; display: inline-block; }
          .footer-note { text-align: center; font-size: ${is58 ? '8px' : '9px'}; margin-top: 5px; line-height: 1.25; }
          .cut-space { height: 18px; }
        </style>
      </head>
      <body>
        ${business?.logo_url ? `
          <div style="text-align: center; margin-bottom: 6px;">
            <img src="${business.logo_url}" alt="Logo" style="max-height: ${is58 ? '38px' : '48px'}; max-width: 80%; object-fit: contain; filter: grayscale(100%);" />
          </div>
        ` : ''}
        <div class="text-center bold biz-name">${business?.name || 'MI NEGOCIO'}</div>
        ${business?.address ? `<div class="text-center biz-sub">${business.address}${business.city ? ' - ' + business.city : ''}</div>` : ''}
        ${business?.phone ? `<div class="text-center biz-sub">Tel: ${business.phone}</div>` : ''}

        <div class="divider-double"></div>

        <div class="meta-row"><span>TICKET Nº:</span><span class="bold">${sale.invoice_number}</span></div>
        <div class="meta-row"><span>FECHA:</span><span>${dateStr} ${timeStr}</span></div>
        <div class="meta-row"><span>CLIENTE:</span><span>${sale.customer_name || 'Consumidor Final'}</span></div>
        <div class="meta-row"><span>NIT/CI:</span><span>${sale.customer_nit || 'S/N'}</span></div>
        <div class="meta-row"><span>CAJERO:</span><span>${cashierDisplay}</span></div>
        <div class="meta-row"><span>PAGO:</span><span class="bold">${getPaymentMethodLabel(sale.payment_method).toUpperCase()}</span></div>

        <div class="divider-single"></div>
        <div class="items-header"><span>CANT. ARTÍCULO</span><span>TOTAL</span></div>
        <div class="divider-single"></div>

        ${(sale.items || []).map((item) => `
          <div class="item-block">
            <div class="item-title">x${item.quantity} ${item.product?.name || 'Producto'}</div>
            <div class="item-calc">
              <span>${formatCurrency(item.unit_price, currency)} c/u</span>
              <span class="bold">${formatCurrency(item.total_price || item.unit_price * item.quantity, currency)}</span>
            </div>
          </div>
        `).join('')}

        <div class="divider-single"></div>

        <div class="tot-row">
          <span>Subtotal:</span>
          <span>${formatCurrency(sale.subtotal, currency)}</span>
        </div>

        ${sale.tax > 0 ? `
          <div class="tot-row">
            <span>IVA:</span>
            <span>${formatCurrency(sale.tax, currency)}</span>
          </div>
        ` : ''}

        <div class="divider-double"></div>
        <div class="total-banner">
          <span>TOTAL PAGADO:</span>
          <span>${formatCurrency(sale.total, currency)}</span>
        </div>
        <div class="divider-double"></div>

        <div class="qr-box">
          <img src="${qrUrl}" alt="QR" class="qr-img" />
          <div style="font-size: 8px; margin-top: 2px;">COMPROBANTE VÁLIDO</div>
        </div>

        <div class="footer-note">
          ${receiptFooter || '¡Gracias por su preferencia! Conserve este comprobante.'}
        </div>

        <div class="cut-space"></div>

        <script>
          window.addEventListener('load', function() {
            var imgs = Array.from(document.images);
            Promise.all(imgs.map(function(img) {
              if (img.complete) return Promise.resolve();
              return new Promise(function(resolve) {
                img.onload = resolve;
                img.onerror = resolve;
              });
            })).then(function() {
              setTimeout(function() {
                window.print();
              }, 200);
            });
          });
        </script>
      </body>
      </html>
    `);
    win.document.close();
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="relative bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-zinc-800 overflow-hidden flex flex-col max-h-[88vh] my-auto">
        {/* Cabecera del Negocio */}
        <div
          className="relative px-5 pt-4 pb-4 shrink-0 text-white shadow-md text-center"
          style={{ background: activePrintColor.gradient }}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-black/25 hover:bg-black/40 text-white flex items-center justify-center cursor-pointer transition-colors"
            title="Cerrar ventana"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-between pr-8 mb-2.5">
            <span className="bg-white/20 border border-white/30 text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              Factura Oficial · {business?.name?.toUpperCase() || 'MI NEGOCIO'}
            </span>
            <span className="bg-white/20 border border-white/30 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full font-mono">
              {sale.invoice_number}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center text-center">
            {business?.logo_url ? (
              <div className="w-14 h-14 rounded-2xl shadow-xl flex items-center justify-center mb-1.5 overflow-hidden">
                <img
                  src={business.logo_url}
                  alt={business.name || 'Logo'}
                  className="w-full h-full object-cover scale-105"
                />
              </div>
            ) : (
              <div className="w-13 h-13 rounded-2xl bg-white/20 border-2 border-white/40 flex items-center justify-center mb-1.5 shadow-md">
                <Store className="w-6 h-6 text-white" />
              </div>
            )}

            <h2 className="text-xl font-black text-white leading-tight tracking-tight truncate max-w-full">
              {business?.name || 'Mi Negocio'}
            </h2>

            {(business?.address || business?.phone) && (
              <p className="text-white/85 text-[10px] font-medium mt-0.5 max-w-full truncate">
                {business?.address}{business?.city ? ` · ${business.city}` : ''}
                {business?.phone ? ` · Tel: ${business.phone}` : ''}
              </p>
            )}

            <span className="inline-flex items-center gap-1 mt-1.5 px-3 py-0.5 rounded-full bg-black/20 text-white/95 text-[10px] font-bold">
              📅 {new Date(sale.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })} · {new Date(sale.created_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>

        {/* Cuerpo de la Factura */}
        <div className="overflow-y-auto flex-1 px-5 py-3.5 space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5 p-3 bg-slate-50 dark:bg-zinc-800/80 rounded-2xl border border-slate-200/80 dark:border-zinc-700">
            <div>
              <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-0.5">Cliente</p>
              <p className="text-xs font-black text-slate-900 dark:text-zinc-100 truncate">
                {sale.customer_name || 'Consumidor Final'}
              </p>
              <p className="text-[10px] font-bold text-slate-500 dark:text-zinc-400">
                NIT / CI: {sale.customer_nit || 'S/N'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-0.5">Emisión</p>
              <p className="text-[10px] font-bold text-slate-700 dark:text-zinc-300">
                Cajero: <span className="font-black">{cashierDisplay}</span>
              </p>
              <p className="text-[10px] font-bold text-slate-700 dark:text-zinc-300">
                Método:{' '}
                <span className="font-black capitalize">
                  {getPaymentMethodLabel(sale.payment_method)}
                </span>
              </p>
              <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                Estado: <span className="font-black">✓ Pagado</span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-700 overflow-hidden">
            <div className="grid grid-cols-12 bg-slate-100/90 dark:bg-zinc-800 px-3 py-1.5 text-[9px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <span className="col-span-2 text-center">Cant.</span>
              <span className="col-span-6">Producto</span>
              <span className="col-span-2 text-right">P. Unit</span>
              <span className="col-span-2 text-right">Subtotal</span>
            </div>
            {(sale.items || []).map((item, i) => (
              <div
                key={i}
                className="grid grid-cols-12 px-3 py-2 text-xs border-t border-slate-100 dark:border-zinc-800 items-center"
              >
                <span className="col-span-2 font-black text-slate-700 dark:text-zinc-300 text-center">
                  x{item.quantity}
                </span>
                <div className="col-span-6 flex items-center gap-2 min-w-0 pr-1">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {item.product?.image_url ? (
                      <img
                        src={item.product.image_url}
                        alt={item.product.name || 'Producto'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-zinc-100 truncate text-xs">
                      {item.product?.name || 'Producto'}
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono truncate">
                      {item.product?.sku || item.product?.barcode || ''}
                    </p>
                  </div>
                </div>
                <span className="col-span-2 text-right font-mono text-slate-600 dark:text-zinc-400 text-[11px]">
                  {formatCurrency(item.unit_price, currency)}
                </span>
                <span className="col-span-2 text-right font-black text-slate-900 dark:text-zinc-100 font-mono">
                  {formatCurrency(item.total_price || item.unit_price * item.quantity, currency)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-end gap-3 pt-1">
            <div className="flex-shrink-0 w-16 h-16 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-dashed border-slate-300 dark:border-zinc-700 flex flex-col items-center justify-center p-1">
              <QrCode className="w-8 h-8 text-slate-400 dark:text-zinc-500" />
              <p className="text-[7.5px] font-black text-slate-400 text-center leading-tight mt-0.5">
                Comprobante Válido
              </p>
            </div>

            <div className="flex-1 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-zinc-400 font-bold">
                <span>Subtotal:</span>
                <span className="font-mono">{formatCurrency(sale.subtotal, currency)}</span>
              </div>

              {sale.tax > 0 && (
                <div className="flex justify-between text-slate-500 dark:text-zinc-500 font-bold">
                  <span>Impuesto (IVA):</span>
                  <span className="font-mono">{formatCurrency(sale.tax, currency)}</span>
                </div>
              )}

              <div className="flex justify-between font-black text-slate-900 dark:text-zinc-100 pt-1 border-t-2 border-slate-300 dark:border-zinc-700">
                <span className="text-sm uppercase tracking-wider">Total Pagado:</span>
                <span className="text-base font-mono text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(sale.total, currency)}
                </span>
              </div>
            </div>
          </div>

          <p className="text-center text-[10px] text-slate-400 dark:text-zinc-500 font-bold italic px-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
            {receiptFooter || '"Gracias por su preferencia — Esta nota de venta avala la entrega de mercadería"'}
          </p>
        </div>

        <ShareInvoiceBar
          sale={sale}
          business={business}
          accentHex={activePrintColor.hex}
          receiptFooter={receiptFooter}
        />

        {/* Footer de Acciones */}
        <div className="shrink-0 p-3 sm:p-4 border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/90 flex items-center justify-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 rounded-xl border border-slate-300 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Cerrar
          </button>

          <button
            type="button"
            onClick={() => handlePrintThermalTicket('58mm')}
            className="py-2.5 px-3 rounded-xl bg-slate-900 dark:bg-zinc-800 text-emerald-400 border border-slate-700 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer hover:bg-slate-800 transition-colors"
            title="Para mini impresoras térmicas (58mm)"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Ticket 58mm</span>
          </button>

          <button
            type="button"
            onClick={() => handlePrintThermalTicket('80mm')}
            className="py-2.5 px-3 rounded-xl bg-slate-800 dark:bg-zinc-700 text-white text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer hover:bg-slate-700 transition-colors"
            title="Para impresoras térmicas de mostrador (80mm)"
          >
            <Receipt className="w-3.5 h-3.5 text-blue-400" />
            <span>Ticket 80mm</span>
          </button>

          <button
            type="button"
            onClick={handlePrintFormalInvoice}
            className="py-2.5 px-4 rounded-xl text-white text-[10px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md active:scale-95"
            style={{ background: activePrintColor.gradient }}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Factura Color (Carta)</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
