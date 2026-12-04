export type CatalogThemeId = 'minimarket' | 'gourmet' | 'fashion' | 'cafe';

export interface CatalogThemeConfig {
  id: CatalogThemeId;
  name: string;
  subtitle: string;
  emoji: string;
  defaultHeadline: string;
  defaultSubheadline: string;
  previewGradient: string;
  pageBg: string;
  navBg: string;
  navText: string;
  navSubtext: string;
  heroOverlay: string;
  heroCta: string;
  accentText: string;
  accentBg: string;
  accentBgHover: string;
  accentBadge: string;
  cardBg: string;
  cardTitle: string;
  cardPrice: string;
  categoryActive: string;
  categoryIdle: string;
  isDark: boolean;
}

export const CATALOG_THEMES: Record<CatalogThemeId, CatalogThemeConfig> = {
  minimarket: {
    id: 'minimarket',
    name: 'Minimarket / Tienda',
    subtitle: 'Claro, fresco y verde',
    emoji: '🛒',
    defaultHeadline: 'Todo fresco para tu hogar',
    defaultSubheadline: 'Precios actualizados y pedidos al instante por WhatsApp',
    previewGradient: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
    pageBg: 'bg-slate-50 text-slate-900',
    navBg: 'bg-white/95 border-b border-slate-200/80',
    navText: 'text-slate-900',
    navSubtext: 'text-slate-500',
    heroOverlay: 'linear-gradient(135deg, rgba(6,78,59,0.88) 0%, rgba(5,150,105,0.68) 60%, rgba(15,23,42,0.55) 100%)',
    heroCta: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/30',
    accentText: 'text-emerald-600',
    accentBg: 'bg-emerald-600',
    accentBgHover: 'hover:bg-emerald-500',
    accentBadge: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30',
    cardBg: 'bg-white border-slate-200/90 hover:border-emerald-300 shadow-xs',
    cardTitle: 'text-slate-900',
    cardPrice: 'text-emerald-600',
    categoryActive: 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20',
    categoryIdle: 'bg-white border-slate-200 text-slate-700 hover:border-emerald-300',
    isDark: false,
  },
  gourmet: {
    id: 'gourmet',
    name: 'Gourmet / Restaurante',
    subtitle: 'Oscuro elegante y ámbar',
    emoji: '🍔',
    defaultHeadline: 'Sabor artesanal al instante',
    defaultSubheadline: 'Elige tus favoritos y pídelos directo a nuestra cocina',
    previewGradient: 'linear-gradient(135deg, #b91c1c 0%, #d97706 100%)',
    pageBg: 'bg-[#110f0e] text-white',
    navBg: 'bg-[#181513]/95 border-b border-zinc-800/90',
    navText: 'text-white',
    navSubtext: 'text-zinc-400',
    heroOverlay: 'linear-gradient(135deg, rgba(17,15,14,0.92) 0%, rgba(120,53,15,0.62) 60%, rgba(17,15,14,0.75) 100%)',
    heroCta: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-amber-500/25',
    accentText: 'text-amber-400',
    accentBg: 'bg-amber-500',
    accentBgHover: 'hover:bg-amber-400',
    accentBadge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    cardBg: 'bg-[#1a1715] border-zinc-800 hover:border-amber-500/50 shadow-md',
    cardTitle: 'text-white',
    cardPrice: 'text-amber-400',
    categoryActive: 'bg-amber-500 text-slate-950 border-amber-500 shadow-md shadow-amber-500/25',
    categoryIdle: 'bg-[#1a1715] border-zinc-800 text-zinc-300 hover:border-zinc-700',
    isDark: true,
  },
  fashion: {
    id: 'fashion',
    name: 'Moda / Deportes / Tech',
    subtitle: 'Limpio, moderno y azul',
    emoji: '👕',
    defaultHeadline: 'Estilo y calidad para ti',
    defaultSubheadline: 'Explora nuestras novedades y haz tu pedido en segundos',
    previewGradient: 'linear-gradient(135deg, #1d4ed8 0%, #0284c7 100%)',
    pageBg: 'bg-slate-50 text-slate-900',
    navBg: 'bg-white/95 border-b border-slate-200/80',
    navText: 'text-slate-900',
    navSubtext: 'text-slate-500',
    heroOverlay: 'linear-gradient(135deg, rgba(15,23,42,0.88) 0%, rgba(29,78,216,0.68) 60%, rgba(15,23,42,0.55) 100%)',
    heroCta: 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30',
    accentText: 'text-blue-600',
    accentBg: 'bg-blue-600',
    accentBgHover: 'hover:bg-blue-500',
    accentBadge: 'bg-blue-500/15 text-blue-700 border-blue-500/30',
    cardBg: 'bg-white border-slate-200/90 hover:border-blue-300 shadow-xs',
    cardTitle: 'text-slate-900',
    cardPrice: 'text-blue-600',
    categoryActive: 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20',
    categoryIdle: 'bg-white border-slate-200 text-slate-700 hover:border-blue-300',
    isDark: false,
  },
  cafe: {
    id: 'cafe',
    name: 'Cafetería / Panadería',
    subtitle: 'Cálido, crema y dorado',
    emoji: '☕',
    defaultHeadline: 'Un buen café para tus mejores ideas',
    defaultSubheadline: 'Recién hecho todos los días — pide fácil por WhatsApp',
    previewGradient: 'linear-gradient(135deg, #78350f 0%, #d97706 100%)',
    pageBg: 'bg-[#faf6f0] text-stone-900',
    navBg: 'bg-[#fffcf7]/95 border-b border-amber-200/70',
    navText: 'text-stone-900',
    navSubtext: 'text-stone-500',
    heroOverlay: 'linear-gradient(135deg, rgba(41,24,13,0.90) 0%, rgba(120,53,15,0.68) 60%, rgba(41,24,13,0.55) 100%)',
    heroCta: 'bg-amber-500 hover:bg-amber-400 text-stone-950 shadow-amber-500/30',
    accentText: 'text-amber-700',
    accentBg: 'bg-amber-600',
    accentBgHover: 'hover:bg-amber-500',
    accentBadge: 'bg-amber-500/15 text-amber-800 border-amber-500/30',
    cardBg: 'bg-white border-amber-200/70 hover:border-amber-400 shadow-xs',
    cardTitle: 'text-stone-900',
    cardPrice: 'text-amber-700',
    categoryActive: 'bg-amber-700 text-white border-amber-700 shadow-md shadow-amber-700/20',
    categoryIdle: 'bg-white border-amber-200/80 text-stone-700 hover:border-amber-400',
    isDark: false,
  },
};

export const getCatalogTheme = (themeId?: string | null): CatalogThemeConfig => {
  if (themeId && themeId in CATALOG_THEMES) {
    return CATALOG_THEMES[themeId as CatalogThemeId];
  }
  return CATALOG_THEMES.minimarket;
};
