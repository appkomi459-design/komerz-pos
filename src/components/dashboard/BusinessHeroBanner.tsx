import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Package, Wallet, Sparkles } from 'lucide-react';
import { Lottie } from 'lottie-react';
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

const lottieCache = new Map<string, object>();

const RubroAnimatedArt: React.FC<{ artKey: string }> = ({ artKey }) => {
  const [lottieData, setLottieData] = useState<object | null>(() => lottieCache.get(artKey) || null);

  useEffect(() => {
    let cancelled = false;
    const cached = lottieCache.get(artKey);
    if (cached) {
      setLottieData(cached);
      return;
    }
    setLottieData(null);
    fetch(`/lottie/${artKey}.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data === 'object') {
          lottieCache.set(artKey, data);
          setLottieData(data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [artKey]);

  return (
    <div className="relative w-64 sm:w-80 lg:w-96 h-44 sm:h-52 lg:h-56 flex items-center justify-center select-none pointer-events-none shrink-0">
      {/* Glow de fondo */}
      <div className="absolute inset-2 rounded-full bg-white/15 blur-2xl animate-pulse" />
      {/* Destellos flotantes */}
      <span className="absolute top-2 left-3 text-amber-300 text-xs komerz-hero-sparkle z-20">✦</span>
      <span className="absolute bottom-3 right-3 text-amber-200 text-sm komerz-hero-sparkle-delay z-20">✦</span>

      <div className="komerz-hero-float w-full h-full flex items-center justify-center">
        {lottieData ? (
          <Lottie
            src={lottieData}
            loop
            autoplay
            className="w-full h-full max-h-56 drop-shadow-2xl"
          />
        ) : (
          <>
            {artKey === 'minimarket' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="shelfFront" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#f1f5f9" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </linearGradient>
              <linearGradient id="shelfSide" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#cbd5e1" />
                <stop offset="100%" stopColor="#94a3b8" />
              </linearGradient>
              <linearGradient id="cartGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="scannerBody" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
            </defs>
            <ellipse cx="122" cy="148" rx="84" ry="9" fill="rgba(0,0,0,0.26)" className="komerz-hero-shadow" />
            {/* Estantería 3D con lateral y techo */}
            <path d="M138 36 L148 42 L148 132 L138 130 Z" fill="url(#shelfSide)" />
            <rect x="44" y="34" width="96" height="98" rx="12" fill="url(#shelfFront)" stroke="#ffffff" strokeWidth="2" />
            {/* Letrero verde superior */}
            <rect x="52" y="24" width="80" height="16" rx="6" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
            <rect x="64" y="30" width="56" height="4" rx="2" fill="#ffffff" opacity="0.9" />
            {/* Repisas 3D */}
            <rect x="52" y="65" width="80" height="6" rx="3" fill="#475569" />
            <rect x="52" y="98" width="80" height="6" rx="3" fill="#475569" />
            {/* Productos 3D en repisas */}
            <rect x="56" y="45" width="14" height="20" rx="3" fill="#f43f5e" />
            <rect x="59" y="48" width="4" height="12" rx="1" fill="#ffffff" opacity="0.45" />
            <rect x="74" y="43" width="16" height="22" rx="3" fill="#3b82f6" />
            <rect x="77" y="47" width="10" height="6" rx="1" fill="#bae6fd" />
            <rect x="94" y="46" width="14" height="19" rx="3" fill="#f59e0b" />
            <rect x="112" y="44" width="15" height="21" rx="3" fill="#10b981" />
            <rect x="56" y="76" width="17" height="22" rx="3" fill="#ec4899" />
            <rect x="77" y="78" width="15" height="20" rx="3" fill="#06b6d4" />
            <rect x="96" y="75" width="16" height="23" rx="3" fill="#eab308" />
            <rect x="115" y="77" width="13" height="21" rx="3" fill="#8b5cf6" />
            <rect x="58" y="108" width="22" height="18" rx="4" fill="#10b981" />
            <rect x="85" y="107" width="20" height="19" rx="4" fill="#f97316" />
            <rect x="110" y="109" width="18" height="17" rx="4" fill="#0ea5e9" />
            {/* Carrito 3D + Lector de barras */}
            <g className="komerz-hero-bob">
              <path d="M142 74 L154 74 L164 114 L204 114 L212 86 L158 86" fill="url(#cartGold)" stroke="#ffffff" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              <line x1="168" y1="93" x2="204" y2="93" stroke="#fef3c7" strokeWidth="2" opacity="0.7" />
              <line x1="171" y1="103" x2="201" y2="103" stroke="#fef3c7" strokeWidth="2" opacity="0.7" />
              <circle cx="168" cy="124" r="6" fill="#0f172a" stroke="#ffffff" strokeWidth="2" />
              <circle cx="198" cy="124" r="6" fill="#0f172a" stroke="#ffffff" strokeWidth="2" />
            </g>
            {/* Láser rojo de código de barras parpadeando */}
            <line x1="154" y1="54" x2="188" y2="54" stroke="#f43f5e" strokeWidth="3" strokeLinecap="round" className="animate-pulse" />
            <rect x="176" y="42" width="24" height="14" rx="5" fill="url(#scannerBody)" />
          </svg>
        )}

        {artKey === 'shoes' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="shoeBoxFront" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="100%" stopColor="#c2410c" />
              </linearGradient>
              <linearGradient id="shoeBoxSide" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ea580c" />
                <stop offset="100%" stopColor="#7c2d12" />
              </linearGradient>
              <linearGradient id="sneakerUpper" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#c084fc" />
                <stop offset="55%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#3730a3" />
              </linearGradient>
              <linearGradient id="soleGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </linearGradient>
            </defs>
            <ellipse cx="122" cy="148" rx="84" ry="9" fill="rgba(0,0,0,0.26)" className="komerz-hero-shadow" />
            {/* Caja de calzado 3D */}
            <path d="M126 84 L138 78 L138 124 L126 132 Z" fill="url(#shoeBoxSide)" />
            <rect x="42" y="84" width="84" height="48" rx="8" fill="url(#shoeBoxFront)" />
            <rect x="38" y="75" width="92" height="14" rx="5" fill="#ffedd5" />
            <circle cx="84" cy="108" r="10" fill="#ffffff" opacity="0.25" />
            {/* Zapatilla deportiva 3D premium */}
            <g className="komerz-hero-bob">
              {/* Suela 3D con cámara de aire */}
              <path d="M74 110 C74 121, 202 121, 204 108 L199 98 L78 98 Z" fill="url(#soleGrad)" />
              <rect x="94" y="106" width="26" height="6" rx="3" fill="#38bdf8" />
              {/* Cuerpo de la zapatilla */}
              <path d="M80 99 L90 60 C104 69, 120 67, 130 51 L158 73 C178 79, 199 86, 200 99 Z" fill="url(#sneakerUpper)" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
              {/* Panel lateral y swoosh dorado */}
              <path d="M104 92 Q138 89 168 82" stroke="#fde047" strokeWidth="5" strokeLinecap="round" fill="none" />
              <path d="M90 88 L112 72 L126 90 Z" fill="#ffffff" opacity="0.18" />
              {/* Agujetas 3D */}
              <line x1="138" y1="64" x2="148" y2="59" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
              <line x1="145" y1="70" x2="155" y2="65" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
              <line x1="152" y1="76" x2="162" y2="71" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
            </g>
          </svg>
        )}

        {artKey === 'electronics' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="laptopScreen" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0f172a" />
                <stop offset="100%" stopColor="#1e3a8a" />
              </linearGradient>
              <linearGradient id="laptopBody" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#94a3b8" />
                <stop offset="50%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#64748b" />
              </linearGradient>
              <linearGradient id="phoneGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#2563eb" />
              </linearGradient>
            </defs>
            <ellipse cx="120" cy="148" rx="86" ry="9" fill="rgba(0,0,0,0.3)" className="komerz-hero-shadow" />
            {/* Laptop 3D */}
            <rect x="42" y="38" width="122" height="82" rx="10" fill="#e2e8f0" stroke="#ffffff" strokeWidth="1.5" />
            <rect x="48" y="44" width="110" height="70" rx="6" fill="url(#laptopScreen)" />
            {/* Barras y gráfica en pantalla */}
            <rect x="60" y="90" width="12" height="16" rx="2" fill="#38bdf8" opacity="0.5" />
            <rect x="78" y="80" width="12" height="26" rx="2" fill="#38bdf8" opacity="0.7" />
            <rect x="96" y="70" width="12" height="36" rx="2" fill="#10b981" opacity="0.85" />
            <path d="M58 92 L82 78 L102 82 L126 58 L146 52" stroke="#fde047" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="146" cy="52" r="4.5" fill="#34d399" className="animate-pulse" />
            {/* Base teclado 3D */}
            <path d="M28 120 L180 120 L170 134 L38 134 Z" fill="url(#laptopBody)" />
            <rect x="86" y="123" width="36" height="5" rx="2.5" fill="#475569" opacity="0.6" />
            {/* Smartphone 3D flotando */}
            <g className="komerz-hero-bob">
              <rect x="156" y="50" width="50" height="86" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
              <rect x="161" y="58" width="40" height="68" rx="7" fill="url(#phoneGlow)" />
              <rect x="174" y="53" width="14" height="3" rx="1.5" fill="#334155" />
              {/* Rayo de carga rápida */}
              <polygon points="183,70 171,94 180,94 176,114 192,89 183,89" fill="#fde047" stroke="#ffffff" strokeWidth="1" />
            </g>
          </svg>
        )}

        {artKey === 'hardware' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="helmetYellow" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="55%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
              <linearGradient id="toolboxRed" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="100%" stopColor="#9a3412" />
              </linearGradient>
              <linearGradient id="wrenchSteel" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="50%" stopColor="#cbd5e1" />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>
            </defs>
            <ellipse cx="122" cy="148" rx="84" ry="9" fill="rgba(0,0,0,0.22)" className="komerz-hero-shadow" />
            {/* Caja de herramientas 3D */}
            <path d="M162 84 L172 78 L172 128 L162 134 Z" fill="#7c2d12" />
            <rect x="48" y="84" width="114" height="50" rx="10" fill="url(#toolboxRed)" />
            <rect x="48" y="84" width="114" height="16" rx="5" fill="#ea580c" stroke="#fed7aa" strokeWidth="1.5" />
            <path d="M86 84 L86 71 L124 71 L124 84" stroke="#1e293b" strokeWidth="5.5" fill="none" strokeLinecap="round" />
            <rect x="94" y="96" width="22" height="10" rx="3" fill="#fde047" />
            {/* Casco de seguridad 3D */}
            <g className="komerz-hero-bob">
              <path d="M70 64 C70 30, 142 30, 142 64 Z" fill="url(#helmetYellow)" />
              <rect x="62" y="62" width="88" height="9" rx="4.5" fill="#b45309" />
              <rect x="100" y="34" width="12" height="28" rx="5" fill="#ffffff" opacity="0.55" />
            </g>
            {/* Llave inglesa metálica balanceándose */}
            <g className="komerz-hero-swing" style={{ transformOrigin: '184px 92px' }}>
              <rect x="178" y="54" width="13" height="72" rx="6" transform="rotate(24 184 90)" fill="url(#wrenchSteel)" stroke="#334155" strokeWidth="1.5" />
              <circle cx="198" cy="54" r="14" fill="url(#wrenchSteel)" stroke="#334155" strokeWidth="1.5" />
              <circle cx="201" cy="51" r="6" fill="#fef3c7" />
              <circle cx="170" cy="122" r="11" fill="url(#wrenchSteel)" stroke="#334155" strokeWidth="1.5" />
            </g>
          </svg>
        )}

        {artKey === 'dermocosmetics' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="serumBottle" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fbcfe8" />
                <stop offset="55%" stopColor="#f472b6" />
                <stop offset="100%" stopColor="#be185d" />
              </linearGradient>
              <linearGradient id="creamJar" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#f5d0fe" />
              </linearGradient>
              <linearGradient id="goldCap" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <ellipse cx="122" cy="148" rx="82" ry="9" fill="rgba(0,0,0,0.24)" className="komerz-hero-shadow" />
            {/* Frasco de sérum 3D */}
            <rect x="60" y="60" width="52" height="74" rx="14" fill="url(#serumBottle)" stroke="#ffffff" strokeWidth="2" />
            <rect x="66" y="66" width="8" height="58" rx="4" fill="#ffffff" opacity="0.35" />
            <rect x="74" y="44" width="24" height="16" rx="4" fill="url(#goldCap)" />
            <path d="M80 44 L80 28 C80 22, 92 22, 92 28 L92 44 Z" fill="#1e293b" />
            <rect x="72" y="82" width="28" height="34" rx="6" fill="#ffffff" opacity="0.92" />
            <circle cx="86" cy="96" r="5" fill="#ec4899" />
            {/* Tarro de crema facial 3D */}
            <rect x="122" y="96" width="68" height="38" rx="13" fill="url(#creamJar)" stroke="#f9a8d4" strokeWidth="2" />
            <rect x="124" y="83" width="64" height="15" rx="6" fill="url(#goldCap)" />
            <rect x="136" y="106" width="40" height="14" rx="4" fill="#fce7f3" />
            {/* Gotita de sérum cristalina flotando */}
            <g className="komerz-hero-bob">
              <path d="M164 38 C164 38, 179 58, 179 68 A15 15 0 1 1 149 68 C149 58, 164 38, 164 38 Z" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />
              <circle cx="158" cy="66" r="3.5" fill="#ffffff" opacity="0.85" />
            </g>
          </svg>
        )}

        {artKey === 'liquor' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="wineBottle" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="55%" stopColor="#059669" />
                <stop offset="100%" stopColor="#064e3b" />
              </linearGradient>
              <linearGradient id="glassCup" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.55" />
              </linearGradient>
              <linearGradient id="goldFoil" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <ellipse cx="122" cy="148" rx="80" ry="9" fill="rgba(0,0,0,0.28)" className="komerz-hero-shadow" />
            {/* Burbujas subiendo */}
            <circle cx="164" cy="48" r="3.2" fill="#fde047" className="komerz-hero-steam" />
            <circle cx="177" cy="39" r="2.6" fill="#ffffff" className="komerz-hero-steam" />
            {/* Botella 3D con brillo de vidrio */}
            <rect x="66" y="62" width="46" height="74" rx="12" fill="url(#wineBottle)" stroke="#6ee7b7" strokeWidth="1.5" />
            <rect x="72" y="68" width="6" height="60" rx="3" fill="#ffffff" opacity="0.3" />
            <rect x="81" y="32" width="16" height="32" rx="5" fill="url(#wineBottle)" />
            <rect x="80" y="25" width="18" height="11" rx="3" fill="url(#goldFoil)" />
            <rect x="73" y="83" width="32" height="34" rx="5" fill="#fef3c7" stroke="#fbbf24" strokeWidth="1.5" />
            <circle cx="89" cy="100" r="6.5" fill="#d97706" />
            {/* Copa de cristal con bebida y cubos de hielo */}
            <g className="komerz-hero-bob">
              <path d="M142 64 L190 64 L183 104 Q166 115 149 104 Z" fill="url(#glassCup)" stroke="#ffffff" strokeWidth="2" />
              <path d="M146 82 L186 82 L181 102 Q166 111 151 102 Z" fill="#f43f5e" opacity="0.88" />
              <rect x="155" y="77" width="9" height="9" rx="2" fill="#ffffff" opacity="0.7" transform="rotate(14 159 81)" />
              <rect x="169" y="79" width="8" height="8" rx="2" fill="#ffffff" opacity="0.65" transform="rotate(-12 173 83)" />
              <rect x="163" y="109" width="6" height="24" fill="#e2e8f0" />
              <ellipse cx="166" cy="134" rx="19" ry="4.5" fill="#ffffff" />
            </g>
          </svg>
        )}

        {artKey === 'clothing' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="dressGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor="#fbcfe8" />
                <stop offset="100%" stopColor="#db2777" />
              </linearGradient>
              <linearGradient id="bodicePink" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f472b6" />
                <stop offset="100%" stopColor="#be185d" />
              </linearGradient>
              <linearGradient id="bagPink" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#e2e8f0" />
              </linearGradient>
              <linearGradient id="bagGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <radialGradient id="skinGlow" cx="35%" cy="35%">
                <stop offset="0%" stopColor="#fff1f2" />
                <stop offset="100%" stopColor="#fda4af" />
              </radialGradient>
            </defs>
            <ellipse cx="122" cy="148" rx="80" ry="9" fill="rgba(0,0,0,0.24)" className="komerz-hero-shadow" />
            {/* Perchero lateral con camisa balanceándose */}
            <path d="M26 140 L26 42 Q26 36 32 36 L72 36" stroke="#e2e8f0" strokeWidth="4" fill="none" strokeLinecap="round" />
            <ellipse cx="26" cy="142" rx="12" ry="3.5" fill="#cbd5e1" />
            <g className="komerz-hero-swing" style={{ transformOrigin: '54px 36px' }}>
              <path d="M54 36 L54 45 L72 56 L36 56 Z" stroke="url(#bagGold)" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
              <path d="M37 56 L71 56 L76 74 L67 76 L64 65 L64 102 L44 102 L44 65 L41 76 L32 74 Z" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
            </g>
            {/* Base y tubo cromado del maniquí */}
            <rect x="108" y="108" width="7" height="34" rx="3.5" fill="#e2e8f0" />
            <ellipse cx="111.5" cy="143" rx="22" ry="5" fill="#cbd5e1" />
            {/* Maniquí 3D */}
            <circle cx="111.5" cy="27" r="10.5" fill="url(#skinGlow)" />
            <path d="M94 43 Q111.5 37 129 43 L122 74 L101 74 Z" fill="url(#bodicePink)" />
            <rect x="100" y="71" width="23" height="5" rx="2.5" fill="url(#bagGold)" />
            <path d="M101 75 L122 75 L140 124 Q111.5 133 83 124 Z" fill="url(#dressGrad)" />
            <path d="M106 78 L99 122 M117 78 L125 122" stroke="rgba(255,255,255,0.6)" strokeWidth="2" strokeLinecap="round" />
            {/* Bolsas de boutique 3D */}
            <g className="komerz-hero-bob">
              <rect x="150" y="74" width="40" height="54" rx="8" fill="url(#bagPink)" stroke="#f9a8d4" strokeWidth="1.5" />
              <path d="M160 74 C160 60,180 60,180 74" stroke="#e11d48" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <circle cx="170" cy="101" r="7" fill="#f43f5e" />
              <rect x="178" y="96" width="32" height="40" rx="7" fill="url(#bagGold)" stroke="#ffffff" strokeWidth="1.5" />
              <path d="M186 96 C186 86,202 86,202 96" stroke="#78350f" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          </svg>
        )}

        {artKey === 'restaurant' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <radialGradient id="clocheSilver" cx="35%" cy="25%" r="72%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="48%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#475569" />
              </radialGradient>
              <linearGradient id="plateBase" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#94a3b8" />
                <stop offset="50%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#64748b" />
              </linearGradient>
              <linearGradient id="coffeeCup" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </linearGradient>
              <linearGradient id="burgerBun" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
            </defs>
            <ellipse cx="120" cy="147" rx="84" ry="9" fill="rgba(0,0,0,0.28)" className="komerz-hero-shadow" />
            {/* Vapor cálido */}
            <path d="M84 48 Q78 35 84 22" stroke="#fde68a" strokeWidth="3.5" fill="none" strokeLinecap="round" className="komerz-hero-steam" />
            <path d="M105 42 Q99 28 105 16" stroke="#fef3c7" strokeWidth="3.5" fill="none" strokeLinecap="round" className="komerz-hero-steam" />
            <path d="M178 66 Q173 55 178 44" stroke="#fef3c7" strokeWidth="3" fill="none" strokeLinecap="round" className="komerz-hero-steam" />
            {/* Comida debajo (visible cuando la campana sube) */}
            <path d="M74 114 C74 92, 136 92, 136 114 Z" fill="url(#burgerBun)" />
            <rect x="70" y="109" width="70" height="6" rx="3" fill="#22c55e" />
            <rect x="72" y="113" width="66" height="6" rx="3" fill="#7c2d12" />
            {/* Campana cloche 3D animada subiendo/bajando */}
            <g className="komerz-hero-cloche">
              <path d="M56 114 C56 64,154 64,154 114 Z" fill="url(#clocheSilver)" />
              <path d="M68 103 C75 78,108 75,108 75" stroke="rgba(255,255,255,0.9)" strokeWidth="4.5" fill="none" strokeLinecap="round" />
              <circle cx="105" cy="64" r="7.5" fill="url(#clocheSilver)" />
            </g>
            <rect x="44" y="117" width="122" height="10" rx="5" fill="url(#plateBase)" />
            {/* Taza de café latte al costado */}
            <g className="komerz-hero-bob">
              <path d="M196 98 C208 98,208 118,196 118" fill="none" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
              <path d="M158 92 L198 92 L193 128 Q178 134 163 128 Z" fill="url(#coffeeCup)" />
              <ellipse cx="178" cy="92" rx="20" ry="5.5" fill="#78350f" />
              <ellipse cx="178" cy="92" rx="12" ry="3" fill="#fef3c7" opacity="0.7" />
              <ellipse cx="178" cy="132" rx="25" ry="4.5" fill="#cbd5e1" />
            </g>
          </svg>
        )}

        {artKey === 'icecream' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="coneGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fcd34d" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
              <radialGradient id="scoopPink" cx="35%" cy="30%">
                <stop offset="0%" stopColor="#fff1f2" />
                <stop offset="55%" stopColor="#f9a8d4" />
                <stop offset="100%" stopColor="#db2777" />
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
            <ellipse cx="122" cy="148" rx="74" ry="9" fill="rgba(0,0,0,0.24)" className="komerz-hero-shadow" />
            {/* Barquillo 3D con textura */}
            <polygon points="80,82 130,82 105,146" fill="url(#coneGrad)" />
            <path d="M87 95 L122 95 M92 110 L117 110 M97 125 L112 125" stroke="#92400e" strokeWidth="1.5" opacity="0.45" />
            <path d="M92 82 L105 144 M118 82 L105 144" stroke="#92400e" strokeWidth="1.5" opacity="0.35" />
            {/* Bolas de helado + salsa + cereza */}
            <g className="komerz-hero-bob">
              <circle cx="91" cy="70" r="20" fill="url(#scoopPink)" />
              <circle cx="119" cy="70" r="20" fill="url(#scoopMint)" />
              <circle cx="105" cy="48" r="22" fill="url(#scoopVan)" />
              {/* Salsa chocolate chorreando */}
              <path d="M87 44 Q96 58 104 46 Q113 60 123 44 Q115 30 105 28 Q94 30 87 44 Z" fill="#7c2d12" opacity="0.88" />
              {/* Chispas de colores */}
              <circle cx="95" cy="40" r="2" fill="#f43f5e" />
              <circle cx="114" cy="42" r="2" fill="#38bdf8" />
              <circle cx="106" cy="36" r="2" fill="#10b981" />
              {/* Cereza con tallo */}
              <path d="M105 22 Q112 12 118 14" stroke="#166534" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <circle cx="105" cy="24" r="7" fill="#dc2626" />
              <circle cx="102.5" cy="21.5" r="2.2" fill="#ffffff" />
            </g>
            {/* Vasito / copa lateral */}
            <g className="komerz-hero-swing" style={{ transformOrigin: '170px 134px' }}>
              <rect x="172" y="68" width="6" height="28" rx="3" fill="#fde047" transform="rotate(20 175 82)" />
              <circle cx="170" cy="88" r="18" fill="url(#scoopPink)" />
              <path d="M148 96 L192 96 L184 134 L156 134 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <path d="M153 108 L187 108 L185 118 L155 118 Z" fill="#38bdf8" opacity="0.85" />
            </g>
          </svg>
        )}

        {artKey === 'bakery' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="cakeBody" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fef3c7" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
              <linearGradient id="frosting" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f472b6" />
                <stop offset="100%" stopColor="#db2777" />
              </linearGradient>
              <linearGradient id="croissantGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <ellipse cx="122" cy="147" rx="82" ry="9" fill="rgba(0,0,0,0.24)" className="komerz-hero-shadow" />
            {/* Vapor de pan recién horneado */}
            <path d="M168 78 Q163 66 168 54" stroke="#fef3c7" strokeWidth="3" fill="none" strokeLinecap="round" className="komerz-hero-steam" />
            <path d="M186 74 Q181 62 186 50" stroke="#fde68a" strokeWidth="3" fill="none" strokeLinecap="round" className="komerz-hero-steam" />
            {/* Plato de torta */}
            <rect x="48" y="128" width="106" height="8" rx="4" fill="#ffffff" />
            {/* Torta 2 pisos 3D */}
            <rect x="58" y="84" width="86" height="44" rx="10" fill="url(#cakeBody)" />
            <rect x="70" y="56" width="62" height="30" rx="8" fill="#fffbeb" />
            <path d="M58 92 Q72 103 86 92 Q100 103 114 92 Q128 103 144 92 L144 84 L58 84 Z" fill="url(#frosting)" />
            <path d="M70 64 Q80 73 90 64 Q101 73 111 64 Q121 73 132 64 L132 56 L70 56 Z" fill="#f43f5e" />
            {/* Vela y llamita */}
            <rect x="98" y="34" width="6" height="22" rx="3" fill="#38bdf8" />
            <path d="M101 20 C106 27, 105 33, 101 33 C97 33, 96 27, 101 20 Z" fill="#fde047" className="animate-pulse" />
            {/* Croissant dorado 3D */}
            <g className="komerz-hero-bob">
              <path d="M148 118 Q178 72 210 118 Q179 136 148 118 Z" fill="url(#croissantGrad)" stroke="#92400e" strokeWidth="1.5" />
              <path d="M166 102 Q170 116 168 124 M180 96 Q180 116 180 126 M194 102 Q190 116 192 124" stroke="#92400e" strokeWidth="2" opacity="0.55" fill="none" />
            </g>
          </svg>
        )}

        {artKey === 'pharmacy' && (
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
              <linearGradient id="medBox" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>
            <ellipse cx="120" cy="147" rx="78" ry="9" fill="rgba(0,0,0,0.24)" className="komerz-hero-shadow" />
            {/* Caja médica 3D detrás */}
            <rect x="44" y="78" width="46" height="58" rx="9" fill="url(#medBox)" />
            <rect x="52" y="88" width="30" height="8" rx="3" fill="#ffffff" opacity="0.9" />
            {/* Frasco 3D principal */}
            <rect x="74" y="58" width="58" height="78" rx="12" fill="url(#bottleWhite)" stroke="#e2e8f0" strokeWidth="2" />
            <rect x="83" y="42" width="40" height="16" rx="5" fill="url(#capTeal)" />
            <rect x="81" y="74" width="44" height="44" rx="7" fill="#ecfdf5" />
            {/* Cruz médica pulsante */}
            <g className="animate-pulse">
              <rect x="98" y="82" width="10" height="28" rx="3" fill="#10b981" />
              <rect x="89" y="91" width="28" height="10" rx="3" fill="#10b981" />
            </g>
            {/* Cápsula bicolor flotante + blister */}
            <g className="komerz-hero-bob">
              <rect x="146" y="64" width="54" height="24" rx="12" transform="rotate(-25 173 76)" fill="#fbbf24" />
              <path d="M146 64 L173 64 L173 88 L146 88 A12 12 0 0 1 146 64 Z" transform="rotate(-25 173 76)" fill="#ef4444" />
              <rect x="148" y="102" width="46" height="30" rx="7" fill="#e2e8f0" stroke="#ffffff" strokeWidth="2" />
              <circle cx="161" cy="112" r="4" fill="#38bdf8" />
              <circle cx="181" cy="112" r="4" fill="#38bdf8" />
              <circle cx="161" cy="123" r="4" fill="#38bdf8" />
              <circle cx="181" cy="123" r="4" fill="#38bdf8" />
            </g>
          </svg>
        )}

        {artKey === 'butchery' && (
          <svg viewBox="0 0 240 165" className="w-full h-full drop-shadow-2xl">
            <defs>
              <linearGradient id="woodBoard" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#78350f" />
              </linearGradient>
              <radialGradient id="steakGrad" cx="40%" cy="35%">
                <stop offset="0%" stopColor="#fda4af" />
                <stop offset="60%" stopColor="#e11d48" />
                <stop offset="100%" stopColor="#881337" />
              </radialGradient>
              <linearGradient id="bladeSilver" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#94a3b8" />
              </linearGradient>
            </defs>
            <ellipse cx="122" cy="147" rx="82" ry="9" fill="rgba(0,0,0,0.26)" className="komerz-hero-shadow" />
            {/* Tabla de madera 3D */}
            <rect x="44" y="102" width="144" height="30" rx="11" fill="#78350f" />
            <rect x="44" y="94" width="144" height="28" rx="11" fill="url(#woodBoard)" />
            <circle cx="58" cy="108" r="4.5" fill="#451a03" />
            {/* Corte de carne marmoleado 3D */}
            <g className="komerz-hero-bob">
              <path d="M74 96 C74 60,152 58,162 88 C166 108,82 112,74 96 Z" fill="url(#steakGrad)" stroke="#fff1f2" strokeWidth="3.5" />
              {/* Vetas de marmoleado y hueso */}
              <path d="M96 76 Q116 74 134 86 M112 92 Q128 96 142 88" stroke="#ffe4e6" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.85" />
              <circle cx="102" cy="84" r="7.5" fill="#fff1f2" stroke="#fda4af" strokeWidth="1.5" />
            </g>
            {/* Cuchillo de carnicero balanceándose */}
            <g className="komerz-hero-swing" style={{ transformOrigin: '180px 58px' }}>
              <rect x="172" y="34" width="38" height="24" rx="4" transform="rotate(-22 190 46)" fill="url(#bladeSilver)" stroke="#ffffff" strokeWidth="1.5" />
              <rect x="148" y="49" width="28" height="8" rx="4" transform="rotate(-22 162 53)" fill="#1e293b" />
            </g>
          </svg>
        )}

        {artKey === 'general' && (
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
          </>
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
        @keyframes komerzHeroCloche {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        .komerz-hero-float { animation: komerzHeroFloat 4.2s ease-in-out infinite; }
        .komerz-hero-swing { animation: komerzHeroSwing 3s ease-in-out infinite; }
        .komerz-hero-shadow { transform-origin: 118px 148px; animation: komerzHeroShadow 4.2s ease-in-out infinite; }
        .komerz-hero-cloche { animation: komerzHeroCloche 3.6s ease-in-out infinite; }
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
