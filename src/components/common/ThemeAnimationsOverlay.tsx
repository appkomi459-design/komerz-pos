import React from 'react';
import type { PanelThemeConfig } from '@/utils/panelThemes';

interface Props {
  themeConfig: PanelThemeConfig;
}

const SLOTS = [
  { left: '5%', delay: '0s', duration: '11s', size: '18px' },
  { left: '14%', delay: '2.2s', duration: '13s', size: '16px' },
  { left: '24%', delay: '4.5s', duration: '10s', size: '20px' },
  { left: '35%', delay: '1.1s', duration: '14s', size: '17px' },
  { left: '46%', delay: '3.4s', duration: '12s', size: '19px' },
  { left: '58%', delay: '0.6s', duration: '11.5s', size: '16px' },
  { left: '68%', delay: '5.1s', duration: '13.5s', size: '20px' },
  { left: '78%', delay: '2.7s', duration: '10.5s', size: '17px' },
  { left: '88%', delay: '1.8s', duration: '12.5s', size: '18px' },
  { left: '94%', delay: '4.0s', duration: '14.5s', size: '16px' },
];

export const ThemeAnimationsOverlay: React.FC<Props> = ({ themeConfig }) => {
  if (!themeConfig.particles || themeConfig.particles.length === 0) return null;

  const isFloat = themeConfig.animationDirection === 'float';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none"
    >
      <style>{`
        @keyframes komerzThemeFall {
          0% {
            transform: translateY(-10vh) rotate(0deg);
            opacity: 0;
          }
          12% {
            opacity: 0.72;
          }
          88% {
            opacity: 0.72;
          }
          100% {
            transform: translateY(108vh) rotate(320deg);
            opacity: 0;
          }
        }
        @keyframes komerzThemeFloat {
          0% {
            transform: translateY(108vh) scale(0.9) rotate(-10deg);
            opacity: 0;
          }
          15% {
            opacity: 0.72;
          }
          85% {
            opacity: 0.72;
          }
          100% {
            transform: translateY(-12vh) scale(1.1) rotate(12deg);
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
