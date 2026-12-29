import React, { useCallback, useMemo } from 'react';
import { Particles, ParticlesProvider } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import type { Engine, ISourceOptions } from '@tsparticles/engine';
import type { PanelThemeConfig } from '@/utils/panelThemes';

interface Props {
  themeConfig: PanelThemeConfig;
}

function buildThemeParticleOptions(themeConfig: PanelThemeConfig): ISourceOptions {
  const isFloat = themeConfig.animationDirection === 'float';
  const baseColors = themeConfig.previewSwatches?.length
    ? themeConfig.previewSwatches
    : ['#10b981', '#38bdf8', '#fbbf24'];

  switch (themeConfig.id) {
    case 'christmas':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 45, density: { enable: true } },
          color: { value: ['#ffffff', '#e0f2fe', '#fef08a'] },
          shape: { type: ['circle', 'star'] },
          opacity: { value: { min: 0.35, max: 0.85 } },
          size: { value: { min: 2.5, max: 6 } },
          move: {
            enable: true,
            direction: 'bottom',
            speed: { min: 0.8, max: 2.0 },
            straight: false,
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 10, speed: 6 },
        },
      };

    case 'carnival':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 42, density: { enable: true } },
          color: { value: ['#f43f5e', '#fbbf24', '#38bdf8', '#a855f7', '#10b981'] },
          shape: { type: ['square', 'circle', 'triangle'] },
          opacity: { value: { min: 0.45, max: 0.85 } },
          size: { value: { min: 3.5, max: 7 } },
          rotate: { value: { min: 0, max: 360 }, animation: { enable: true, speed: 12 } },
          move: {
            enable: true,
            direction: 'bottom',
            speed: { min: 1.2, max: 2.6 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 12, speed: 8 },
        },
      };

    case 'pride':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 38, density: { enable: true } },
          color: { value: ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'] },
          shape: { type: ['star', 'circle'] },
          opacity: { value: { min: 0.4, max: 0.85 } },
          size: { value: { min: 3, max: 6.5 } },
          move: {
            enable: true,
            direction: 'top',
            speed: { min: 0.8, max: 1.9 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 8, speed: 5 },
        },
      };

    default:
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 34, density: { enable: true } },
          color: { value: [...baseColors, '#ffffff'] },
          shape: { type: ['circle', 'star'] },
          opacity: { value: { min: 0.35, max: 0.8 } },
          size: { value: { min: 2.5, max: 6 } },
          move: {
            enable: true,
            direction: isFloat ? 'top' : 'bottom',
            speed: { min: 0.7, max: 1.8 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 8, speed: 5 },
        },
      };
  }
}

export const ThemeAnimationsOverlay: React.FC<Props> = ({ themeConfig }) => {
  const initEngine = useCallback(async (engine: Engine) => {
    await loadSlim(engine);
  }, []);

  const options = useMemo(() => buildThemeParticleOptions(themeConfig), [themeConfig]);

  if (!themeConfig.particles || themeConfig.particles.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[55] overflow-hidden select-none"
    >
      <ParticlesProvider init={initEngine}>
        <Particles
          id={`komerz-theme-particles-${themeConfig.id}`}
          options={options}
          className="w-full h-full"
        />
      </ParticlesProvider>
    </div>
  );
};
