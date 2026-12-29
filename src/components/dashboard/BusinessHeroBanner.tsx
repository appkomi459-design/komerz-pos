import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Package, Wallet, Sparkles } from 'lucide-react';
import { normalizeBusinessKind } from '@/utils/businessUnits';

interface BusinessHeroBannerProps {
  businessName: string;
  businessType?: string | null;
  branchName?: string;
  sellerName?: string;
  productsCount: number;
  customersCount?: number;
  salesTodayCount: number;
}

interface HeroThemeSpec {
  badge: string;
  tagline: string;
  bgClass: string;
  textClass: string;
  subTextClass: string;
  pillClass: string;
  primaryBtnClass: string;
  secondaryBtnClass: string;
}

function resolveHeroSpec(businessType?: string | null): { artKey: string; spec: HeroThemeSpec } {
  const raw = (businessType || '').toLowerCase().trim();
  const kind = normalizeBusinessKind(businessType);
  const artKey = raw === 'shoes' || raw.includes('zapater') || raw.includes('calzado') ? 'shoes' : kind;

  switch (artKey) {
    case 'clothing':
      return {
        artKey,
        spec: {
          badge: '👗 Tienda de Ropa & Moda',
          tagline: 'Controla tallas, colores, catálogo QR y ventas al instante.',
          bgClass: 'bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500',
          textClass: 'text-white',
          subTextClass: 'text-rose-100',
          pillClass: 'bg-white/15 border-white/25 text-white',
          primaryBtnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-500/25',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-rose-700',
        },
      };
    case 'shoes':
      return {
        artKey,
        spec: {
          badge: '👟 Zapatería & Calzado',
          tagline: 'Organiza numeración, modelos, colores y pedidos en tienda.',
          bgClass: 'bg-gradient-to-r from-indigo-700 via-violet-600 to-fuchsia-600',
          textClass: 'text-white',
          subTextClass: 'text-indigo-100',
          pillClass: 'bg-white/15 border-white/25 text-white',
          primaryBtnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-500/25',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-indigo-700',
        },
      };
    case 'electronics':
      return {
        artKey,
        spec: {
          badge: '💻 Tecnología & Computación',
          tagline: 'Gestiona marcas, capacidades, cotizaciones y ventas rápidas.',
          bgClass: 'bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-800',
          textClass: 'text-white',
          subTextClass: 'text-blue-100',
          pillClass: 'bg-white/12 border-white/20 text-white',
          primaryBtnClass: 'bg-sky-400 hover:bg-sky-300 text-slate-950 shadow-lg shadow-sky-500/25',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-blue-800',
        },
      };
    case 'restaurant':
      return {
        artKey,
        spec: {
          badge: '🍽️ Restaurante & Cafetería',
          tagline: 'Administra mesas, comandas a cocina, delivery y caja diaria.',
          bgClass: 'bg-gradient-to-r from-amber-950 via-orange-900 to-amber-800',
          textClass: 'text-white',
          subTextClass: 'text-amber-100',
          pillClass: 'bg-white/12 border-white/20 text-white',
          primaryBtnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-500/25',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-amber-900',
        },
      };
    case 'icecream':
      return {
        artKey,
        spec: {
          badge: '🍦 Heladería & Gelatería',
          tagline: 'Sabores, conos, vasos, pantalla cocina y pedidos al toque.',
          bgClass: 'bg-gradient-to-r from-pink-500 via-rose-500 to-fuchsia-600',
          textClass: 'text-white',
          subTextClass: 'text-pink-100',
          pillClass: 'bg-white/18 border-white/25 text-white',
          primaryBtnClass: 'bg-amber-300 hover:bg-amber-200 text-slate-950 shadow-lg shadow-amber-400/25',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-pink-700',
        },
      };
    case 'bakery':
      return {
        artKey,
        spec: {
          badge: '🥐 Panadería & Pastelería',
          tagline: 'Agenda tus tortas, horneadas del día y pedidos en mostrador.',
          bgClass: 'bg-gradient-to-r from-amber-700 via-orange-600 to-amber-500',
          textClass: 'text-white',
          subTextClass: 'text-amber-50',
          pillClass: 'bg-white/18 border-white/25 text-white',
          primaryBtnClass: 'bg-white hover:bg-amber-50 text-amber-900 shadow-lg',
          secondaryBtnClass: 'bg-amber-950/35 hover:bg-amber-950/50 text-white border border-white/25',
        },
      };
    case 'dermocosmetics':
      return {
        artKey,
        spec: {
          badge: '✨ Dermocosmética & Belleza',
          tagline: 'Controla lotes, vencimientos, tonos, tipo de piel y catálogo QR.',
          bgClass: 'bg-gradient-to-r from-fuchsia-700 via-rose-600 to-pink-500',
          textClass: 'text-white',
          subTextClass: 'text-rose-100',
          pillClass: 'bg-white/15 border-white/25 text-white',
          primaryBtnClass: 'bg-amber-300 hover:bg-amber-200 text-slate-950 shadow-lg',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-fuchsia-800',
        },
      };
    case 'pharmacy':
      return {
        artKey,
        spec: {
          badge: '💊 Farmacia & Droguería',
          tagline: 'Lotes, fechas de vencimiento, alertas de stock y cobro ágil.',
          bgClass: 'bg-gradient-to-r from-cyan-700 via-teal-600 to-sky-600',
          textClass: 'text-white',
          subTextClass: 'text-cyan-100',
          pillClass: 'bg-white/15 border-white/25 text-white',
          primaryBtnClass: 'bg-amber-300 hover:bg-amber-200 text-slate-950 shadow-lg',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-cyan-800',
        },
      };
    case 'hardware':
      return {
        artKey,
        spec: {
          badge: '🛠️ Ferretería & Construcción',
          tagline: 'Todo para construir y cobrar en un solo lugar con cotizaciones.',
          bgClass: 'bg-gradient-to-r from-orange-100 via-amber-50 to-orange-100 border border-orange-200/80',
          textClass: 'text-amber-950',
          subTextClass: 'text-amber-800/85',
          pillClass: 'bg-white/80 border-amber-200 text-amber-900',
          primaryBtnClass: 'bg-orange-600 hover:bg-orange-700 text-white shadow-lg shadow-orange-600/25',
          secondaryBtnClass: 'bg-white hover:bg-amber-50 text-amber-950 border border-amber-200',
        },
      };
    case 'minimarket':
      return {
        artKey,
        spec: {
          badge: '🛒 Minimarket & Supermercado',
          tagline: 'Vende rápido con código de barras, controla inventario y caja.',
          bgClass: 'bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600',
          textClass: 'text-white',
          subTextClass: 'text-emerald-100',
          pillClass: 'bg-white/15 border-white/25 text-white',
          primaryBtnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg shadow-amber-500/25',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-emerald-800',
        },
      };
    case 'butchery':
      return {
        artKey,
        spec: {
          badge: '🥩 Carnicería & Frigorífico',
          tagline: 'Cortes, pesaje por kilo, rendimiento de desposte y caja.',
          bgClass: 'bg-gradient-to-r from-rose-800 via-red-700 to-rose-700',
          textClass: 'text-white',
          subTextClass: 'text-rose-100',
          pillClass: 'bg-white/15 border-white/25 text-white',
          primaryBtnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-rose-800',
        },
      };
    case 'liquor':
      return {
        artKey,
        spec: {
          badge: '🍾 Licorería & Bebidas',
          tagline: 'Controla packs, envases retornables, delivery y ventas nocturnas.',
          bgClass: 'bg-gradient-to-r from-violet-800 via-purple-700 to-indigo-700',
          textClass: 'text-white',
          subTextClass: 'text-purple-100',
          pillClass: 'bg-white/15 border-white/25 text-white',
          primaryBtnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-purple-900',
        },
      };
    default:
      return {
        artKey: 'general',
        spec: {
          badge: '🏪 Comercio & Punto de Venta',
          tagline: 'Administra tus ventas, inventario, clientes y caja en un solo lugar.',
          bgClass: 'bg-gradient-to-r from-slate-800 via-indigo-800 to-sky-700',
          textClass: 'text-white',
          subTextClass: 'text-sky-100',
          pillClass: 'bg-white/15 border-white/25 text-white',
          primaryBtnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg',
          secondaryBtnClass: 'bg-white/95 hover:bg-white text-slate-900',
        },
      };
  }
}

const HERO_IMAGE_KEYS = new Set([
  'minimarket',
  'shoes',
  'electronics',
  'hardware',
  'dermocosmetics',
  'liquor',
]);

const RubroAnimatedArt: React.FC<{ artKey: string }> = ({ artKey }) => {
  const has3dRender = HERO_IMAGE_KEYS.has(artKey);

  return (
    <div className="relative w-52 sm:w-64 h-36 sm:h-44 flex items-center justify-center select-none pointer-events-none shrink-0">
      {/* Glow de fondo */}
      <div className="absolute inset-2 rounded-full bg-white/15 blur-2xl animate-pulse" />
      {/* Destellos flotantes */}
      <span className="absolute top-2 left-3 text-amber-300 text-xs komerz-hero-sparkle z-20">✦</span>
      <span className="absolute bottom-3 right-3 text-amber-200 text-sm komerz-hero-sparkle-delay z-20">✦</span>

      <div className="komerz-hero-float w-full h-full flex items-center justify-center">
        {has3dRender && (
          <img
            src={`/hero-art/${artKey}.jpg`}
            alt={artKey}
            className="w-full h-full object-contain scale-110"
            style={{
              WebkitMaskImage: 'radial-gradient(ellipse 72% 72% at 50% 50%, black 52%, transparent 95%)',
              maskImage: 'radial-gradient(ellipse 72% 72% at 50% 50%, black 52%, transparent 95%)',
            }}
          />
        )}

        {!has3dRender && artKey === 'clothing' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="dressGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#fce7f3" />
                <stop offset="100%" stopColor="#fbcfe8" />
              </linearGradient>
              <linearGradient id="bagPink" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#f8fafc" />
              </linearGradient>
              <linearGradient id="bagGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
              <radialGradient id="skinGlow" cx="35%" cy="35%">
                <stop offset="0%" stopColor="#fff1f2" />
                <stop offset="100%" stopColor="#fda4af" />
              </radialGradient>
            </defs>
            <ellipse cx="122" cy="148" rx="78" ry="9" fill="rgba(0,0,0,0.22)" />
            {/* Gancho flotante 3D */}
            <g className="komerz-hero-bob">
              <path d="M56 46 C56 36,69 36,69 44 L86 58 L28 58 L48 44" stroke="url(#bagGold)" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Base y tubo cromado del maniquí */}
            <rect x="108" y="108" width="7" height="34" rx="3.5" fill="url(#dressGrad)" />
            <ellipse cx="111.5" cy="143" rx="22" ry="5" fill="#e2e8f0" />
            {/* Maniquí 3D */}
            <circle cx="111.5" cy="27" r="10.5" fill="url(#skinGlow)" />
            <path d="M94 43 Q111.5 37 129 43 L122 74 L101 74 Z" fill="#f472b6" />
            <path d="M101 74 L122 74 L138 122 Q111.5 130 85 122 Z" fill="url(#dressGrad)" />
            <path d="M106 76 L100 120 M117 76 L124 120" stroke="rgba(244,114,182,0.35)" strokeWidth="2" strokeLinecap="round" />
            {/* Bolsas de boutique 3D */}
            <g className="komerz-hero-bob">
              <rect x="148" y="76" width="38" height="52" rx="7" fill="url(#bagPink)" />
              <path d="M157 76 C157 62,177 62,177 76" stroke="#e11d48" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <circle cx="167" cy="102" r="6" fill="#f43f5e" />
              <rect x="176" y="96" width="32" height="40" rx="6" fill="url(#bagGold)" />
              <path d="M184 96 C184 86,200 86,200 96" stroke="#78350f" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          </svg>
        )}

        {!has3dRender && artKey === 'restaurant' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <radialGradient id="clocheSilver" cx="35%" cy="28%" r="70%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="45%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#64748b" />
              </radialGradient>
              <linearGradient id="plateBase" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#94a3b8" />
                <stop offset="50%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#64748b" />
              </linearGradient>
              <linearGradient id="bowlGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="100%" stopColor="#c2410c" />
              </linearGradient>
            </defs>
            <ellipse cx="120" cy="146" rx="80" ry="9" fill="rgba(0,0,0,0.28)" />
            {/* Vapor suave */}
            <path d="M92 48 Q86 35 92 22" stroke="#fde68a" strokeWidth="3.5" fill="none" strokeLinecap="round" className="komerz-hero-steam" />
            <path d="M112 42 Q106 28 112 16" stroke="#fef3c7" strokeWidth="3.5" fill="none" strokeLinecap="round" className="komerz-hero-steam" />
            {/* Campana cloche 3D */}
            <path d="M56 116 C56 68,154 68,154 116 Z" fill="url(#clocheSilver)" />
            <path d="M68 106 C74 82,108 78,108 78" stroke="rgba(255,255,255,0.85)" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <circle cx="105" cy="66" r="7.5" fill="url(#clocheSilver)" />
            <rect x="44" y="115" width="122" height="10" rx="5" fill="url(#plateBase)" />
            {/* Gorro chef 3D */}
            <g className="komerz-hero-bob">
              <path d="M160 66 C150 54,164 40,178 45 C190 38,204 52,194 66 L192 82 L162 82 Z" fill="#ffffff" />
              <rect x="162" y="78" width="30" height="6" rx="2" fill="#e2e8f0" />
            </g>
            {/* Bowl gourmet */}
            <path d="M150 104 L204 104 C200 128,154 128,150 104 Z" fill="url(#bowlGrad)" />
            <ellipse cx="177" cy="104" rx="27" ry="5" fill="#fde047" />
          </svg>
        )}

        {!has3dRender && artKey === 'icecream' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="coneGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
              <radialGradient id="scoopPink" cx="35%" cy="30%">
                <stop offset="0%" stopColor="#fff1f2" />
                <stop offset="55%" stopColor="#f9a8d4" />
                <stop offset="100%" stopColor="#ec4899" />
              </radialGradient>
              <radialGradient id="scoopMint" cx="35%" cy="30%">
                <stop offset="0%" stopColor="#ecfdf5" />
                <stop offset="60%" stopColor="#6ee7b7" />
                <stop offset="100%" stopColor="#059669" />
              </radialGradient>
              <radialGradient id="scoopVan" cx="35%" cy="30%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#fef08a" />
                <stop offset="100%" stopColor="#eab308" />
              </radialGradient>
            </defs>
            <ellipse cx="122" cy="148" rx="68" ry="8" fill="rgba(0,0,0,0.22)" />
            <polygon points="84,84 126,84 105,144" fill="url(#coneGrad)" />
            <g className="komerz-hero-bob">
              <circle cx="92" cy="72" r="20" fill="url(#scoopPink)" />
              <circle cx="118" cy="72" r="20" fill="url(#scoopMint)" />
              <circle cx="105" cy="50" r="21" fill="url(#scoopVan)" />
              <circle cx="105" cy="26" r="7" fill="#dc2626" />
              <circle cx="103" cy="24" r="2" fill="#ffffff" />
            </g>
            <path d="M148 98 L192 98 L184 134 L156 134 Z" fill="#ffffff" />
            <circle cx="170" cy="88" r="18" fill="url(#scoopPink)" />
          </svg>
        )}

        {!has3dRender && artKey === 'bakery' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="cakeBody" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fef3c7" />
                <stop offset="100%" stopColor="#fde68a" />
              </linearGradient>
              <linearGradient id="frosting" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f472b6" />
                <stop offset="100%" stopColor="#db2777" />
              </linearGradient>
              <linearGradient id="croissantGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fcd34d" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <ellipse cx="122" cy="146" rx="78" ry="9" fill="rgba(0,0,0,0.24)" />
            <rect x="62" y="80" width="84" height="50" rx="12" fill="url(#cakeBody)" />
            <path d="M62 90 Q76 102 90 90 Q104 102 118 90 Q132 102 146 90 L146 80 L62 80 Z" fill="url(#frosting)" />
            <rect x="101" y="56" width="6" height="24" rx="3" fill="#38bdf8" />
            <circle cx="104" cy="50" r="6" fill="#fde047" className="animate-pulse" />
            <g className="komerz-hero-bob">
              <path d="M152 114 Q176 76 204 114 Q178 130 152 114 Z" fill="url(#croissantGrad)" />
            </g>
          </svg>
        )}

        {!has3dRender && artKey === 'pharmacy' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="bottleWhite" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </linearGradient>
              <linearGradient id="capTeal" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>
            <ellipse cx="120" cy="146" rx="72" ry="9" fill="rgba(0,0,0,0.22)" />
            <rect x="64" y="64" width="52" height="72" rx="11" fill="url(#bottleWhite)" />
            <rect x="72" y="48" width="36" height="16" rx="5" fill="url(#capTeal)" />
            <rect x="85" y="84" width="10" height="32" rx="3" fill="#10b981" />
            <rect x="74" y="95" width="32" height="10" rx="3" fill="#10b981" />
            <g className="komerz-hero-bob">
              <rect x="138" y="74" width="52" height="24" rx="12" transform="rotate(-25 164 86)" fill="#fbbf24" />
              <path d="M138 74 L164 74 L164 98 L138 98 A12 12 0 0 1 138 74 Z" transform="rotate(-25 164 86)" fill="#ef4444" />
            </g>
          </svg>
        )}

        {!has3dRender && artKey === 'butchery' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="woodBoard" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#78350f" />
              </linearGradient>
              <radialGradient id="steakGrad" cx="40%" cy="35%">
                <stop offset="0%" stopColor="#fecdd3" />
                <stop offset="65%" stopColor="#fb7185" />
                <stop offset="100%" stopColor="#be123c" />
              </radialGradient>
            </defs>
            <ellipse cx="122" cy="146" rx="78" ry="9" fill="rgba(0,0,0,0.24)" />
            <rect x="52" y="94" width="132" height="36" rx="12" fill="url(#woodBoard)" />
            <g className="komerz-hero-bob">
              <path d="M72 94 C72 62,152 60,162 88 C166 106,80 110,72 94 Z" fill="url(#steakGrad)" stroke="#9f1239" strokeWidth="4" />
              <circle cx="106" cy="84" r="7" fill="#fff1f2" />
            </g>
          </svg>
        )}

        {!has3dRender && artKey === 'general' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="storeWall3d" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#f1f5f9" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </linearGradient>
              <linearGradient id="storeSide3d" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#94a3b8" />
              </linearGradient>
              <linearGradient id="awningOrange" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#ea580c" />
              </linearGradient>
              <linearGradient id="awningCream" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#fef3c7" />
              </linearGradient>
              <linearGradient id="windowGlass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#e0f2fe" />
                <stop offset="50%" stopColor="#bae6fd" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
              <linearGradient id="bagEmerald" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>

            {/* Sombra respirando en el suelo */}
            <ellipse
              cx="118"
              cy="148"
              rx="82"
              ry="9"
              fill="rgba(0,0,0,0.28)"
              className="komerz-hero-shadow"
            />

            {/* Base / escalón de la tienda */}
            <rect x="44" y="132" width="136" height="10" rx="5" fill="#1e293b" opacity="0.7" />
            <rect x="48" y="129" width="128" height="7" rx="3.5" fill="#cbd5e1" />

            {/* Cuerpo 3D de la tienda */}
            <rect x="52" y="54" width="118" height="76" rx="12" fill="url(#storeWall3d)" />
            {/* Lateral 3D sutil */}
            <path d="M164 56 L172 60 L172 128 L164 130 Z" fill="url(#storeSide3d)" />

            {/* Puerta con letrero ABIERTO balanceándose */}
            <rect x="64" y="74" width="34" height="56" rx="6" fill="#0f172a" />
            <rect x="68" y="78" width="26" height="32" rx="4" fill="#38bdf8" opacity="0.85" />
            <circle cx="93" cy="105" r="2" fill="#fbbf24" />
            <g className="komerz-hero-swing" style={{ transformOrigin: '81px 82px' }}>
              <line x1="75" y1="84" x2="81" y2="80" stroke="#e2e8f0" strokeWidth="1" />
              <line x1="87" y1="84" x2="81" y2="80" stroke="#e2e8f0" strokeWidth="1" />
              <rect x="71" y="84" width="20" height="10" rx="3" fill="#10b981" stroke="#ffffff" strokeWidth="1" />
              <rect x="74" y="88" width="14" height="2" rx="1" fill="#ffffff" />
            </g>

            {/* Vitrina de vidrio con estantes y productos coloridos */}
            <rect x="106" y="74" width="54" height="42" rx="7" fill="url(#windowGlass)" stroke="#ffffff" strokeWidth="2.5" />
            {/* Estantes interiores */}
            <line x1="110" y1="95" x2="156" y2="95" stroke="#0284c7" strokeWidth="1.5" opacity="0.45" />
            <line x1="110" y1="110" x2="156" y2="110" stroke="#0284c7" strokeWidth="1.5" opacity="0.45" />
            {/* Mini productos en vitrina */}
            <rect x="114" y="83" width="8" height="11" rx="2" fill="#f43f5e" />
            <rect x="125" y="81" width="9" height="13" rx="2" fill="#f59e0b" />
            <rect x="137" y="84" width="8" height="10" rx="2" fill="#10b981" />
            <rect x="147" y="82" width="7" height="12" rx="2" fill="#8b5cf6" />
            <rect x="115" y="99" width="11" height="10" rx="2" fill="#0ea5e9" />
            <rect x="129" y="98" width="10" height="11" rx="2" fill="#ec4899" />
            <rect x="142" y="100" width="10" height="9" rx="2" fill="#14b8a6" />
            {/* Reflejo diagonal en vidrio */}
            <path d="M112 76 L124 76 L112 104 L108 104 Z" fill="#ffffff" opacity="0.45" />

            {/* Sombra bajo el toldo */}
            <rect x="52" y="57" width="120" height="6" fill="#0f172a" opacity="0.16" />

            {/* Toldo rayado con ondas */}
            <path d="M44 55 L178 55 L168 30 L54 30 Z" fill="url(#awningOrange)" />
            <path d="M68 30 L64 55 L82 55 L84 30 Z" fill="url(#awningCream)" />
            <path d="M102 30 L100 55 L118 55 L118 30 Z" fill="url(#awningCream)" />
            <path d="M136 30 L136 55 L154 55 L152 30 Z" fill="url(#awningCream)" />
            {/* Ondas inferiores del toldo */}
            <circle cx="53" cy="55" r="9" fill="#ea580c" />
            <circle cx="71" cy="55" r="9" fill="#fef3c7" />
            <circle cx="89" cy="55" r="9" fill="#ea580c" />
            <circle cx="107" cy="55" r="9" fill="#fef3c7" />
            <circle cx="125" cy="55" r="9" fill="#ea580c" />
            <circle cx="143" cy="55" r="9" fill="#fef3c7" />
            <circle cx="161" cy="55" r="9" fill="#ea580c" />
            <circle cx="174" cy="55" r="6" fill="#d97706" />

            {/* Bolsa de compras flotando a la derecha */}
            <g className="komerz-hero-bob">
              <path d="M188 94 C188 84, 206 84, 206 94" fill="none" stroke="#fcd34d" strokeWidth="3" strokeLinecap="round" />
              <rect x="180" y="94" width="34" height="36" rx="8" fill="url(#bagEmerald)" stroke="#ffffff" strokeWidth="2" />
              <circle cx="197" cy="112" r="5" fill="#fef08a" />
            </g>

            {/* Moneda dorada flotando arriba a la izquierda */}
            <g className="komerz-hero-steam">
              <circle cx="36" cy="48" r="10" fill="#fbbf24" stroke="#ffffff" strokeWidth="2" />
              <circle cx="36" cy="48" r="5.5" fill="#f59e0b" />
            </g>
          </svg>
        )}
      </div>

      <style>{`
        @keyframes komerzHeroFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-7px); }
        }
        @keyframes komerzHeroBob {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-4px) rotate(1.5deg); }
        }
        @keyframes komerzHeroSteam {
          0% { opacity: 0.2; transform: translateY(3px); }
          50% { opacity: 0.9; transform: translateY(-4px); }
          100% { opacity: 0.2; transform: translateY(3px); }
        }
        @keyframes komerzHeroSparkle {
          0%, 100% { opacity: 0.35; transform: scale(0.85); }
          50% { opacity: 1; transform: scale(1.25); }
        }
        @keyframes komerzHeroSwing {
          0%, 100% { transform: rotate(-6deg); }
          50% { transform: rotate(6deg); }
        }
        @keyframes komerzHeroShadow {
          0%, 100% { transform: scaleX(1); opacity: 0.28; }
          50% { transform: scaleX(0.9); opacity: 0.18; }
        }
        .komerz-hero-float { animation: komerzHeroFloat 4.2s ease-in-out infinite; }
        .komerz-hero-swing { animation: komerzHeroSwing 3s ease-in-out infinite; }
        .komerz-hero-shadow { transform-origin: 118px 148px; animation: komerzHeroShadow 4.2s ease-in-out infinite; }
        .komerz-hero-bob { animation: komerzHeroBob 3.4s ease-in-out infinite; transform-origin: center; }
        .komerz-hero-steam { animation: komerzHeroSteam 2.6s ease-in-out infinite; }
        .komerz-hero-sparkle { animation: komerzHeroSparkle 2.4s ease-in-out infinite; }
        .komerz-hero-sparkle-delay { animation: komerzHeroSparkle 2.4s ease-in-out 1.1s infinite; }
      `}</style>
    </div>
  );
};

export const BusinessHeroBanner: React.FC<BusinessHeroBannerProps> = ({
  businessName,
  businessType,
  branchName,
  sellerName,
  productsCount,
  customersCount,
  salesTodayCount,
}) => {
  const { artKey, spec } = resolveHeroSpec(businessType);

  return (
    <div className={`relative overflow-hidden rounded-3xl p-5 sm:p-7 shadow-lg ${spec.bgClass}`}>
      {/* Burbujas decorativas suaves */}
      <div className="absolute -top-12 -right-10 w-48 h-48 rounded-full bg-white/10 pointer-events-none" />
      <div className="absolute -bottom-16 left-1/3 w-56 h-56 rounded-full bg-white/5 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black border backdrop-blur-xs ${spec.pillClass}`}>
              <Sparkles className="w-3 h-3" />
              {spec.badge}
            </span>
            {sellerName && (
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${spec.pillClass}`}>
                Modo Vendedor · {businessName}
              </span>
            )}
            {branchName && (
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${spec.pillClass}`}>
                {branchName}
              </span>
            )}
          </div>

          <div>
            <h1 className={`text-2xl sm:text-3xl font-black tracking-tight leading-tight ${spec.textClass}`}>
              {sellerName ? `¡Hola, ${sellerName}! 👋` : businessName}
            </h1>
            <p className={`text-xs sm:text-sm font-medium mt-1 ${spec.subTextClass}`}>
              {spec.tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${spec.pillClass}`}>
              📦 {productsCount} productos
            </span>
            {typeof customersCount === 'number' && (
              <span className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${spec.pillClass}`}>
                👥 {customersCount} clientes
              </span>
            )}
            <span className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${spec.pillClass}`}>
              🧾 {salesTodayCount} {sellerName ? 'mis ventas hoy' : 'ventas hoy'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link
              to="/app/pos"
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 ${spec.primaryBtnClass}`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Nueva venta
            </Link>
            <Link
              to="/app/products"
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 shadow-sm ${spec.secondaryBtnClass}`}
            >
              <Package className="w-3.5 h-3.5" />
              Productos
            </Link>
            <Link
              to="/app/cash"
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 border transition-all active:scale-95 ${spec.pillClass} hover:opacity-90`}
            >
              <Wallet className="w-3.5 h-3.5" />
              Caja
            </Link>
          </div>
        </div>

        <div className="self-center md:self-auto">
          <RubroAnimatedArt artKey={artKey} />
        </div>
      </div>
    </div>
  );
};
