import React, { useState, useEffect } from 'react';
import { Palette, Sparkles, CheckCircle2, RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useBusiness } from '@/contexts/BusinessContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { appNotify } from '@/utils/appNotify';
import {
  FESTIVE_THEMES,
  getSavedThemeId,
  savePanelThemeId,
  resolvePanelTheme,
  type FestiveThemeId,
} from '@/utils/panelThemes';

export const ThemesPage: React.FC = () => {
  const { activeBusiness } = useBusiness();
  const [selectedId, setSelectedId] = useState<FestiveThemeId>(() =>
    getSavedThemeId(activeBusiness?.id)
  );

  useEffect(() => {
    setSelectedId(getSavedThemeId(activeBusiness?.id));
  }, [activeBusiness?.id]);

  const autoTheme = resolvePanelTheme(activeBusiness?.business_type, 'auto');
  const festiveList = Object.values(FESTIVE_THEMES);

  const handleSelect = (themeId: FestiveThemeId, label: string, swatches?: string[]) => {
    if (!activeBusiness?.id) return;
    setSelectedId(themeId);
    savePanelThemeId(activeBusiness.id, themeId);
    if (themeId !== 'auto') {
      try {
        confetti({
          particleCount: 55,
          spread: 70,
          origin: { y: 0.65 },
          colors: swatches && swatches.length ? swatches : undefined,
        });
      } catch {}
    }
    appNotify(`Temática "${label}" activada en todo tu panel.`, 'success', 'Temáticas');
  };

  return (
    <div className="space-y-6 relative z-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-indigo-600 text-white shadow-md shadow-fuchsia-600/20">
            <Palette className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              Temáticas del Negocio y Festividades
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Cambia el color de tu panel según tu rubro o activa temáticas animadas de temporada.
            </p>
          </div>
        </div>
        {selectedId !== 'auto' && (
          <Button
            variant="outline"
            onClick={() => handleSelect('auto', autoTheme.name)}
            className="flex items-center gap-2 self-start sm:self-auto"
          >
            <RotateCcw className="w-4 h-4" />
            Volver al color de mi negocio
          </Button>
        )}
      </div>

      {/* Temática automática por rubro */}
      <Card
        className={`p-5 border-2 transition-all cursor-pointer ${
          selectedId === 'auto'
            ? 'border-sky-500 ring-2 ring-sky-200 dark:ring-sky-900 shadow-lg'
            : 'border-slate-200 dark:border-zinc-800 hover:border-sky-300'
        }`}
        onClick={() => handleSelect('auto', autoTheme.name)}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${autoTheme.pillGradient} text-white text-2xl flex items-center justify-center shadow-md`}
            >
              {autoTheme.badgeEmoji}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-[10px] font-black uppercase">
                  Automático por Rubro
                </span>
                {selectedId === 'auto' && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Activo
                  </span>
                )}
              </div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                {autoTheme.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">{autoTheme.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {autoTheme.previewSwatches.map((hex, i) => (
              <span
                key={i}
                className="w-7 h-7 rounded-full border border-white shadow-sm"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      </Card>

      {/* Temáticas Festivas Animadas */}
      <div>
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-fuchsia-500" /> Temáticas Festivas Animadas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {festiveList.map((thm) => {
            const isActive = selectedId === thm.id;
            return (
              <Card
                key={thm.id}
                onClick={() => handleSelect(thm.id, thm.name, thm.previewSwatches)}
                className={`p-0 border-2 transition-all cursor-pointer flex flex-col justify-between overflow-hidden group ${
                  isActive
                    ? 'border-fuchsia-500 ring-2 ring-fuchsia-200 dark:ring-fuchsia-900 shadow-xl'
                    : 'border-slate-200 dark:border-zinc-800 hover:border-fuchsia-300 hover:-translate-y-0.5'
                }`}
              >
                {/* Vista previa visual del Panel con su menú, fondo y partículas */}
                <div className={`relative h-28 w-full overflow-hidden flex ${thm.mainBg} border-b border-slate-200/60 dark:border-zinc-800`}>
                  {/* Mini Sidebar */}
                  <div className={`w-16 h-full p-2 flex flex-col gap-1.5 shrink-0 ${thm.sidebarBg}`}>
                    <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center text-xs">
                      {thm.badgeEmoji}
                    </div>
                    <div className="h-2 w-full rounded bg-white/40" />
                    <div className="h-1.5 w-4/5 rounded bg-white/20" />
                    <div className="h-1.5 w-3/5 rounded bg-white/20" />
                  </div>
                  {/* Mini Área principal + tarjetas */}
                  <div className="flex-1 p-2.5 flex flex-col justify-between relative">
                    <div className={`h-6 w-full rounded-lg bg-gradient-to-r ${thm.pillGradient} opacity-90 flex items-center px-2 justify-between`}>
                      <span className="text-[9px] font-black text-white uppercase tracking-wider truncate">
                        {thm.name}
                      </span>
                      <span className="text-xs">{thm.badgeEmoji}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {thm.previewSwatches.map((hex, si) => (
                        <div
                          key={si}
                          className="h-7 rounded-md shadow-2xs opacity-90"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    {/* Partículas decorativas en vista previa */}
                    <div className="absolute right-2 bottom-2 flex gap-1.5 text-sm opacity-90 group-hover:scale-110 transition-transform">
                      {thm.particles.slice(0, 3).map((pt, pi) => (
                        <span key={pi} className="drop-shadow-xs">{pt}</span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 flex flex-col justify-between gap-3 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${thm.pillGradient} text-white text-xl flex items-center justify-center shadow-md shrink-0`}
                      >
                        {thm.badgeEmoji}
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">
                          {thm.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                          {thm.subtitle}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-zinc-800">
                    <div className="flex items-center gap-1.5">
                      {thm.previewSwatches.map((hex, i) => (
                        <span
                          key={i}
                          className="w-5 h-5 rounded-full border border-white shadow-xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>

                    <span
                      className={`px-3.5 py-1 rounded-full text-xs font-black ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 group-hover:bg-fuchsia-600 group-hover:text-white transition-colors'
                      }`}
                    >
                      {isActive ? 'Activa ✓' : 'Activar'}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};
