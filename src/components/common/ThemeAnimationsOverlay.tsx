import React, { useCallback, useMemo } from 'react';
import { Particles, ParticlesProvider } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import type { Engine, ISourceOptions } from '@tsparticles/engine';
import type { PanelThemeConfig } from '@/utils/panelThemes';

interface Props {
  themeConfig: PanelThemeConfig;
}

function buildThemeParticleOptions(themeConfig: PanelThemeConfig): ISourceOptions {
  switch (themeConfig.id) {
    case 'christmas':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 42, density: { enable: true } },
          color: { value: ['#ffffff', '#e0f2fe', '#fde047', '#ef4444'] },
          shape: {
            type: ['char', 'circle'],
            options: {
              char: [
                { value: '❄️', font: 'Segoe UI Emoji', weight: '400' },
                { value: '🎄', font: 'Segoe UI Emoji', weight: '400' },
                { value: '🎁', font: 'Segoe UI Emoji', weight: '400' },
                { value: '⭐', font: 'Segoe UI Emoji', weight: '400' },
              ],
            },
          },
          opacity: { value: { min: 0.5, max: 0.9 } },
          size: { value: { min: 6, max: 13 } },
          rotate: { value: { min: 0, max: 360 }, animation: { enable: true, speed: 4 } },
          move: {
            enable: true,
            direction: 'bottom',
            speed: { min: 0.9, max: 2.1 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 12, speed: 6 },
        },
      };

    case 'halloween':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 30, density: { enable: true } },
          color: { value: ['#f97316', '#a855f7', '#fbbf24'] },
          shape: {
            type: ['char', 'star'],
            options: {
              char: [
                { value: '🎃', font: 'Segoe UI Emoji', weight: '400' },
                { value: '🦇', font: 'Segoe UI Emoji', weight: '400' },
                { value: '👻', font: 'Segoe UI Emoji', weight: '400' },
                { value: '🕸️', font: 'Segoe UI Emoji', weight: '400' },
              ],
            },
          },
          opacity: { value: { min: 0.55, max: 0.95 } },
          size: { value: { min: 8, max: 15 } },
          move: {
            enable: true,
            direction: 'top',
            speed: { min: 0.8, max: 2.0 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 16, speed: 8 },
        },
      };

    case 'carnival':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 44, density: { enable: true } },
          color: { value: ['#f43f5e', '#fbbf24', '#38bdf8', '#a855f7', '#10b981'] },
          shape: {
            type: ['char', 'square', 'triangle'],
            options: {
              char: [
                { value: '🎭', font: 'Segoe UI Emoji', weight: '400' },
                { value: '🎉', font: 'Segoe UI Emoji', weight: '400' },
                { value: '🎊', font: 'Segoe UI Emoji', weight: '400' },
              ],
            },
          },
          opacity: { value: { min: 0.55, max: 0.95 } },
          size: { value: { min: 6, max: 13 } },
          rotate: { value: { min: 0, max: 360 }, animation: { enable: true, speed: 14 } },
          move: {
            enable: true,
            direction: 'bottom',
            speed: { min: 1.3, max: 2.8 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 14, speed: 9 },
        },
      };

    case 'mothers_day':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 32, density: { enable: true } },
          color: { value: ['#f472b6', '#fb7185', '#f43f5e', '#fda4af'] },
          shape: {
            type: ['char', 'circle'],
            options: {
              char: [
                { value: '🌸', font: 'Segoe UI Emoji', weight: '400' },
                { value: '💐', font: 'Segoe UI Emoji', weight: '400' },
                { value: '💖', font: 'Segoe UI Emoji', weight: '400' },
                { value: '🌷', font: 'Segoe UI Emoji', weight: '400' },
              ],
            },
          },
          opacity: { value: { min: 0.55, max: 0.9 } },
          size: { value: { min: 8, max: 14 } },
          move: {
            enable: true,
            direction: 'top',
            speed: { min: 0.7, max: 1.7 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 12, speed: 5 },
        },
      };

    case 'fathers_day':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 30, density: { enable: true } },
          color: { value: ['#38bdf8', '#fbbf24', '#60a5fa'] },
          shape: {
            type: ['char', 'star'],
            options: {
              char: [
                { value: '👔', font: 'Segoe UI Emoji', weight: '400' },
                { value: '🏆', font: 'Segoe UI Emoji', weight: '400' },
                { value: '⭐', font: 'Segoe UI Emoji', weight: '400' },
              ],
            },
          },
          opacity: { value: { min: 0.5, max: 0.9 } },
          size: { value: { min: 7, max: 13 } },
          move: {
            enable: true,
            direction: 'top',
            speed: { min: 0.7, max: 1.6 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 10, speed: 5 },
        },
      };

    case 'pride':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 36, density: { enable: true } },
          color: { value: ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'] },
          shape: {
            type: ['char', 'star'],
            options: {
              char: [
                { value: '🏳️‍🌈', font: 'Segoe UI Emoji', weight: '400' },
                { value: '🌈', font: 'Segoe UI Emoji', weight: '400' },
                { value: '✨', font: 'Segoe UI Emoji', weight: '400' },
              ],
            },
          },
          opacity: { value: { min: 0.55, max: 0.95 } },
          size: { value: { min: 7, max: 14 } },
          move: {
            enable: true,
            direction: 'top',
            speed: { min: 0.8, max: 1.9 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 12, speed: 6 },
        },
      };

    default:
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 28, density: { enable: true } },
          color: { value: ['#ffffff', '#fde047'] },
          shape: { type: ['circle', 'star'] },
          opacity: { value: { min: 0.35, max: 0.8 } },
          size: { value: { min: 3, max: 6 } },
          move: { enable: true, direction: 'bottom', speed: 1.2, outModes: { default: 'out' } },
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
