import React, { useCallback, useMemo } from 'react';
import { Particles, ParticlesProvider } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import type { Engine, ISourceOptions } from '@tsparticles/engine';
import type { PanelThemeConfig } from '@/utils/panelThemes';

interface Props {
  themeConfig: PanelThemeConfig;
}

const svgUri = (svg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;

const THEME_SVGS = {
  snowflake: svgUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"><line x1="16" y1="2" x2="16" y2="30"/><line x1="3.8" y1="9" x2="28.2" y2="23"/><line x1="28.2" y1="9" x2="3.8" y2="23"/><polyline points="12,6 16,10 20,6"/><polyline points="12,26 16,22 20,26"/></svg>',
  ),
  bat: svgUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 24" fill="#a855f7"><path d="M20 14c-2-4-5-5-8-3-3-4-7-5-11-3 3 3 4 6 3 9 4-1 7 0 9 3 2-2 4-3 7-3s5 1 7 3c2-3 5-4 9-3-1-3 0-6 3-9-4-2-8-1-11 3-3-2-6-1-8 3z"/></svg>',
  ),
  pumpkin: svgUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="14" y="3" width="4" height="6" rx="1.5" fill="#16a34a"/><ellipse cx="16" cy="18" rx="12" ry="10" fill="#f97316"/><ellipse cx="16" cy="18" rx="6" ry="10" fill="#fb923c"/><polygon points="10,15 13,17 10,18" fill="#fef08a"/><polygon points="22,15 19,17 22,18" fill="#fef08a"/><path d="M11 22 Q16 25 21 22" stroke="#fef08a" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  ),
  heart: svgUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M16 28S4 20.4 4 11.6A6.6 6.6 0 0 1 16 7.8a6.6 6.6 0 0 1 12 3.8C28 20.4 16 28 16 28z" fill="#fb7185"/></svg>',
  ),
  flower: svgUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="8" r="5" fill="#f472b6"/><circle cx="24" cy="14" r="5" fill="#f472b6"/><circle cx="21" cy="23" r="5" fill="#f472b6"/><circle cx="11" cy="23" r="5" fill="#f472b6"/><circle cx="8" cy="14" r="5" fill="#f472b6"/><circle cx="16" cy="16" r="4.5" fill="#fde047"/></svg>',
  ),
  trophy: svgUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M9 5h14v7a7 7 0 0 1-14 0V5z" fill="#fbbf24"/><path d="M9 7H5v3a4 4 0 0 0 4 4M23 7h4v3a4 4 0 0 1-4 4" stroke="#f59e0b" stroke-width="2" fill="none"/><rect x="14" y="19" width="4" height="6" fill="#f59e0b"/><rect x="10" y="25" width="12" height="3" rx="1.5" fill="#fbbf24"/></svg>',
  ),
  starGold: svgUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><polygon points="16,2 20,11 30,12 22,19 24,29 16,24 8,29 10,19 2,12 12,11" fill="#38bdf8"/></svg>',
  ),
};

function buildThemeParticleOptions(themeConfig: PanelThemeConfig): ISourceOptions {
  switch (themeConfig.id) {
    case 'christmas':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 65, density: { enable: true } },
          color: { value: ['#ffffff', '#bae6fd', '#fde047'] },
          shape: {
            type: ['image', 'circle', 'star'],
            options: {
              image: [{ src: THEME_SVGS.snowflake, width: 32, height: 32 }],
            },
          },
          opacity: {
            value: { min: 0.4, max: 0.95 },
            animation: { enable: true, speed: 1.2, sync: false },
          },
          size: {
            value: { min: 3, max: 11 },
            animation: { enable: true, speed: 2, sync: false },
          },
          rotate: { value: { min: 0, max: 360 }, animation: { enable: true, speed: 8 } },
          move: {
            enable: true,
            direction: 'bottom',
            speed: { min: 1.1, max: 2.8 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 16, speed: 8 },
        },
      };

    case 'halloween':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 42, density: { enable: true } },
          color: { value: ['#f97316', '#a855f7', '#fbbf24'] },
          shape: {
            type: ['image', 'circle'],
            options: {
              image: [
                { src: THEME_SVGS.bat, width: 40, height: 24 },
                { src: THEME_SVGS.pumpkin, width: 32, height: 32 },
              ],
            },
          },
          opacity: {
            value: { min: 0.45, max: 0.95 },
            animation: { enable: true, speed: 1.5, sync: false },
          },
          size: { value: { min: 4, max: 14 } },
          rotate: { value: { min: -25, max: 25 }, animation: { enable: true, speed: 5 } },
          move: {
            enable: true,
            direction: 'top',
            speed: { min: 1.0, max: 2.5 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 20, speed: 10 },
        },
      };

    case 'carnival':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 75, density: { enable: true } },
          color: { value: ['#f43f5e', '#fbbf24', '#38bdf8', '#a855f7', '#10b981', '#fb7185'] },
          shape: { type: ['square', 'triangle', 'polygon', 'star'] },
          opacity: { value: { min: 0.6, max: 0.95 } },
          size: {
            value: { min: 4, max: 8.5 },
            animation: { enable: true, speed: 4, sync: false },
          },
          rotate: { value: { min: 0, max: 360 }, animation: { enable: true, speed: 22 } },
          move: {
            enable: true,
            direction: 'bottom',
            speed: { min: 1.8, max: 3.6 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 18, speed: 12 },
        },
      };

    case 'mothers_day':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 45, density: { enable: true } },
          color: { value: ['#f472b6', '#fb7185', '#f43f5e', '#fda4af'] },
          shape: {
            type: ['image', 'circle'],
            options: {
              image: [
                { src: THEME_SVGS.flower, width: 32, height: 32 },
                { src: THEME_SVGS.heart, width: 32, height: 32 },
              ],
            },
          },
          opacity: {
            value: { min: 0.5, max: 0.95 },
            animation: { enable: true, speed: 1.2, sync: false },
          },
          size: { value: { min: 4, max: 13 } },
          rotate: { value: { min: 0, max: 360 }, animation: { enable: true, speed: 6 } },
          move: {
            enable: true,
            direction: 'top',
            speed: { min: 0.9, max: 2.1 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 15, speed: 7 },
        },
      };

    case 'fathers_day':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 42, density: { enable: true } },
          color: { value: ['#38bdf8', '#fbbf24', '#60a5fa'] },
          shape: {
            type: ['image', 'star', 'polygon'],
            options: {
              image: [
                { src: THEME_SVGS.trophy, width: 32, height: 32 },
                { src: THEME_SVGS.starGold, width: 32, height: 32 },
              ],
            },
          },
          opacity: {
            value: { min: 0.45, max: 0.95 },
            animation: { enable: true, speed: 1.4, sync: false },
          },
          size: { value: { min: 4, max: 12 } },
          rotate: { value: { min: -20, max: 20 }, animation: { enable: true, speed: 5 } },
          move: {
            enable: true,
            direction: 'top',
            speed: { min: 0.9, max: 2.0 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 12, speed: 6 },
        },
      };

    case 'pride':
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 60, density: { enable: true } },
          color: { value: ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'] },
          shape: { type: ['star', 'circle', 'polygon'] },
          opacity: {
            value: { min: 0.5, max: 0.95 },
            animation: { enable: true, speed: 1.8, sync: false },
          },
          size: {
            value: { min: 3.5, max: 8 },
            animation: { enable: true, speed: 3, sync: false },
          },
          rotate: { value: { min: 0, max: 360 }, animation: { enable: true, speed: 12 } },
          move: {
            enable: true,
            direction: 'top',
            speed: { min: 1.1, max: 2.4 },
            outModes: { default: 'out' },
          },
          wobble: { enable: true, distance: 14, speed: 7 },
        },
      };

    default:
      return {
        fullScreen: { enable: false },
        fpsLimit: 60,
        detectRetina: true,
        particles: {
          number: { value: 30, density: { enable: true } },
          color: { value: ['#ffffff', '#fde047'] },
          shape: { type: ['circle', 'star'] },
          opacity: { value: { min: 0.35, max: 0.85 } },
          size: { value: { min: 3, max: 6 } },
          move: { enable: true, direction: 'bottom', speed: 1.4, outModes: { default: 'out' } },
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
