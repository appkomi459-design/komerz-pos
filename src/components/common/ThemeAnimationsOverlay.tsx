import React from 'react';
import type { PanelThemeConfig } from '@/utils/panelThemes';

interface Props {
  themeConfig: PanelThemeConfig;
}

// Incluye posiciones en el menú lateral izquierdo (2% - 16%) y en el área principal (22% - 95%)
const SLOTS = [
  { left: '3%', delay: '0s', duration: '10s', size: '20px' },
  { left: '9%', delay: '3.1s', duration: '12s', size: '18px' },
  { left: '15%', delay: '1.6s', duration: '11s', size: '19px' },
  { left: '24%', delay: '4.2s', duration: '10.5s', size: '22px' },
  { left: '34%', delay: '1.0s', duration: '13s', size: '18px' },
  { left: '46%', delay: '2.8s', duration: '11.5s', size: '21px' },
  { left: '58%', delay: '0.5s', duration: '12s', size: '18px' },
  { left: '68%', delay: '4.8s', duration: '13.5s', size: '22px' },
  { left: '78%', delay: '2.1s', duration: '10.5s', size: '19px' },
  { left: '88%', delay: '1.4s', duration: '12.5s', size: '20px' },
  { left: '94%', delay: '3.7s', duration: '14s', size: '18px' },
];

export const ThemeAnimationsOverlay: React.FC<Props> = ({ themeConfig }) => {
  if (!themeConfig.particles || themeConfig.particles.length === 0) return null;

  const isFloat = themeConfig.animationDirection === 'float';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[55] overflow-hidden select-none"
    >
      <style>{`
        @keyframes komerzThemeFall {
          0% {
            transform: translateY(-10vh) translateX(0px) rotate(0deg);
            opacity: 0;
          }
          12% {
            opacity: 0.85;
          }
          50% {
            transform: translateY(48vh) translateX(14px) rotate(160deg);
          }
          88% {
            opacity: 0.85;
          }
          100% {
            transform: translateY(108vh) translateX(-10px) rotate(320deg);
            opacity: 0;
          }
        }
        @keyframes komerzThemeFloat {
          0% {
            transform: translateY(108vh) translateX(0px) scale(0.9) rotate(-10deg);
            opacity: 0;
          }
          15% {
            opacity: 0.85;
          }
          50% {
            transform: translateY(48vh) translateX(-14px) scale(1.05) rotate(6deg);
          }
          85% {
            opacity: 0.85;
          }
          100% {
            transform: translateY(-12vh) translateX(10px) scale(1.1) rotate(12deg);
            opacity: 0;
          }
        }
      `}</style>
      {SLOTS.map((slot, idx) => {
        const symbol = themeConfig.particles[idx % themeConfig.particles.length];
        return (
          <span
            key={idx}
            style={{
              position: 'absolute',
              left: slot.left,
              top: 0,
              fontSize: slot.size,
              opacity: 0,
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.12))',
              animationName: isFloat ? 'komerzThemeFloat' : 'komerzThemeFall',
              animationDuration: slot.duration,
              animationDelay: slot.delay,
              animationIterationCount: 'infinite',
              animationTimingFunction: 'linear',
            }}
          >
            {symbol}
          </span>
        );
      })}
    </div>
  );
};
