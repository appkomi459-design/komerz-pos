import { normalizeBusinessKind, type NormalizedBusinessKind } from '@/utils/businessUnits';

export type FestiveThemeId =
  | 'auto'
  | 'carnival'
  | 'halloween'
  | 'christmas'
  | 'mothers_day'
  | 'fathers_day'
  | 'pride';

export interface PanelThemeConfig {
  id: FestiveThemeId;
  name: string;
  subtitle: string;
  badgeEmoji: string;
  mainBg: string;
  sidebarBg: string;
  headerBg: string;
  borderAccent: string;
  pillGradient: string;
  previewSwatches: [string, string, string];
  particles: string[];
  animationDirection: 'fall' | 'float';
}

const RUBRO_THEMES: Record<NormalizedBusinessKind, Omit<PanelThemeConfig, 'id'>> = {
  minimarket: {
    name: 'Minimarket Fresco',
    subtitle: 'Verde esmeralda y menta natural',
    badgeEmoji: '🛒',
    mainBg: 'bg-gradient-to-br from-emerald-100 via-teal-50 to-emerald-50 dark:from-zinc-950 dark:via-emerald-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-emerald-200/95 via-emerald-100/90 to-teal-200/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-emerald-950/35',
    headerBg: 'bg-gradient-to-r from-emerald-200/90 via-teal-100/90 to-emerald-100/90 dark:bg-zinc-900/90',
    borderAccent: 'border-emerald-300 dark:border-emerald-800/60',
    pillGradient: 'from-emerald-500 to-teal-600',
    previewSwatches: ['#10b981', '#14b8a6', '#a7f3d0'],
    particles: [],
    animationDirection: 'fall',
  },
  hardware: {
    name: 'Ferretería Industrial',
    subtitle: 'Ámbar y naranja constructor',
    badgeEmoji: '🛠️',
    mainBg: 'bg-gradient-to-br from-amber-100 via-orange-50 to-amber-50 dark:from-zinc-950 dark:via-amber-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-amber-200/95 via-amber-100/90 to-orange-200/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-amber-950/35',
    headerBg: 'bg-gradient-to-r from-amber-200/90 via-orange-100/90 to-amber-100/90 dark:bg-zinc-900/90',
    borderAccent: 'border-amber-300 dark:border-amber-800/60',
    pillGradient: 'from-amber-500 to-orange-600',
    previewSwatches: ['#f59e0b', '#ea580c', '#fde68a'],
    particles: [],
    animationDirection: 'fall',
  },
  restaurant: {
    name: 'Restaurante Gourmet',
    subtitle: 'Naranja cálido y rojo apetitoso',
    badgeEmoji: '🍽️',
    mainBg: 'bg-gradient-to-br from-orange-100 via-rose-50 to-amber-50 dark:from-zinc-950 dark:via-orange-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-orange-200/95 via-orange-100/90 to-rose-200/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-orange-950/35',
    headerBg: 'bg-gradient-to-r from-orange-200/90 via-rose-100/90 to-orange-100/90 dark:bg-zinc-900/90',
    borderAccent: 'border-orange-300 dark:border-orange-800/60',
    pillGradient: 'from-orange-500 to-rose-600',
    previewSwatches: ['#f97316', '#e11d48', '#fed7aa'],
    particles: [],
    animationDirection: 'fall',
  },
  pharmacy: {
    name: 'Farmacia Salud',
    subtitle: 'Celeste y turquesa clínico',
    badgeEmoji: '💊',
    mainBg: 'bg-gradient-to-br from-cyan-100 via-sky-50 to-cyan-50 dark:from-zinc-950 dark:via-cyan-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-cyan-200/95 via-cyan-100/90 to-sky-200/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-cyan-950/35',
    headerBg: 'bg-gradient-to-r from-cyan-200/90 via-sky-100/90 to-cyan-100/90 dark:bg-zinc-900/90',
    borderAccent: 'border-cyan-300 dark:border-cyan-800/60',
    pillGradient: 'from-cyan-500 to-sky-600',
    previewSwatches: ['#06b6d4', '#0284c7', '#a5f3fc'],
    particles: [],
    animationDirection: 'fall',
  },
  butchery: {
    name: 'Carnicería Selecta',
    subtitle: 'Rojo carmesí y vino suave',
    badgeEmoji: '🥩',
    mainBg: 'bg-gradient-to-br from-rose-100 via-red-50 to-rose-50 dark:from-zinc-950 dark:via-rose-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-rose-200/95 via-rose-100/90 to-red-200/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-rose-950/35',
    headerBg: 'bg-gradient-to-r from-rose-200/90 via-red-100/90 to-rose-100/90 dark:bg-zinc-900/90',
    borderAccent: 'border-rose-300 dark:border-rose-800/60',
    pillGradient: 'from-rose-600 to-red-600',
    previewSwatches: ['#e11d48', '#dc2626', '#fecdd3'],
    particles: [],
    animationDirection: 'fall',
  },
  bakery: {
    name: 'Panadería Artesanal',
    subtitle: 'Dorado trigo y miel cálida',
    badgeEmoji: '🥐',
    mainBg: 'bg-gradient-to-br from-yellow-100 via-amber-50 to-yellow-50 dark:from-zinc-950 dark:via-yellow-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-yellow-200/95 via-amber-100/90 to-orange-100/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-yellow-950/35',
    headerBg: 'bg-gradient-to-r from-yellow-200/90 via-amber-100/90 to-yellow-100/90 dark:bg-zinc-900/90',
    borderAccent: 'border-amber-300 dark:border-amber-800/60',
    pillGradient: 'from-amber-500 to-yellow-600',
    previewSwatches: ['#eab308', '#d97706', '#fef08a'],
    particles: [],
    animationDirection: 'fall',
  },
  icecream: {
    name: 'Heladería Dulce',
    subtitle: 'Rosa pastel y menta refrescante',
    badgeEmoji: '🍦',
    mainBg: 'bg-gradient-to-br from-pink-100 via-fuchsia-50 to-cyan-100/70 dark:from-zinc-950 dark:via-pink-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-pink-200/95 via-fuchsia-100/85 to-cyan-200/85 dark:from-zinc-900 dark:via-zinc-900 dark:to-pink-950/35',
    headerBg: 'bg-gradient-to-r from-pink-200/90 via-fuchsia-100/90 to-cyan-200/85 dark:bg-zinc-900/90',
    borderAccent: 'border-pink-300 dark:border-pink-800/60',
    pillGradient: 'from-pink-500 to-fuchsia-600',
    previewSwatches: ['#ec4899', '#06b6d4', '#fbcfe8'],
    particles: [],
    animationDirection: 'fall',
  },
  clothing: {
    name: 'Moda & Calzado',
    subtitle: 'Índigo elegante y violeta suave',
    badgeEmoji: '👗',
    mainBg: 'bg-gradient-to-br from-indigo-100 via-purple-50 to-indigo-50 dark:from-zinc-950 dark:via-indigo-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-indigo-200/95 via-purple-100/90 to-violet-200/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-indigo-950/35',
    headerBg: 'bg-gradient-to-r from-indigo-200/90 via-purple-100/90 to-indigo-100/90 dark:bg-zinc-900/90',
    borderAccent: 'border-indigo-300 dark:border-indigo-800/60',
    pillGradient: 'from-indigo-500 to-purple-600',
    previewSwatches: ['#6366f1', '#8b5cf6', '#c7d2fe'],
    particles: [],
    animationDirection: 'fall',
  },
  liquor: {
    name: 'Licorería Nocturna',
    subtitle: 'Azul profundo y destellos ámbar',
    badgeEmoji: '🍷',
    mainBg: 'bg-gradient-to-br from-slate-200/90 via-indigo-100/75 to-amber-100/65 dark:from-zinc-950 dark:via-indigo-950/30 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-slate-300/90 via-indigo-100/90 to-amber-200/85 dark:from-zinc-900 dark:via-zinc-900 dark:to-indigo-950/35',
    headerBg: 'bg-gradient-to-r from-slate-200/95 via-indigo-100/90 to-amber-100/90 dark:bg-zinc-900/90',
    borderAccent: 'border-indigo-300 dark:border-indigo-800/60',
    pillGradient: 'from-slate-700 to-indigo-700',
    previewSwatches: ['#334155', '#f59e0b', '#cbd5e1'],
    particles: [],
    animationDirection: 'fall',
  },
  general: {
    name: 'Comercio Azul Cielo',
    subtitle: 'Azul cielo limpio y moderno',
    badgeEmoji: '🏪',
    mainBg: 'bg-gradient-to-br from-sky-100 via-blue-50 to-sky-50 dark:from-zinc-950 dark:via-sky-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-sky-200/95 via-sky-100/90 to-blue-200/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-sky-950/35',
    headerBg: 'bg-gradient-to-r from-sky-200/90 via-blue-100/90 to-sky-100/90 dark:bg-zinc-900/90',
    borderAccent: 'border-sky-300 dark:border-sky-800/60',
    pillGradient: 'from-sky-500 to-blue-600',
    previewSwatches: ['#0ea5e9', '#2563eb', '#bae6fd'],
    particles: [],
    animationDirection: 'fall',
  },
};

export const FESTIVE_THEMES: Record<Exclude<FestiveThemeId, 'auto'>, PanelThemeConfig> = {
  carnival: {
    id: 'carnival',
    name: 'Carnaval Festivo',
    subtitle: 'Confeti animado, alegría y colores vivos',
    badgeEmoji: '🎭',
    mainBg: 'bg-gradient-to-br from-fuchsia-100 via-amber-100/70 to-cyan-100/80 dark:from-zinc-950 dark:via-fuchsia-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-fuchsia-200/95 via-amber-100/90 to-cyan-200/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-fuchsia-950/35',
    headerBg: 'bg-gradient-to-r from-fuchsia-200/90 via-amber-100/90 to-cyan-200/90 dark:bg-zinc-900/90',
    borderAccent: 'border-fuchsia-300 dark:border-fuchsia-800/60',
    pillGradient: 'from-fuchsia-500 via-amber-500 to-cyan-500',
    previewSwatches: ['#d946ef', '#f59e0b', '#06b6d4'],
    particles: ['🎉', '🎊', '🎭', '🎈', '✨'],
    animationDirection: 'fall',
  },
  halloween: {
    id: 'halloween',
    name: 'Halloween Misterioso',
    subtitle: 'Calabazas, murciélagos y tonos morado-naranja',
    badgeEmoji: '🎃',
    mainBg: 'bg-gradient-to-br from-purple-200/85 via-orange-100/75 to-purple-100 dark:from-zinc-950 dark:via-purple-950/35 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-purple-300/90 via-purple-200/85 to-orange-200/90 dark:from-zinc-900 dark:via-purple-950/35 dark:to-zinc-900',
    headerBg: 'bg-gradient-to-r from-purple-300/85 via-orange-200/85 to-purple-200/85 dark:bg-zinc-900/90',
    borderAccent: 'border-purple-400/80 dark:border-purple-800/60',
    pillGradient: 'from-purple-600 to-orange-500',
    previewSwatches: ['#7e22ce', '#f97316', '#e9d5ff'],
    particles: ['🎃', '🦇', '👻', '🕸️', '✨'],
    animationDirection: 'float',
  },
  christmas: {
    id: 'christmas',
    name: 'Navidad Mágica',
    subtitle: 'Copos de nieve cayendo y espíritu navideño',
    badgeEmoji: '🎄',
    mainBg: 'bg-gradient-to-br from-rose-100 via-emerald-100/70 to-amber-100/60 dark:from-zinc-950 dark:via-emerald-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-rose-200/95 via-amber-50/85 to-emerald-200/95 dark:from-zinc-900 dark:via-zinc-900 dark:to-emerald-950/35',
    headerBg: 'bg-gradient-to-r from-rose-200/90 via-amber-100/80 to-emerald-200/90 dark:bg-zinc-900/90',
    borderAccent: 'border-rose-300 dark:border-emerald-800/60',
    pillGradient: 'from-rose-600 to-emerald-600',
    previewSwatches: ['#dc2626', '#16a34a', '#fde68a'],
    particles: ['❄️', '🎄', '⭐', '🎁', '❄️'],
    animationDirection: 'fall',
  },
  mothers_day: {
    id: 'mothers_day',
    name: 'Día de la Madre',
    subtitle: 'Flores, corazones rosas y cariño en el panel',
    badgeEmoji: '💐',
    mainBg: 'bg-gradient-to-br from-pink-200/80 via-rose-100/75 to-pink-50 dark:from-zinc-950 dark:via-pink-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-pink-200/95 via-rose-100/90 to-fuchsia-200/85 dark:from-zinc-900 dark:via-zinc-900 dark:to-pink-950/35',
    headerBg: 'bg-gradient-to-r from-pink-200/90 via-rose-100/90 to-pink-200/90 dark:bg-zinc-900/90',
    borderAccent: 'border-pink-300 dark:border-pink-800/60',
    pillGradient: 'from-pink-500 to-rose-500',
    previewSwatches: ['#ec4899', '#fb7185', '#fbcfe8'],
    particles: ['🌸', '💐', '💖', '🌹', '🦋'],
    animationDirection: 'float',
  },
  fathers_day: {
    id: 'fathers_day',
    name: 'Día del Padre',
    subtitle: 'Azul clásico, estrellas y distinción',
    badgeEmoji: '👔',
    mainBg: 'bg-gradient-to-br from-sky-200/80 via-blue-100/75 to-amber-100/50 dark:from-zinc-950 dark:via-sky-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-sky-200/95 via-blue-100/90 to-indigo-200/85 dark:from-zinc-900 dark:via-zinc-900 dark:to-sky-950/35',
    headerBg: 'bg-gradient-to-r from-sky-200/90 via-blue-100/90 to-amber-100/80 dark:bg-zinc-900/90',
    borderAccent: 'border-sky-300 dark:border-sky-800/60',
    pillGradient: 'from-sky-600 to-blue-700',
    previewSwatches: ['#0284c7', '#1d4ed8', '#f59e0b'],
    particles: ['⭐', '👔', '🏆', '💙', '✨'],
    animationDirection: 'float',
  },
  pride: {
    id: 'pride',
    name: 'Orgullo / Pride',
    subtitle: 'Arcoíris animado y destellos multicolor',
    badgeEmoji: '🏳️‍🌈',
    mainBg: 'bg-gradient-to-br from-rose-100/90 via-amber-100/70 to-violet-100/90 dark:from-zinc-950 dark:via-purple-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-rose-200/90 via-amber-100/85 via-emerald-100/85 to-violet-200/90 dark:from-zinc-900 dark:via-zinc-900 dark:to-violet-950/35',
    headerBg: 'bg-gradient-to-r from-rose-200/85 via-amber-100/85 via-emerald-100/85 to-violet-200/85 dark:bg-zinc-900/90',
    borderAccent: 'border-violet-300 dark:border-violet-800/60',
    pillGradient: 'from-rose-500 via-amber-500 to-indigo-500',
    previewSwatches: ['#ef4444', '#eab308', '#8b5cf6'],
    particles: ['🏳️‍🌈', '🌈', '✨', '💖', '💜'],
    animationDirection: 'float',
  },
};

export function getSavedThemeId(businessId?: string | null): FestiveThemeId {
  if (!businessId) return 'auto';
  try {
    const val = localStorage.getItem(`komerz_panel_theme_${businessId}`) as FestiveThemeId | null;
    if (val && (val === 'auto' || val in FESTIVE_THEMES)) return val;
  } catch {}
  return 'auto';
}

export function savePanelThemeId(businessId: string, themeId: FestiveThemeId): void {
  try {
    localStorage.setItem(`komerz_panel_theme_${businessId}`, themeId);
    window.dispatchEvent(new CustomEvent('komerz-theme-changed', { detail: { businessId, themeId } }));
  } catch {}
}

export function resolvePanelTheme(businessType?: string | null, themeId: FestiveThemeId = 'auto'): PanelThemeConfig {
  if (themeId !== 'auto' && FESTIVE_THEMES[themeId]) {
    return FESTIVE_THEMES[themeId];
  }
  const kind = normalizeBusinessKind(businessType);
  return {
    id: 'auto',
    ...RUBRO_THEMES[kind],
  };
}
