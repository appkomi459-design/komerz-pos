import React, { useState } from 'react';
import { ImageDown, Link2, Mail, Check, Share2 } from 'lucide-react';
import { WhatsAppIcon } from '@/components/common/WhatsAppIcon';
import type { InvoiceModalBusiness } from '@/components/sales/SaleInvoiceModal';
import {
  copyInvoiceLink,
  openInvoiceEmail,
  openInvoiceWhatsApp,
  shareInvoiceAsImage,
  type ShareableSale,
} from '@/utils/invoiceShare';

interface ShareInvoiceBarProps {
  sale: ShareableSale;
  business?: InvoiceModalBusiness | null;
  accentHex?: string;
  receiptFooter?: string | null;
}

export const ShareInvoiceBar: React.FC<ShareInvoiceBarProps> = ({
  sale,
  business,
  accentHex = '#047857',
  receiptFooter,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [generatingImg, setGeneratingImg] = useState(false);

  const handleCopyLink = async () => {
    const ok = await copyInvoiceLink(sale.invoice_number);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleShareImage = async () => {
    try {
      setGeneratingImg(true);
      await shareInvoiceAsImage(sale, business, accentHex, receiptFooter);
    } finally {
      setGeneratingImg(false);
    }
  };

  return (
    <div className="px-4 py-2.5 border-t border-slate-200 dark:border-zinc-800 bg-emerald-50/50 dark:bg-emerald-950/15 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
        <Share2 className="w-3.5 h-3.5" />
        <span>Compartir factura</span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => openInvoiceWhatsApp(sale, business, null, accentHex, receiptFooter)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#25D366] to-[#128C7E] hover:from-[#20ba59] hover:to-[#0f7a6e] text-white text-[11px] font-black shadow-xs cursor-pointer transition-all active:scale-95"
          title="Enviar imagen de factura por WhatsApp"
        >
          <WhatsAppIcon className="w-3.5 h-3.5 fill-white" />
          <span>WhatsApp</span>
        </button>

        <button
          type="button"
          disabled={generatingImg}
          onClick={handleShareImage}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-50"
          title="Compartir o descargar como imagen PNG"
        >
          <ImageDown className="w-3.5 h-3.5 text-indigo-500" />
          <span>{generatingImg ? 'Generando...' : 'Imagen PNG'}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 text-[11px] font-bold cursor-pointer transition-colors"
          title="Copiar enlace público de la factura"
        >
          {copiedLink ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-emerald-600 dark:text-emerald-400">Copiado</span>
            </>
          ) : (
            <>
              <Link2 className="w-3.5 h-3.5 text-sky-500" />
              <span>Copiar link</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => openInvoiceEmail(sale, business)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 text-[11px] font-bold cursor-pointer transition-colors"
          title="Enviar factura por correo electrónico"
        >
          <Mail className="w-3.5 h-3.5 text-amber-500" />
          <span>Correo</span>
        </button>
      </div>
    </div>
  );
};
