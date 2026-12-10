import { formatCurrency } from '@/utils/formatters';
import { appNotify } from '@/utils/appNotify';
import type { InvoiceModalBusiness, InvoiceModalSale } from '@/components/sales/SaleInvoiceModal';

export interface ShareableSale extends InvoiceModalSale {
  customer_phone?: string | null;
  customer_email?: string | null;
}

export function getPublicInvoiceUrl(invoiceNumber: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://komerz-pos.vercel.app';
  return `${origin}/factura/${encodeURIComponent(invoiceNumber)}`;
}

function getPaymentLabel(method?: string | null): string {
  if (method === 'cash') return 'Efectivo';
  if (method === 'transfer') return 'QR / Transferencia';
  return 'Tarjeta';
}

export function buildInvoiceWhatsAppMessage(
  sale: ShareableSale,
  business?: InvoiceModalBusiness | null
): string {
  const currency = business?.currency || 'BOB';
  const bizName = business?.name || 'Mi Negocio';
  const dateStr = new Date(sale.created_at).toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const itemLines = (sale.items || []).map((it) => {
    const lineTotal = it.total_price ?? it.quantity * it.unit_price;
    return `• ${it.quantity}x ${it.product?.name || 'Producto'} — ${formatCurrency(lineTotal, currency)}`;
  });

  const publicUrl = getPublicInvoiceUrl(sale.invoice_number);

  const lines = [
    `🧾 *COMPROBANTE DE COMPRA — ${bizName}*`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `*Factura:* #${sale.invoice_number}`,
    `*Fecha:* ${dateStr}`,
    `*Cliente:* ${sale.customer_name || 'Consumidor Final'}`,
    sale.customer_nit && sale.customer_nit !== 'S/N' ? `*NIT/CI:* ${sale.customer_nit}` : null,
    `*Pago:* ${getPaymentLabel(sale.payment_method)}`,
    ``,
    `*Detalle:*`,
    ...(itemLines.length > 0 ? itemLines : ['• Compra registrada']),
    ``,
    `*TOTAL PAGADO: ${formatCurrency(sale.total, currency)}*`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🔗 Ver factura digital:`,
    publicUrl,
    ``,
    `¡Gracias por su preferencia!`,
  ].filter((l): l is string => l !== null);

  return lines.join('\n');
}

export function openInvoiceWhatsApp(
  sale: ShareableSale,
  business?: InvoiceModalBusiness | null,
  overridePhone?: string | null
) {
  const text = encodeURIComponent(buildInvoiceWhatsAppMessage(sale, business));
  const rawPhone = (overridePhone ?? sale.customer_phone ?? '').trim();
  const cleanPhone = rawPhone.replace(/[^0-9]/g, '');

  const url = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;

  window.open(url, '_blank', 'noopener,noreferrer');
}

export function openInvoiceEmail(
  sale: ShareableSale,
  business?: InvoiceModalBusiness | null,
  overrideEmail?: string | null
) {
  const bizName = business?.name || 'Komerz POS';
  const currency = business?.currency || 'BOB';
  const email = (overrideEmail ?? sale.customer_email ?? '').trim();
  const subject = encodeURIComponent(`Factura ${sale.invoice_number} - ${bizName}`);
  const plainBody = buildInvoiceWhatsAppMessage(sale, business).replace(/\*/g, '');
  const body = encodeURIComponent(
    `${plainBody}\n\nTotal: ${formatCurrency(sale.total, currency)}`
  );

  window.location.href = `mailto:${encodeURIComponent(email)}?subject=${subject}&body=${body}`;
}

export async function copyInvoiceLink(invoiceNumber: string): Promise<boolean> {
  const url = getPublicInvoiceUrl(invoiceNumber);
  try {
    await navigator.clipboard.writeText(url);
    appNotify('El link de la factura digital se copió al portapapeles.', 'success', 'Enlace copiado');
    return true;
  } catch {
    appNotify('Copia manualmente el enlace desde la barra del navegador.', 'error', 'No se pudo copiar');
    return false;
  }
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateInvoicePngBlob(
  sale: ShareableSale,
  business?: InvoiceModalBusiness | null,
  accentHex = '#047857',
  receiptFooter?: string | null
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const currency = business?.currency || 'BOB';
  const items = sale.items || [];
  const width = 900;
  const padding = 48;
  const rowHeight = 46;
  const headerH = 168;
  const clientCardH = 128;
  const tableHeaderH = 44;
  const itemsH = Math.max(1, items.length) * rowHeight;
  const totalsH = 136;
  const footerH = 88;
  const height = headerH + 32 + clientCardH + 28 + tableHeaderH + itemsH + 28 + totalsH + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Fondo blanco
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Encabezado degradado
  const grad = ctx.createLinearGradient(0, 0, width, headerH);
  grad.addColorStop(0, accentHex);
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, headerH);

  // Nombre negocio
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
  ctx.fillText('COMPROBANTE DIGITAL', padding, 46);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText((business?.name || 'MI NEGOCIO').slice(0, 28), padding, 86);

  const subBiz = [business?.city, business?.address, business?.phone ? `Tel: ${business.phone}` : null]
    .filter(Boolean)
    .join(' · ');
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(subBiz || 'Comprobante de Venta', padding, 118);

  // N° Factura derecha
  const dateStr = new Date(sale.created_at).toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px monospace';
  ctx.fillText(`#${sale.invoice_number}`, width - padding, 80);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(dateStr, width - padding, 112);
  ctx.textAlign = 'left';

  // Tarjeta Cliente / Pago
  let y = headerH + 32;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(padding, y, width - padding * 2, clientCardH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('CLIENTE', padding + 24, y + 32);
  ctx.fillText('MÉTODO DE PAGO', width / 2 + 20, y + 32);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText((sale.customer_name || 'Consumidor Final').slice(0, 32), padding + 24, y + 64);
  ctx.fillText(getPaymentLabel(sale.payment_method), width / 2 + 20, y + 64);

  ctx.fillStyle = '#475569';
  ctx.font = '600 15px monospace';
  ctx.fillText(`NIT / CI: ${sale.customer_nit || 'S/N'}`, padding + 24, y + 96);
  if (sale.cashier_name) {
    ctx.fillText(`Atendido por: ${sale.cashier_name}`, width / 2 + 20, y + 96);
  }

  // Tabla de productos
  y += clientCardH + 28;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(padding, y, width - padding * 2, tableHeaderH, [12, 12, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('CANT.', padding + 20, y + 27);
  ctx.fillText('PRODUCTO / DESCRIPCIÓN', padding + 100, y + 27);
  ctx.textAlign = 'right';
  ctx.fillText('P. UNIT', width - padding - 160, y + 27);
  ctx.fillText('SUBTOTAL', width - padding - 20, y + 27);
  ctx.textAlign = 'left';

  y += tableHeaderH;
  if (items.length === 0) {
    ctx.fillStyle = '#64748b';
    ctx.font = 'italic 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Detalle no disponible', padding + 20, y + 28);
    y += rowHeight;
  } else {
    items.forEach((it, idx) => {
      if (idx % 2 === 1) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(padding, y, width - padding * 2, rowHeight);
      }
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding, y + rowHeight);
      ctx.lineTo(width - padding, y + rowHeight);
      ctx.stroke();

      const lineTotal = it.total_price ?? it.quantity * it.unit_price;
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(`${it.quantity}x`, padding + 20, y + 29);

      ctx.font = '600 16px system-ui, -apple-system, sans-serif';
      const prodName = (it.product?.name || 'Producto').slice(0, 38);
      ctx.fillText(prodName, padding + 100, y + 29);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#475569';
      ctx.font = '600 15px monospace';
      ctx.fillText(formatCurrency(it.unit_price, currency), width - padding - 160, y + 29);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(formatCurrency(lineTotal, currency), width - padding - 20, y + 29);
      ctx.textAlign = 'left';

      y += rowHeight;
    });
  }

  // Totales
  y += 28;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(width - padding - 360, y, 360, totalsH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('Subtotal:', width - padding - 336, y + 36);
  ctx.textAlign = 'right';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(formatCurrency(sale.subtotal, currency), width - padding - 24, y + 36);
  ctx.textAlign = 'left';

  if (sale.tax > 0) {
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Impuesto (IVA):', width - padding - 336, y + 66);
    ctx.textAlign = 'right';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(formatCurrency(sale.tax, currency), width - padding - 24, y + 66);
    ctx.textAlign = 'left';
  }

  ctx.strokeStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(width - padding - 336, y + 84);
  ctx.lineTo(width - padding - 24, y + 84);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 19px system-ui, -apple-system, sans-serif';
  ctx.fillText('TOTAL PAGADO:', width - padding - 336, y + 116);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#059669';
  ctx.font = '900 24px monospace';
  ctx.fillText(formatCurrency(sale.total, currency), width - padding - 24, y + 116);
  ctx.textAlign = 'left';

  // Pie de página
  const footerY = height - 42;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = 'italic 14px system-ui, -apple-system, sans-serif';
  const footerLines = wrapCanvasText(
    ctx,
    receiptFooter || 'Gracias por su preferencia — Comprobante digital generado con Komerz POS',
    width - padding * 2
  );
  ctx.fillText(footerLines[0] || '', width / 2, footerY);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1);
  });
}

export async function shareInvoiceAsImage(
  sale: ShareableSale,
  business?: InvoiceModalBusiness | null,
  accentHex = '#047857',
  receiptFooter?: string | null
) {
  const blob = await generateInvoicePngBlob(sale, business, accentHex, receiptFooter);
  if (!blob) {
    appNotify('No se pudo generar la imagen de la factura.', 'error', 'Error al generar imagen');
    return;
  }

  const fileName = `Factura-${sale.invoice_number}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  // Intentar Web Share API nativo (celulares / tablets / Windows share)
  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `Factura ${sale.invoice_number}`,
        text: `Comprobante de compra - ${business?.name || 'Komerz POS'}`,
        files: [file],
      });
      return;
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
    }
  }

  // Fallback PC: descargar PNG + intentar copiar al portapapeles
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);

  let copiedToClipboard = false;
  if (typeof navigator !== 'undefined' && navigator.clipboard && 'ClipboardItem' in window) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      copiedToClipboard = true;
    } catch {
      copiedToClipboard = false;
    }
  }

  appNotify(
    copiedToClipboard
      ? `Se descargó ${fileName} y se copió al portapapeles (puedes pegarla con Ctrl+V en WhatsApp Web).`
      : `Se descargó ${fileName}. Ya puedes enviarla por WhatsApp o correo.`,
    'success',
    'Imagen lista'
  );
}
