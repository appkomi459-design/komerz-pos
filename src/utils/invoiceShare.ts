import { formatCurrency } from '@/utils/formatters';
import { appNotify } from '@/utils/appNotify';
import { parsePhoneWithCountry } from '@/utils/phoneCountries';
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

function resolveWhatsAppDigits(rawPhone?: string | null, businessCountry?: string | null): string {
  const raw = (rawPhone || '').trim();
  if (!raw) return '';
  const parsed = parsePhoneWithCountry(raw, businessCountry || 'BO');
  const dialDigits = (parsed.dial || '').replace(/[^0-9]/g, '');
  const localDigits = (parsed.localNumber || '').replace(/[^0-9]/g, '');
  if (dialDigits && localDigits && !localDigits.startsWith(dialDigits)) {
    return `${dialDigits}${localDigits}`;
  }
  return raw.replace(/[^0-9]/g, '');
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
    return `- ${it.quantity}x ${it.product?.name || 'Producto'} — ${formatCurrency(lineTotal, currency)}`;
  });

  const publicUrl = getPublicInvoiceUrl(sale.invoice_number);

  const lines = [
    `*COMPROBANTE DE COMPRA — ${bizName}*`,
    `Factura: #${sale.invoice_number}`,
    `Fecha: ${dateStr}`,
    `Cliente: ${sale.customer_name || 'Consumidor Final'}`,
    sale.customer_nit && sale.customer_nit !== 'S/N' ? `NIT/CI: ${sale.customer_nit}` : null,
    `Pago: ${getPaymentLabel(sale.payment_method)}`,
    ``,
    `*Detalle:*`,
    ...(itemLines.length > 0 ? itemLines : ['- Compra registrada']),
    ``,
    `*TOTAL PAGADO: ${formatCurrency(sale.total, currency)}*`,
    ``,
    `Ver factura digital: ${publicUrl}`,
  ].filter((l): l is string => l !== null);

  return lines.join('\n');
}

function loadCorsImage(url: string, timeoutMs = 2500): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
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
  business?: (InvoiceModalBusiness & { country?: string | null }) | null,
  accentHex = '#6d28d9',
  receiptFooter?: string | null
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const currency = business?.currency || 'BOB';
  const items = sale.items || [];
  const width = 920;
  const padding = 44;
  const rowHeight = 52;
  const headerH = 148;
  const clientCardH = 114;
  const tableHeaderH = 44;
  const itemsH = Math.max(1, items.length) * rowHeight;
  const bottomH = 138;
  const footerH = 68;
  const height = headerH + 28 + clientCardH + 24 + tableHeaderH + itemsH + 24 + bottomH + footerH;

  const qrDataUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    getPublicInvoiceUrl(sale.invoice_number)
  )}`;

  const [logoImg, qrImg] = await Promise.all([
    business?.logo_url ? loadCorsImage(business.logo_url) : Promise.resolve(null),
    loadCorsImage(qrDataUrl),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Fondo blanco con borde suave
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Encabezado degradado estilo Factura Oficial
  const grad = ctx.createLinearGradient(0, 0, width, headerH);
  grad.addColorStop(0, accentHex);
  grad.addColorStop(1, '#312e81');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, headerH);

  // Logo o inicial
  const logoSize = 64;
  const logoX = padding;
  const logoY = 42;
  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(logoX, logoY, logoSize, logoSize, 16);
    ctx.clip();
    ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.roundRect(logoX, logoY, logoSize, logoSize, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((business?.name || 'K').charAt(0).toUpperCase(), logoX + logoSize / 2, logoY + 42);
    ctx.textAlign = 'left';
  }

  // Pill FACTURA OFICIAL
  const textX = logoX + logoSize + 18;
  const pillText = `FACTURA OFICIAL · ${(business?.name || 'KOMERZ POS').toUpperCase().slice(0, 26)}`;
  ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
  const pillW = Math.min(380, ctx.measureText(pillText).width + 24);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.roundRect(textX, 34, pillW, 24, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(pillText, textX + 12, 50);

  // Nombre negocio y teléfono/dirección
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px system-ui, -apple-system, sans-serif';
  ctx.fillText((business?.name || 'Mi Negocio').slice(0, 28), textX, 90);

  const subBiz = [business?.phone ? `Tel: ${business.phone}` : null, business?.city, business?.address]
    .filter(Boolean)
    .join(' · ');
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.fillText((subBiz || 'Comprobante Digital').slice(0, 52), textX, 114);

  // Pill N° Factura derecha
  const invLabel = sale.invoice_number;
  ctx.font = '900 16px monospace';
  const invPillW = Math.max(130, ctx.measureText(invLabel).width + 32);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(width - padding - invPillW, 40, invPillW, 36, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(invLabel, width - padding - invPillW / 2, 63);

  const dateStr = new Date(sale.created_at).toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.fillText(dateStr, width - padding, 98);
  ctx.textAlign = 'left';

  // Dos tarjetas: DATOS DEL CLIENTE y DATOS DE EMISIÓN
  let y = headerH + 28;
  const colGap = 18;
  const cardW = (width - padding * 2 - colGap) / 2;

  [0, 1].forEach((idx) => {
    const cx = padding + idx * (cardW + colGap);
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, y, cardW, clientCardH, 14);
    ctx.fill();
    ctx.stroke();
  });

  // Izquierda: Cliente
  ctx.fillStyle = '#059669';
  ctx.font = '900 11px system-ui, -apple-system, sans-serif';
  ctx.fillText('DATOS DEL CLIENTE', padding + 18, y + 26);

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 19px system-ui, -apple-system, sans-serif';
  ctx.fillText((sale.customer_name || 'Consumidor Final').slice(0, 28), padding + 18, y + 56);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 13px monospace';
  ctx.fillText(`NIT / CI: ${sale.customer_nit || 'S/N'}`, padding + 18, y + 84);

  // Derecha: Emisión
  const rightX = padding + cardW + colGap;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#059669';
  ctx.font = '900 11px system-ui, -apple-system, sans-serif';
  ctx.fillText('DATOS DE EMISIÓN', rightX + cardW - 18, y + 26);

  ctx.fillStyle = '#334155';
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Cajero: ${sale.cashier_name || 'Vendedor'}`, rightX + cardW - 18, y + 52);
  ctx.fillText(`Método: ${getPaymentLabel(sale.payment_method)}`, rightX + cardW - 18, y + 74);
  ctx.fillStyle = '#059669';
  ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('Estado: Venta Confirmada', rightX + cardW - 18, y + 96);
  ctx.textAlign = 'left';

  // Tabla de productos
  y += clientCardH + 24;
  ctx.fillStyle = '#f1f5f9';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(padding, y, width - padding * 2, tableHeaderH, [12, 12, 0, 0]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '900 11px system-ui, -apple-system, sans-serif';
  ctx.fillText('CANT.', padding + 20, y + 27);
  ctx.fillText('PRODUCTO / DETALLE', padding + 95, y + 27);
  ctx.textAlign = 'right';
  ctx.fillText('P. UNIT', width - padding - 150, y + 27);
  ctx.fillText('SUBTOTAL', width - padding - 20, y + 27);
  ctx.textAlign = 'left';

  y += tableHeaderH;
  if (items.length === 0) {
    ctx.strokeStyle = '#e2e8f0';
    ctx.strokeRect(padding, y, width - padding * 2, rowHeight);
    ctx.fillStyle = '#64748b';
    ctx.font = 'italic 14px system-ui, -apple-system, sans-serif';
    ctx.fillText('Compra registrada', padding + 20, y + 32);
    y += rowHeight;
  } else {
    items.forEach((it, idx) => {
      ctx.fillStyle = idx % 2 === 1 ? '#f8fafc' : '#ffffff';
      ctx.fillRect(padding, y, width - padding * 2, rowHeight);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.strokeRect(padding, y, width - padding * 2, rowHeight);

      // Pill cantidad
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(padding + 16, y + 12, 46, 28, 8);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`x${it.quantity}`, padding + 39, y + 31);
      ctx.textAlign = 'left';

      // Nombre producto
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
      ctx.fillText((it.product?.name || 'Producto').slice(0, 36), padding + 95, y + 32);

      // Precio unitario y subtotal
      const lineTotal = it.total_price ?? it.quantity * it.unit_price;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#64748b';
      ctx.font = '600 14px monospace';
      ctx.fillText(formatCurrency(it.unit_price, currency), width - padding - 150, y + 32);

      ctx.fillStyle = '#0f172a';
      ctx.font = '900 15px monospace';
      ctx.fillText(formatCurrency(lineTotal, currency), width - padding - 20, y + 32);
      ctx.textAlign = 'left';

      y += rowHeight;
    });
  }

  // Fila inferior: Tarjeta QR + Total a Pagar
  y += 24;
  const qrCardW = 390;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(padding, y, qrCardW, bottomH - 12, 16);
  ctx.fill();
  ctx.stroke();

  if (qrImg) {
    ctx.drawImage(qrImg, padding + 16, y + 16, 94, 94);
  } else {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(padding + 16, y + 16, 94, 94);
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('COMPROBANTE VÁLIDO', padding + 126, y + 40);
  ctx.fillStyle = '#059669';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillText('Venta Registrada en Sistema', padding + 126, y + 62);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 11px system-ui, -apple-system, sans-serif';
  ctx.fillText('Escanea el QR para verificar', padding + 126, y + 84);
  ctx.fillText('este comprobante digital.', padding + 126, y + 100);

  // Subtotal + Pastilla Total
  const totX = width - padding - 370;
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('Subtotal:', totX, y + 32);
  ctx.textAlign = 'right';
  ctx.font = '900 16px monospace';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(formatCurrency(sale.subtotal, currency), width - padding, y + 32);
  ctx.textAlign = 'left';

  if (sale.tax > 0) {
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.fillText('IVA:', totX, y + 54);
    ctx.textAlign = 'right';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(formatCurrency(sale.tax, currency), width - padding, y + 54);
    ctx.textAlign = 'left';
  }

  const totalBoxY = y + 66;
  ctx.fillStyle = '#065f46';
  ctx.beginPath();
  ctx.roundRect(totX, totalBoxY, 370, 56, 14);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('TOTAL PAGADO:', totX + 20, totalBoxY + 34);
  ctx.textAlign = 'right';
  ctx.font = '900 22px monospace';
  ctx.fillText(formatCurrency(sale.total, currency), width - padding - 20, totalBoxY + 36);
  ctx.textAlign = 'left';

  // Pie de página
  const footerY = height - 28;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = 'italic 13px system-ui, -apple-system, sans-serif';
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

async function copyBlobToClipboard(blob: Blob): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && 'ClipboardItem' in window) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function shareInvoiceAsImage(
  sale: ShareableSale,
  business?: (InvoiceModalBusiness & { country?: string | null }) | null,
  accentHex = '#6d28d9',
  receiptFooter?: string | null
) {
  const blob = await generateInvoicePngBlob(sale, business, accentHex, receiptFooter);
  if (!blob) {
    appNotify('No se pudo generar la imagen de la factura.', 'error', 'Error al generar imagen');
    return;
  }

  const fileName = `Factura-${sale.invoice_number}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  // En móvil / navegadores compatibles abre el selector nativo (WhatsApp, Telegram, etc.) con la IMAGEN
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

  // Fallback PC: descarga PNG + copia al portapapeles
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);

  const copied = await copyBlobToClipboard(blob);

  appNotify(
    copied
      ? `Se descargó ${fileName} y se copió al portapapeles. Pégala con Ctrl+V en WhatsApp Web.`
      : `Se descargó ${fileName}. Ya puedes enviarla por WhatsApp o correo.`,
    'success',
    'Imagen lista'
  );
}

export async function openInvoiceWhatsApp(
  sale: ShareableSale,
  business?: (InvoiceModalBusiness & { country?: string | null }) | null,
  overridePhone?: string | null,
  accentHex = '#6d28d9',
  receiptFooter?: string | null
) {
  const blob = await generateInvoicePngBlob(sale, business, accentHex, receiptFooter);
  const fileName = `Factura-${sale.invoice_number}.png`;

  // 1) Si el dispositivo soporta compartir archivos (celular / tablet / Edge/Chrome con Share Sheet),
  //    abre el menú compartir con la IMAGEN PNG para que elija WhatsApp y envíe la foto directo.
  if (blob && typeof navigator !== 'undefined' && navigator.canShare) {
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: `Factura ${sale.invoice_number}`,
          text: `Comprobante #${sale.invoice_number} - ${business?.name || 'Komerz POS'}`,
          files: [file],
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }
  }

  // 2) En PC: copia la IMAGEN PNG al portapapeles para pegarla con Ctrl+V y abre el chat de WhatsApp
  let imageCopied = false;
  if (blob) {
    imageCopied = await copyBlobToClipboard(blob);
    if (!imageCopied) {
      // Si el navegador no permitió copiar al portapapeles, descarga la imagen
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);
    }
  }

  const rawPhone = overridePhone ?? sale.customer_phone ?? '';
  const cleanPhone = resolveWhatsAppDigits(rawPhone, business?.country);
  const shortGreeting = encodeURIComponent(
    `Hola${sale.customer_name && sale.customer_name !== 'Consumidor Final' ? ` ${sale.customer_name}` : ''}, aquí tienes tu comprobante #${sale.invoice_number} de ${business?.name || 'nuestro negocio'}:`
  );

  const url = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${shortGreeting}`
    : `https://wa.me/?text=${shortGreeting}`;

  window.open(url, '_blank', 'noopener,noreferrer');

  if (imageCopied) {
    appNotify(
      'Imagen de la factura copiada. En WhatsApp Web presiona Ctrl+V para enviarla.',
      'success',
      'Lista para pegar en WhatsApp'
    );
  } else if (blob) {
    appNotify(
      `Se descargó ${fileName}. Adjúntala en el chat de WhatsApp que se abrió.`,
      'info',
      'Imagen descargada'
    );
  }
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
