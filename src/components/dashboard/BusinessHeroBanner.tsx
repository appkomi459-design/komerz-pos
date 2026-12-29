import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Package, Wallet, Sparkles } from 'lucide-react';
import { normalizeBusinessKind } from '@/utils/businessUnits';
import { Rubro3DCanvas } from '@/components/dashboard/Rubro3DCanvas';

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

const RubroAnimatedArt: React.FC<{ artKey: string }> = ({ artKey }) => {
  return (
    <div className="relative w-64 sm:w-80 lg:w-96 h-44 sm:h-52 lg:h-56 flex items-center justify-center select-none pointer-events-none shrink-0">
      {/* Glow de fondo */}
      <div className="absolute inset-2 rounded-full bg-white/15 blur-2xl animate-pulse" />
      {/* Destellos flotantes */}
      <span className="absolute top-2 left-3 text-amber-300 text-xs komerz-hero-sparkle z-20">✦</span>
      <span className="absolute bottom-3 right-3 text-amber-200 text-sm komerz-hero-sparkle-delay z-20">✦</span>

      <div className="w-full h-full flex items-center justify-center drop-shadow-2xl">
        <Rubro3DCanvas artKey={artKey} />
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
