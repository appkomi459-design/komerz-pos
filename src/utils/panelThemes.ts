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
    mainBg: 'bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-white dark:from-zinc-950 dark:via-emerald-950/15 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-emerald-50/85 via-white to-teal-50/50 dark:from-zinc-900 dark:via-zinc-900 dark:to-emerald-950/20',
    headerBg: 'bg-emerald-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-emerald-200/80 dark:border-emerald-900/50',
    pillGradient: 'from-emerald-500 to-teal-600',
    previewSwatches: ['#10b981', '#14b8a6', '#ecfdf5'],
    particles: [],
    animationDirection: 'fall',
  },
  hardware: {
    name: 'Ferretería Industrial',
    subtitle: 'Ámbar y naranja constructor',
    badgeEmoji: '🛠️',
    mainBg: 'bg-gradient-to-br from-amber-50/90 via-orange-50/40 to-white dark:from-zinc-950 dark:via-amber-950/15 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-amber-50/85 via-white to-orange-50/45 dark:from-zinc-900 dark:via-zinc-900 dark:to-amber-950/20',
    headerBg: 'bg-amber-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-amber-200/80 dark:border-amber-900/50',
    pillGradient: 'from-amber-500 to-orange-600',
    previewSwatches: ['#f59e0b', '#ea580c', '#fffbeb'],
    particles: [],
    animationDirection: 'fall',
  },
  restaurant: {
    name: 'Restaurante Gourmet',
    subtitle: 'Naranja cálido y rojo apetitoso',
    badgeEmoji: '🍽️',
    mainBg: 'bg-gradient-to-br from-orange-50/90 via-rose-50/40 to-white dark:from-zinc-950 dark:via-orange-950/15 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-orange-50/85 via-white to-rose-50/45 dark:from-zinc-900 dark:via-zinc-900 dark:to-orange-950/20',
    headerBg: 'bg-orange-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-orange-200/80 dark:border-orange-900/50',
    pillGradient: 'from-orange-500 to-rose-600',
    previewSwatches: ['#f97316', '#e11d48', '#fff7ed'],
    particles: [],
    animationDirection: 'fall',
  },
  pharmacy: {
    name: 'Farmacia Salud',
    subtitle: 'Celeste y turquesa clínico',
    badgeEmoji: '💊',
    mainBg: 'bg-gradient-to-br from-cyan-50/90 via-sky-50/45 to-white dark:from-zinc-950 dark:via-cyan-950/15 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-cyan-50/85 via-white to-sky-50/50 dark:from-zinc-900 dark:via-zinc-900 dark:to-cyan-950/20',
    headerBg: 'bg-cyan-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-cyan-200/80 dark:border-cyan-900/50',
    pillGradient: 'from-cyan-500 to-sky-600',
    previewSwatches: ['#06b6d4', '#0284c7', '#ecfeff'],
    particles: [],
    animationDirection: 'fall',
  },
  butchery: {
    name: 'Carnicería Selecta',
    subtitle: 'Rojo carmesí y vino suave',
    badgeEmoji: '🥩',
    mainBg: 'bg-gradient-to-br from-rose-50/90 via-red-50/40 to-white dark:from-zinc-950 dark:via-rose-950/15 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-rose-50/85 via-white to-red-50/45 dark:from-zinc-900 dark:via-zinc-900 dark:to-rose-950/20',
    headerBg: 'bg-rose-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-rose-200/80 dark:border-rose-900/50',
    pillGradient: 'from-rose-600 to-red-600',
    previewSwatches: ['#e11d48', '#dc2626', '#fff1f2'],
    particles: [],
    animationDirection: 'fall',
  },
  bakery: {
    name: 'Panadería Artesanal',
    subtitle: 'Dorado trigo y miel cálida',
    badgeEmoji: '🥐',
    mainBg: 'bg-gradient-to-br from-yellow-50/90 via-amber-50/45 to-white dark:from-zinc-950 dark:via-yellow-950/15 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-yellow-50/85 via-white to-amber-50/50 dark:from-zinc-900 dark:via-zinc-900 dark:to-yellow-950/20',
    headerBg: 'bg-yellow-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-amber-200/80 dark:border-amber-900/50',
    pillGradient: 'from-amber-500 to-yellow-600',
    previewSwatches: ['#eab308', '#d97706', '#fefce8'],
    particles: [],
    animationDirection: 'fall',
  },
  icecream: {
    name: 'Heladería Dulce',
    subtitle: 'Rosa pastel y menta refrescante',
    badgeEmoji: '🍦',
    mainBg: 'bg-gradient-to-br from-pink-50/90 via-fuchsia-50/35 to-cyan-50/40 dark:from-zinc-950 dark:via-pink-950/15 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-pink-50/85 via-white to-cyan-50/45 dark:from-zinc-900 dark:via-zinc-900 dark:to-pink-950/20',
    headerBg: 'bg-pink-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-pink-200/80 dark:border-pink-900/50',
    pillGradient: 'from-pink-500 to-fuchsia-600',
    previewSwatches: ['#ec4899', '#06b6d4', '#fdf2f8'],
    particles: [],
    animationDirection: 'fall',
  },
  clothing: {
    name: 'Moda & Calzado',
    subtitle: 'Índigo elegante y violeta suave',
    badgeEmoji: '👗',
    mainBg: 'bg-gradient-to-br from-indigo-50/90 via-purple-50/40 to-white dark:from-zinc-950 dark:via-indigo-950/15 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-indigo-50/85 via-white to-purple-50/45 dark:from-zinc-900 dark:via-zinc-900 dark:to-indigo-950/20',
    headerBg: 'bg-indigo-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-indigo-200/80 dark:border-indigo-900/50',
    pillGradient: 'from-indigo-500 to-purple-600',
    previewSwatches: ['#6366f1', '#8b5cf6', '#eef2ff'],
    particles: [],
    animationDirection: 'fall',
  },
  liquor: {
    name: 'Licorería Nocturna',
    subtitle: 'Azul profundo y destellos ámbar',
    badgeEmoji: '🍷',
    mainBg: 'bg-gradient-to-br from-slate-100/90 via-indigo-50/45 to-amber-50/35 dark:from-zinc-950 dark:via-indigo-950/20 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-slate-100/85 via-white to-amber-50/40 dark:from-zinc-900 dark:via-zinc-900 dark:to-indigo-950/25',
    headerBg: 'bg-slate-100/85 dark:bg-zinc-900/90',
    borderAccent: 'border-indigo-200/80 dark:border-indigo-900/50',
    pillGradient: 'from-slate-700 to-indigo-700',
    previewSwatches: ['#334155', '#f59e0b', '#f1f5f9'],
    particles: [],
    animationDirection: 'fall',
  },
  general: {
    name: 'Comercio Azul Cielo',
    subtitle: 'Azul cielo limpio y moderno',
    badgeEmoji: '🏪',
    mainBg: 'bg-gradient-to-br from-sky-50/90 via-blue-50/40 to-white dark:from-zinc-950 dark:via-sky-950/15 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-sky-50/85 via-white to-blue-50/45 dark:from-zinc-900 dark:via-zinc-900 dark:to-sky-950/20',
    headerBg: 'bg-sky-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-sky-200/80 dark:border-sky-900/50',
    pillGradient: 'from-sky-500 to-blue-600',
    previewSwatches: ['#0ea5e9', '#2563eb', '#f0f9ff'],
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
    mainBg: 'bg-gradient-to-br from-fuchsia-50/90 via-amber-50/50 to-cyan-50/60 dark:from-zinc-950 dark:via-fuchsia-950/20 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-fuchsia-50/85 via-white to-amber-50/55 dark:from-zinc-900 dark:via-zinc-900 dark:to-fuchsia-950/25',
    headerBg: 'bg-gradient-to-r from-fuchsia-50/90 via-amber-50/80 to-cyan-50/90 dark:bg-zinc-900/90',
    borderAccent: 'border-fuchsia-300/70 dark:border-fuchsia-900/50',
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
    mainBg: 'bg-gradient-to-br from-purple-100/80 via-orange-50/55 to-slate-100 dark:from-zinc-950 dark:via-purple-950/30 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-purple-100/80 via-white to-orange-50/55 dark:from-zinc-900 dark:via-purple-950/25 dark:to-zinc-900',
    headerBg: 'bg-gradient-to-r from-purple-100/85 to-orange-100/75 dark:bg-zinc-900/90',
    borderAccent: 'border-purple-300/80 dark:border-purple-800/60',
    pillGradient: 'from-purple-600 to-orange-500',
    previewSwatches: ['#7e22ce', '#f97316', '#f3e8ff'],
    particles: ['🎃', '🦇', '👻', '🕸️', '✨'],
    animationDirection: 'float',
  },
  christmas: {
    id: 'christmas',
    name: 'Navidad Mágica',
    subtitle: 'Copos de nieve cayendo y espíritu navideño',
    badgeEmoji: '🎄',
    mainBg: 'bg-gradient-to-br from-rose-50/90 via-emerald-50/50 to-amber-50/45 dark:from-zinc-950 dark:via-emerald-950/20 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-rose-50/85 via-white to-emerald-50/60 dark:from-zinc-900 dark:via-zinc-900 dark:to-emerald-950/25',
    headerBg: 'bg-gradient-to-r from-rose-50/90 via-white to-emerald-50/90 dark:bg-zinc-900/90',
    borderAccent: 'border-rose-200/80 dark:border-emerald-800/60',
    pillGradient: 'from-rose-600 to-emerald-600',
    previewSwatches: ['#dc2626', '#16a34a', '#fef3c7'],
    particles: ['❄️', '🎄', '⭐', '🎁', '❄️'],
    animationDirection: 'fall',
  },
  mothers_day: {
    id: 'mothers_day',
    name: 'Día de la Madre',
    subtitle: 'Flores, corazones rosas y cariño en el panel',
    badgeEmoji: '💐',
    mainBg: 'bg-gradient-to-br from-pink-100/75 via-rose-50/55 to-white dark:from-zinc-950 dark:via-pink-950/20 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-pink-100/75 via-white to-rose-50/55 dark:from-zinc-900 dark:via-zinc-900 dark:to-pink-950/25',
    headerBg: 'bg-gradient-to-r from-pink-100/80 to-rose-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-pink-300/75 dark:border-pink-900/50',
    pillGradient: 'from-pink-500 to-rose-500',
    previewSwatches: ['#ec4899', '#fb7185', '#fce7f3'],
    particles: ['🌸', '💐', '💖', '🌹', '🦋'],
    animationDirection: 'float',
  },
  fathers_day: {
    id: 'fathers_day',
    name: 'Día del Padre',
    subtitle: 'Azul clásico, estrellas y distinción',
    badgeEmoji: '👔',
    mainBg: 'bg-gradient-to-br from-sky-100/75 via-blue-50/55 to-amber-50/35 dark:from-zinc-950 dark:via-sky-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-sky-100/75 via-white to-blue-50/55 dark:from-zinc-900 dark:via-zinc-900 dark:to-sky-950/25',
    headerBg: 'bg-gradient-to-r from-sky-100/80 to-blue-50/80 dark:bg-zinc-900/90',
    borderAccent: 'border-sky-300/80 dark:border-sky-800/60',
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
    mainBg: 'bg-gradient-to-br from-rose-50/80 via-amber-50/55 to-violet-50/80 dark:from-zinc-950 dark:via-purple-950/20 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-rose-50/75 via-amber-50/45 to-sky-50/75 dark:from-zinc-900 dark:via-zinc-900 dark:to-violet-950/25',
    headerBg: 'bg-gradient-to-r from-rose-100/70 via-amber-100/60 to-sky-100/70 dark:bg-zinc-900/90',
    borderAccent: 'border-violet-300/80 dark:border-violet-800/60',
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
