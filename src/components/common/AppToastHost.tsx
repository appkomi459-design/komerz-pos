import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { subscribeAppToasts, type AppToastPayload } from '@/utils/appNotify';

export const AppToastHost: React.FC = () => {
  const [toasts, setToasts] = useState<AppToastPayload[]>([]);

  useEffect(() => {
    return subscribeAppToasts((toast) => {
      setToasts((prev) => [...prev.slice(-3), toast]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id));
      }, 4500);
    });
  }, []);

  if (toasts.length === 0 || typeof document === 'undefined') return null;

  const variantStyles = {
    warning: {
      box: 'border-amber-500/70 bg-white dark:bg-zinc-900 shadow-amber-500/15',
      iconBg: 'bg-amber-500/15 text-amber-500',
      title: 'Atención',
      Icon: AlertTriangle,
    },
    error: {
      box: 'border-rose-500/70 bg-white dark:bg-zinc-900 shadow-rose-500/15',
      iconBg: 'bg-rose-500/15 text-rose-500',
      title: 'Aviso del sistema',
      Icon: XCircle,
    },
    success: {
      box: 'border-emerald-500/70 bg-white dark:bg-zinc-900 shadow-emerald-500/15',
      iconBg: 'bg-emerald-500/15 text-emerald-500',
      title: 'Listo',
      Icon: CheckCircle2,
    },
    info: {
      box: 'border-blue-500/70 bg-white dark:bg-zinc-900 shadow-blue-500/15',
      iconBg: 'bg-blue-500/15 text-blue-500',
      title: 'Información',
      Icon: Info,
    },
  };

  return createPortal(
    <div className="fixed top-4 right-4 z-[10000] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none">
      {toasts.map((t) => {
        const cfg = variantStyles[t.variant];
        const Icon = cfg.Icon;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-2xl border-2 p-3.5 shadow-2xl flex items-start gap-3 animate-scale-in ${cfg.box}`}
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${cfg.iconBg}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                {t.title || cfg.title}
              </p>
              <p className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-zinc-100 leading-snug mt-0.5 break-words">
                {t.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>,
    document.body
  );
};
