import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { PlayCircle, ExternalLink, X, Video, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface TutorialVideo {
  id: string;
  youtubeId: string;
  step: string;
  title: string;
  description: string;
  url: string;
}

const TUTORIAL_VIDEOS: TutorialVideo[] = [
  {
    id: 'tut-1',
    youtubeId: 'aeVBxGI-vWo',
    step: 'Tutorial 1',
    title: 'Cómo Registrarte en Komerz Paso a Paso (Fácil y Rápido)',
    description:
      'Crea tu cuenta, configura tu negocio, moneda y deja listo tu sistema en menos de 2 minutos.',
    url: 'https://youtu.be/aeVBxGI-vWo?si=OwoWLZrHnPJnAEvM',
  },
  {
    id: 'tut-2',
    youtubeId: 'MCiPe8tzEPU',
    step: 'Tutorial 2',
    title: 'Cómo Agregar Productos y Escanear Códigos de Barras en Komerz POS',
    description:
      'Aprende a cargar tu inventario, usar la cámara o tu pistola escáner y controlar stock mínimo.',
    url: 'https://youtu.be/MCiPe8tzEPU?si=z-Drf_4UzPNIvzSo',
  },
  {
    id: 'tut-3',
    youtubeId: 'dlwkNq-w5iY',
    step: 'Tutorial 3',
    title: '¡Vende por WhatsApp con tu propio CATÁLOGO QR!',
    description:
      'Comparte tu catálogo online con código QR y recibe pedidos directos en tu WhatsApp sin comisiones.',
    url: 'https://youtu.be/dlwkNq-w5iY?si=WGeQeFJ8WvxnwisS',
  },
  {
    id: 'tut-4',
    youtubeId: 'Kxrq88q7xVw',
    step: 'Tutorial 4',
    title: 'Cómo Registrar Vendedores en Komerz POS | Tutorial Paso a Paso',
    description:
      'Agrega cajeros o vendedores a tu equipo con permisos por sucursal y revisa sus ventas.',
    url: 'https://youtu.be/Kxrq88q7xVw?si=9X0wj-70rU-44-vG',
  },
];

export const TutorialsPage: React.FC = () => {
  const [activeVideo, setActiveVideo] = useState<TutorialVideo | null>(null);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] font-black uppercase tracking-wider mb-1.5">
            <Video className="w-3.5 h-3.5" />
            <span>Guías en Video</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Tutoriales de Komerz POS
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Aprende paso a paso a configurar tu tienda, cargar productos, vender por Catálogo QR y registrar vendedores.
          </p>
        </div>

        <a
          href="https://youtube.com/@komerz_pos?si=cuDEeCFsbV6ZXTni"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white text-xs font-black shadow-md shadow-rose-500/20 transition-all active:scale-95 self-start sm:self-auto"
        >
          <Video className="w-4 h-4" />
          <span>Ir al Canal de YouTube</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Tip rápido */}
      <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
        <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>
          Haz clic en cualquier video para verlo aquí mismo o ábrelo directamente en YouTube.
        </span>
      </div>

      {/* Grilla de videos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {TUTORIAL_VIDEOS.map((video) => (
          <Card
            key={video.id}
            className="p-0 overflow-hidden rounded-3xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-[#181615] shadow-sm hover:shadow-lg transition-all flex flex-col"
          >
            {/* Miniatura clickeable */}
            <button
              type="button"
              onClick={() => setActiveVideo(video)}
              className="relative aspect-video w-full bg-slate-900 overflow-hidden group cursor-pointer text-left"
            >
              <img
                src={`https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`}
                alt={video.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90 group-hover:opacity-100"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider shadow-md">
                {video.step}
              </span>

              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-rose-600/95 group-hover:bg-rose-500 text-white flex items-center justify-center shadow-2xl group-hover:scale-110 transition-all">
                  <PlayCircle className="w-8 h-8 fill-white/20" />
                </div>
              </div>
            </button>

            {/* Contenido */}
            <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                  {video.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  {video.description}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setActiveVideo(video)}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-900 dark:bg-zinc-800 hover:bg-rose-600 dark:hover:bg-rose-600 text-white text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Ver aquí</span>
                </button>

                <a
                  href={video.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-rose-500" />
                  <span>YouTube</span>
                </a>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Modal reproductor de video */}
      {activeVideo &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fade-in"
            onClick={() => setActiveVideo(null)}
          >
            <div
              className="w-full max-w-3xl bg-white dark:bg-[#181615] rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 text-[10px] font-black uppercase shrink-0">
                    {activeVideo.step}
                  </span>
                  <h3 className="text-xs sm:text-sm font-black truncate">
                    {activeVideo.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="aspect-video w-full bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${activeVideo.youtubeId}?autoplay=1&rel=0`}
                  title={activeVideo.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>

              <div className="px-5 py-3 bg-slate-50 dark:bg-zinc-900 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                <a
                  href={activeVideo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline"
                >
                  <Video className="w-4 h-4" />
                  <span>Abrir directamente en YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 dark:bg-zinc-800 text-white text-xs font-black cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
