import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Copy, ExternalLink, Headphones, MessageCircle, MessageSquare } from 'lucide-react';
import { useBusiness } from '@/contexts/BusinessContext';

const SUPPORT_PHONE_DISPLAY = '+591 78447652';
const SUPPORT_PHONE_WA = '59178447652';

export const SupportContactButton: React.FC = () => {
  const { activeBusiness, currentRole } = useBusiness();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const businessLabel = activeBusiness?.name ? ` (${activeBusiness.name})` : '';
  const whatsappText = encodeURIComponent(
    `Hola equipo de Komerz POS${businessLabel}, tengo una consulta / sugerencia:`
  );
  const whatsappUrl = `https://wa.me/${SUPPORT_PHONE_WA}?text=${whatsappText}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(SUPPORT_PHONE_DISPLAY);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const canAccessSuggestions = currentRole === 'owner' || currentRole === 'admin' || currentRole === 'manager';

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex items-center gap-1.5 p-2.5 sm:px-3 sm:py-2 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer"
        title={`Soporte y Sugerencias (${SUPPORT_PHONE_DISPLAY})`}
        aria-label="Soporte y Sugerencias por WhatsApp"
      >
        <Headphones className="w-4 h-4 shrink-0" />
        <span className="hidden lg:inline text-xs font-black whitespace-nowrap">Soporte</span>
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-zinc-900" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-fade-in">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 shrink-0" />
              <div>
                <p className="text-xs font-black leading-tight">Contacto y Sugerencias</p>
                <p className="text-[10px] text-emerald-100">Atención directa por WhatsApp</p>
              </div>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/70 border border-slate-200 dark:border-zinc-700">
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Nuevo número oficial
                </span>
                <span className="text-sm font-black text-slate-900 dark:text-white font-mono">
                  {SUPPORT_PHONE_DISPLAY}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-700 text-[11px] font-bold text-slate-700 dark:text-zinc-200 cursor-pointer shrink-0"
                title="Copiar número"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md shadow-emerald-600/20 transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar WhatsApp ahora</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>

            {canAccessSuggestions && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('/app/suggestions');
                }}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-bold text-slate-700 dark:text-zinc-300 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                <span>Abrir Buzón de Sugerencias</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
