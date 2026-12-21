import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Package, Wallet, Sparkles } from 'lucide-react';
import { normalizeBusinessKind } from '@/utils/businessUnits';

interface BusinessHeroBannerProps {
  businessName: string;
  businessType?: string | null;
  branchName?: string;
  productsCount: number;
  customersCount: number;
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

const RubroAnimatedArt: React.FC<{ artKey: string }> = ({ artKey }) => {
  return (
    <div className="relative w-44 sm:w-56 h-32 sm:h-40 flex items-center justify-center select-none pointer-events-none shrink-0">
      {/* Glow de fondo */}
      <div className="absolute inset-2 rounded-full bg-white/15 blur-2xl animate-pulse" />
      {/* Destellos flotantes */}
      <span className="absolute top-2 left-4 text-amber-300 text-xs komerz-hero-sparkle">✦</span>
      <span className="absolute bottom-4 right-3 text-amber-200 text-sm komerz-hero-sparkle-delay">✦</span>

      <div className="komerz-hero-float w-full h-full flex items-center justify-center">
        {artKey === 'clothing' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="136" rx="68" ry="8" fill="rgba(0,0,0,0.18)" />
            {/* Gancho */}
            <path d="M52 44 C52 36,64 36,64 42 L80 54 L26 54 L44 42" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            {/* Maniquí con vestido */}
            <rect x="102" y="102" width="6" height="30" rx="3" fill="#e2e8f0" />
            <ellipse cx="105" cy="133" rx="18" ry="4" fill="#cbd5e1" />
            <circle cx="105" cy="28" r="9" fill="#fbcfe8" />
            <path d="M90 42 Q105 38 120 42 L114 70 L96 70 Z" fill="#f9a8d4" />
            <path d="M96 70 L114 70 L128 112 Q105 118 82 112 Z" fill="#ffffff" />
            {/* Bolsas de boutique */}
            <g className="komerz-hero-bob">
              <rect x="136" y="74" width="32" height="44" rx="5" fill="#ffffff" />
              <path d="M144 74 C144 64,160 64,160 74" stroke="#f43f5e" strokeWidth="3" fill="none" />
              <circle cx="152" cy="96" r="5" fill="#f43f5e" />
              <rect x="160" y="90" width="26" height="34" rx="5" fill="#fbbf24" />
              <path d="M167 90 C167 82,179 82,179 90" stroke="#78350f" strokeWidth="2.5" fill="none" />
            </g>
          </svg>
        )}

        {artKey === 'shoes' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="134" rx="70" ry="8" fill="rgba(0,0,0,0.22)" />
            {/* Caja de calzado */}
            <rect x="128" y="88" width="60" height="38" rx="6" fill="#fbbf24" />
            <rect x="124" y="82" width="68" height="12" rx="4" fill="#f59e0b" />
            {/* Zapatilla */}
            <g className="komerz-hero-bob">
              <path d="M38 98 Q48 64 78 68 L98 46 Q116 58 134 78 Q154 84 156 100 L38 104 Z" fill="#ffffff" />
              <path d="M36 102 L158 100 Q158 112 146 114 L42 114 Q34 112 36 102 Z" fill="#38bdf8" />
              <path d="M72 80 L118 88" stroke="#6366f1" strokeWidth="5" strokeLinecap="round" />
              <path d="M84 64 L94 68 M92 56 L102 60" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" />
            </g>
          </svg>
        )}

        {artKey === 'electronics' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="135" rx="72" ry="8" fill="rgba(0,0,0,0.25)" />
            {/* Laptop */}
            <rect x="46" y="42" width="96" height="62" rx="7" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.5" />
            <rect x="52" y="48" width="84" height="50" rx="4" fill="#0ea5e9" />
            <path d="M36 106 L152 106 L160 116 L28 116 Z" fill="#cbd5e1" />
            {/* Smartphone + rayo */}
            <g className="komerz-hero-bob">
              <rect x="148" y="54" width="38" height="68" rx="8" fill="#0f172a" stroke="#60a5fa" strokeWidth="2.5" />
              <rect x="153" y="61" width="28" height="52" rx="4" fill="#1d4ed8" />
              <path d="M169 72 L161 88 L168 88 L165 102 L175 84 L168 84 Z" fill="#fbbf24" />
            </g>
          </svg>
        )}

        {artKey === 'restaurant' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="134" rx="70" ry="8" fill="rgba(0,0,0,0.25)" />
            {/* Vapor */}
            <path d="M88 46 Q83 36 88 26" stroke="#fde68a" strokeWidth="3" fill="none" strokeLinecap="round" className="komerz-hero-steam" />
            <path d="M106 42 Q101 30 106 20" stroke="#fde68a" strokeWidth="3" fill="none" strokeLinecap="round" className="komerz-hero-steam" />
            {/* Campana cloche */}
            <path d="M56 108 C56 68,144 68,144 108 Z" fill="#e2e8f0" />
            <path d="M64 104 C68 78,104 74,104 74" stroke="#ffffff" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="100" cy="64" r="6" fill="#cbd5e1" />
            <rect x="46" y="108" width="108" height="8" rx="4" fill="#94a3b8" />
            {/* Gorro chef */}
            <g className="komerz-hero-bob">
              <path d="M150 64 C142 54,154 42,166 46 C176 40,188 52,180 64 L178 78 L152 78 Z" fill="#ffffff" />
            </g>
            {/* Bowl */}
            <path d="M142 98 L188 98 C186 118,144 118,142 98 Z" fill="#fb923c" />
          </svg>
        )}

        {artKey === 'icecream' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="136" rx="58" ry="8" fill="rgba(0,0,0,0.18)" />
            {/* Cono */}
            <polygon points="82,78 118,78 100,132" fill="#f59e0b" />
            <line x1="88" y1="90" x2="112" y2="90" stroke="#b45309" strokeWidth="2" />
            <line x1="92" y1="104" x2="108" y2="104" stroke="#b45309" strokeWidth="2" />
            <g className="komerz-hero-bob">
              <circle cx="88" cy="68" r="18" fill="#fbcfe8" />
              <circle cx="112" cy="68" r="18" fill="#a7f3d0" />
              <circle cx="100" cy="48" r="19" fill="#fde68a" />
              <circle cx="100" cy="27" r="6" fill="#ef4444" />
            </g>
            {/* Vasito */}
            <path d="M138 92 L176 92 L170 124 L144 124 Z" fill="#ffffff" />
            <circle cx="157" cy="84" r="15" fill="#f472b6" />
          </svg>
        )}

        {artKey === 'bakery' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="135" rx="68" ry="8" fill="rgba(0,0,0,0.2)" />
            {/* Torta */}
            <rect x="60" y="76" width="76" height="44" rx="10" fill="#fef3c7" />
            <path d="M60 86 Q72 96 84 86 Q96 96 108 86 Q120 96 136 86 L136 76 L60 76 Z" fill="#ec4899" />
            <rect x="95" y="56" width="6" height="20" rx="2" fill="#38bdf8" />
            <circle cx="98" cy="51" r="5" fill="#fbbf24" className="animate-pulse" />
            {/* Croissant */}
            <g className="komerz-hero-bob">
              <path d="M142 106 Q162 76 186 106 Q164 120 142 106 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
            </g>
          </svg>
        )}

        {artKey === 'dermocosmetics' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="135" rx="64" ry="8" fill="rgba(0,0,0,0.2)" />
            {/* Sérum con gotero */}
            <rect x="66" y="62" width="38" height="62" rx="9" fill="#fdf2f8" />
            <rect x="74" y="48" width="22" height="14" rx="3" fill="#be185d" />
            <rect x="80" y="28" width="10" height="20" rx="5" fill="#1e293b" />
            <rect x="72" y="80" width="26" height="26" rx="4" fill="#fbcfe8" />
            {/* Crema facial */}
            <g className="komerz-hero-bob">
              <rect x="118" y="86" width="54" height="38" rx="10" fill="#ffffff" />
              <rect x="116" y="76" width="58" height="12" rx="5" fill="#fbbf24" />
              <circle cx="145" cy="105" r="7" fill="#f472b6" />
            </g>
          </svg>
        )}

        {artKey === 'pharmacy' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="135" rx="64" ry="8" fill="rgba(0,0,0,0.2)" />
            {/* Frasco */}
            <rect x="60" y="62" width="44" height="62" rx="8" fill="#ffffff" />
            <rect x="66" y="48" width="32" height="14" rx="4" fill="#0ea5e9" />
            {/* Cruz médica */}
            <rect x="78" y="78" width="8" height="26" rx="2" fill="#10b981" />
            <rect x="69" y="87" width="26" height="8" rx="2" fill="#10b981" />
            {/* Cápsula flotante */}
            <g className="komerz-hero-bob">
              <rect x="126" y="70" width="44" height="20" rx="10" transform="rotate(-25 148 80)" fill="#fbbf24" />
              <path d="M126 70 L148 70 L148 90 L126 90 A10 10 0 0 1 126 70 Z" transform="rotate(-25 148 80)" fill="#ef4444" />
            </g>
          </svg>
        )}

        {artKey === 'hardware' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="134" rx="74" ry="8" fill="rgba(0,0,0,0.12)" />
            {/* Ladrillos */}
            <rect x="46" y="102" width="48" height="18" rx="3" fill="#dc2626" />
            <rect x="58" y="84" width="48" height="18" rx="3" fill="#ea580c" />
            {/* Casco */}
            <g className="komerz-hero-bob">
              <path d="M84 68 C84 40,136 40,136 68 Z" fill="#facc15" />
              <rect x="78" y="66" width="64" height="8" rx="4" fill="#eab308" />
            </g>
            {/* Tarros de pintura */}
            <rect x="122" y="78" width="42" height="46" rx="5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
            <rect x="128" y="92" width="30" height="18" rx="3" fill="#f59e0b" />
            <rect x="168" y="92" width="26" height="32" rx="4" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
            <rect x="166" y="88" width="30" height="6" rx="2" fill="#ef4444" />
          </svg>
        )}

        {artKey === 'minimarket' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="136" rx="72" ry="8" fill="rgba(0,0,0,0.2)" />
            {/* Góndola */}
            <rect x="48" y="34" width="84" height="92" rx="10" fill="#ffffff" />
            <rect x="56" y="44" width="14" height="20" rx="3" fill="#ef4444" />
            <rect x="74" y="44" width="14" height="20" rx="3" fill="#3b82f6" />
            <rect x="92" y="44" width="14" height="20" rx="3" fill="#f59e0b" />
            <rect x="110" y="44" width="14" height="20" rx="3" fill="#10b981" />
            <rect x="56" y="74" width="14" height="20" rx="3" fill="#ec4899" />
            <rect x="74" y="74" width="14" height="20" rx="3" fill="#06b6d4" />
            <rect x="92" y="74" width="14" height="20" rx="3" fill="#eab308" />
            <rect x="110" y="74" width="14" height="20" rx="3" fill="#8b5cf6" />
            <rect x="54" y="65" width="72" height="4" rx="2" fill="#cbd5e1" />
            <rect x="54" y="95" width="72" height="4" rx="2" fill="#cbd5e1" />
            {/* Caja registradora / canasta */}
            <g className="komerz-hero-bob">
              <rect x="140" y="84" width="46" height="38" rx="7" fill="#fbbf24" />
              <rect x="148" y="72" width="30" height="12" rx="3" fill="#10b981" />
            </g>
          </svg>
        )}

        {artKey === 'butchery' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="134" rx="68" ry="8" fill="rgba(0,0,0,0.2)" />
            {/* Tabla de corte */}
            <rect x="50" y="86" width="114" height="32" rx="10" fill="#d97706" />
            {/* Corte de carne */}
            <g className="komerz-hero-bob">
              <path d="M68 88 C68 62,134 60,142 84 C146 98,74 102,68 88 Z" fill="#fda4af" stroke="#be123c" strokeWidth="4" />
              <circle cx="96" cy="80" r="6" fill="#ffffff" />
            </g>
          </svg>
        )}

        {artKey === 'liquor' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="136" rx="62" ry="8" fill="rgba(0,0,0,0.22)" />
            {/* Botella */}
            <rect x="74" y="60" width="34" height="64" rx="8" fill="#10b981" />
            <rect x="84" y="34" width="14" height="28" rx="4" fill="#059669" />
            <rect x="82" y="28" width="18" height="8" rx="2" fill="#fbbf24" />
            <rect x="80" y="80" width="22" height="24" rx="3" fill="#fef3c7" />
            {/* Copa / Vaso con hielo */}
            <g className="komerz-hero-bob">
              <path d="M128 74 L164 74 L158 118 L134 118 Z" fill="rgba(255,255,255,0.88)" />
              <rect x="136" y="84" width="10" height="10" rx="2" fill="#bae6fd" />
              <rect x="148" y="92" width="10" height="10" rx="2" fill="#e0f2fe" />
            </g>
          </svg>
        )}

        {artKey === 'general' && (
          <svg viewBox="0 0 220 150" className="w-full h-full drop-shadow-xl">
            <ellipse cx="110" cy="135" rx="68" ry="8" fill="rgba(0,0,0,0.2)" />
            <rect x="64" y="54" width="92" height="66" rx="12" fill="#ffffff" />
            <path d="M56 54 L164 54 L154 34 L66 34 Z" fill="#f59e0b" />
            <g className="komerz-hero-bob">
              <rect x="82" y="72" width="56" height="34" rx="6" fill="#e0f2fe" />
              <circle cx="110" cy="89" r="9" fill="#0284c7" />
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
        .komerz-hero-float { animation: komerzHeroFloat 4.2s ease-in-out infinite; }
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
            {branchName && (
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${spec.pillClass}`}>
                {branchName}
              </span>
            )}
          </div>

          <div>
            <h1 className={`text-2xl sm:text-3xl font-black tracking-tight leading-tight ${spec.textClass}`}>
              {businessName}
            </h1>
            <p className={`text-xs sm:text-sm font-medium mt-1 ${spec.subTextClass}`}>
              {spec.tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${spec.pillClass}`}>
              📦 {productsCount} productos
            </span>
            <span className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${spec.pillClass}`}>
              👥 {customersCount} clientes
            </span>
            <span className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${spec.pillClass}`}>
              🧾 {salesTodayCount} ventas hoy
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
