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
    subtitle: 'Verde esmeralda oscuro profesional',
    badgeEmoji: '🛒',
    mainBg: 'bg-gradient-to-br from-emerald-50 via-teal-50/40 to-slate-50 dark:from-zinc-950 dark:via-emerald-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-emerald-950 via-emerald-900 to-teal-950 text-white',
    headerBg: 'bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 text-white',
    borderAccent: 'border-emerald-800/70',
    pillGradient: 'from-emerald-500 to-teal-600',
    previewSwatches: ['#064e3b', '#047857', '#10b981'],
    particles: [],
    animationDirection: 'fall',
  },
  hardware: {
    name: 'Ferretería Industrial',
    subtitle: 'Grafito y ámbar oscuro constructor',
    badgeEmoji: '🛠️',
    mainBg: 'bg-gradient-to-br from-amber-50 via-orange-50/40 to-slate-50 dark:from-zinc-950 dark:via-amber-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-stone-900 via-amber-950 to-stone-950 text-white',
    headerBg: 'bg-gradient-to-r from-stone-900 via-amber-950 to-stone-950 text-white',
    borderAccent: 'border-amber-800/60',
    pillGradient: 'from-amber-500 to-orange-600',
    previewSwatches: ['#1c1917', '#78350f', '#f59e0b'],
    particles: [],
    animationDirection: 'fall',
  },
  restaurant: {
    name: 'Restaurante Gourmet',
    subtitle: 'Terracota y vino oscuro elegante',
    badgeEmoji: '🍽️',
    mainBg: 'bg-gradient-to-br from-orange-50 via-rose-50/40 to-slate-50 dark:from-zinc-950 dark:via-orange-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-orange-950 via-red-950 to-stone-950 text-white',
    headerBg: 'bg-gradient-to-r from-orange-950 via-red-950 to-stone-950 text-white',
    borderAccent: 'border-orange-800/60',
    pillGradient: 'from-orange-500 to-rose-600',
    previewSwatches: ['#431407', '#7f1d1d', '#f97316'],
    particles: [],
    animationDirection: 'fall',
  },
  pharmacy: {
    name: 'Farmacia Salud',
    subtitle: 'Azul petróleo y turquesa oscuro clínico',
    badgeEmoji: '💊',
    mainBg: 'bg-gradient-to-br from-cyan-50 via-sky-50/40 to-slate-50 dark:from-zinc-950 dark:via-cyan-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-cyan-950 via-sky-950 to-slate-950 text-white',
    headerBg: 'bg-gradient-to-r from-cyan-950 via-sky-950 to-slate-950 text-white',
    borderAccent: 'border-cyan-800/70',
    pillGradient: 'from-cyan-500 to-sky-600',
    previewSwatches: ['#083344', '#0c4a6e', '#06b6d4'],
    particles: [],
    animationDirection: 'fall',
  },
  dermocosmetics: {
    name: 'Dermocosmética & Belleza',
    subtitle: 'Ciruela clínico y rosa sofisticado',
    badgeEmoji: '✨',
    mainBg: 'bg-gradient-to-br from-rose-50/70 via-fuchsia-50/35 to-slate-50 dark:from-zinc-950 dark:via-fuchsia-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-fuchsia-950 via-rose-950 to-slate-950 text-white',
    headerBg: 'bg-gradient-to-r from-fuchsia-950 via-rose-950 to-slate-950 text-white',
    borderAccent: 'border-fuchsia-800/70',
    pillGradient: 'from-rose-500 to-fuchsia-600',
    previewSwatches: ['#4a044e', '#881337', '#ec4899'],
    particles: [],
    animationDirection: 'fall',
  },
  electronics: {
    name: 'Tecnología & Gadgets',
    subtitle: 'Azul eléctrico y grafito moderno',
    badgeEmoji: '🔌',
    mainBg: 'bg-gradient-to-br from-blue-50/70 via-slate-50 to-indigo-50/40 dark:from-zinc-950 dark:via-blue-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-slate-950 via-blue-950 to-indigo-950 text-white',
    headerBg: 'bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-950 text-white',
    borderAccent: 'border-blue-800/70',
    pillGradient: 'from-blue-500 to-indigo-600',
    previewSwatches: ['#0f172a', '#172554', '#3b82f6'],
    particles: [],
    animationDirection: 'fall',
  },
  butchery: {
    name: 'Carnicería Selecta',
    subtitle: 'Rojo vino oscuro y carmesí',
    badgeEmoji: '🥩',
    mainBg: 'bg-gradient-to-br from-rose-50 via-red-50/40 to-slate-50 dark:from-zinc-950 dark:via-rose-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-rose-950 via-red-950 to-stone-950 text-white',
    headerBg: 'bg-gradient-to-r from-rose-950 via-red-950 to-stone-950 text-white',
    borderAccent: 'border-rose-800/70',
    pillGradient: 'from-rose-600 to-red-600',
    previewSwatches: ['#4c0519', '#7f1d1d', '#e11d48'],
    particles: [],
    animationDirection: 'fall',
  },
  bakery: {
    name: 'Panadería Artesanal',
    subtitle: 'Chocolate y dorado tostado',
    badgeEmoji: '🥐',
    mainBg: 'bg-gradient-to-br from-yellow-50 via-amber-50/40 to-slate-50 dark:from-zinc-950 dark:via-yellow-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-amber-950 via-yellow-950 to-stone-950 text-white',
    headerBg: 'bg-gradient-to-r from-amber-950 via-yellow-950 to-stone-950 text-white',
    borderAccent: 'border-amber-800/70',
    pillGradient: 'from-amber-500 to-yellow-600',
    previewSwatches: ['#451a03', '#713f12', '#eab308'],
    particles: [],
    animationDirection: 'fall',
  },
  icecream: {
    name: 'Heladería Dulce',
    subtitle: 'Ciruela y fucsia oscuro moderno',
    badgeEmoji: '🍦',
    mainBg: 'bg-gradient-to-br from-pink-50 via-fuchsia-50/35 to-cyan-50/40 dark:from-zinc-950 dark:via-pink-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-fuchsia-950 via-pink-950 to-slate-950 text-white',
    headerBg: 'bg-gradient-to-r from-fuchsia-950 via-pink-950 to-slate-950 text-white',
    borderAccent: 'border-pink-800/70',
    pillGradient: 'from-pink-500 to-fuchsia-600',
    previewSwatches: ['#4a044e', '#831843', '#ec4899'],
    particles: [],
    animationDirection: 'fall',
  },
  clothing: {
    name: 'Moda & Calzado',
    subtitle: 'Índigo y violeta oscuro elegante',
    badgeEmoji: '👗',
    mainBg: 'bg-gradient-to-br from-indigo-50 via-purple-50/40 to-slate-50 dark:from-zinc-950 dark:via-indigo-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-950 text-white',
    headerBg: 'bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-950 text-white',
    borderAccent: 'border-indigo-800/70',
    pillGradient: 'from-indigo-500 to-purple-600',
    previewSwatches: ['#1e1b4b', '#3b0764', '#6366f1'],
    particles: [],
    animationDirection: 'fall',
  },
  liquor: {
    name: 'Licorería Nocturna',
    subtitle: 'Azul medianoche y destellos ámbar',
    badgeEmoji: '🍷',
    mainBg: 'bg-gradient-to-br from-slate-100 via-indigo-50/50 to-amber-50/40 dark:from-zinc-950 dark:via-indigo-950/30 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-slate-950 via-indigo-950 to-zinc-950 text-white',
    headerBg: 'bg-gradient-to-r from-slate-950 via-indigo-950 to-zinc-950 text-white',
    borderAccent: 'border-indigo-800/70',
    pillGradient: 'from-slate-700 to-indigo-700',
    previewSwatches: ['#020617', '#1e1b4b', '#f59e0b'],
    particles: [],
    animationDirection: 'fall',
  },
  general: {
    name: 'Comercio Azul Noche',
    subtitle: 'Azul marino oscuro y profesional',
    badgeEmoji: '🏪',
    mainBg: 'bg-gradient-to-br from-sky-50 via-blue-50/40 to-slate-50 dark:from-zinc-950 dark:via-sky-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-slate-900 via-sky-950 to-slate-950 text-white',
    headerBg: 'bg-gradient-to-r from-slate-900 via-sky-950 to-slate-950 text-white',
    borderAccent: 'border-sky-800/70',
    pillGradient: 'from-sky-500 to-blue-600',
    previewSwatches: ['#0f172a', '#0c4a6e', '#0ea5e9'],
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
    mainBg: 'bg-gradient-to-br from-fuchsia-50 via-amber-50/50 to-cyan-50/60 dark:from-zinc-950 dark:via-fuchsia-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-fuchsia-950 via-purple-900 to-indigo-950 text-white',
    headerBg: 'bg-gradient-to-r from-fuchsia-950 via-purple-900 to-indigo-950 text-white',
    borderAccent: 'border-fuchsia-700/70',
    pillGradient: 'from-fuchsia-500 via-amber-500 to-cyan-500',
    previewSwatches: ['#701a75', '#d946ef', '#f59e0b'],
    particles: ['🎉', '🎊', '🎭', '🎈', '✨'],
    animationDirection: 'fall',
  },
  halloween: {
    id: 'halloween',
    name: 'Halloween Misterioso',
    subtitle: 'Calabazas, murciélagos y tonos morado-naranja',
    badgeEmoji: '🎃',
    mainBg: 'bg-gradient-to-br from-purple-100/70 via-orange-50/55 to-slate-100 dark:from-zinc-950 dark:via-purple-950/35 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-zinc-950 via-purple-950 to-orange-950 text-white',
    headerBg: 'bg-gradient-to-r from-zinc-950 via-purple-950 to-orange-950 text-white',
    borderAccent: 'border-purple-800/70',
    pillGradient: 'from-purple-600 to-orange-500',
    previewSwatches: ['#09090b', '#581c87', '#f97316'],
    particles: ['🎃', '🦇', '👻', '🕸️', '✨'],
    animationDirection: 'float',
  },
  christmas: {
    id: 'christmas',
    name: 'Navidad Mágica',
    subtitle: 'Copos de nieve cayendo y espíritu navideño',
    badgeEmoji: '🎄',
    mainBg: 'bg-gradient-to-br from-rose-50 via-emerald-50/50 to-amber-50/45 dark:from-zinc-950 dark:via-emerald-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-emerald-950 via-green-950 to-rose-950 text-white',
    headerBg: 'bg-gradient-to-r from-emerald-950 via-green-950 to-rose-950 text-white',
    borderAccent: 'border-emerald-800/70',
    pillGradient: 'from-rose-600 to-emerald-600',
    previewSwatches: ['#064e3b', '#881337', '#16a34a'],
    particles: ['❄️', '🎄', '⭐', '🎁', '❄️'],
    animationDirection: 'fall',
  },
  mothers_day: {
    id: 'mothers_day',
    name: 'Día de la Madre',
    subtitle: 'Flores, corazones rosas y cariño en el panel',
    badgeEmoji: '💐',
    mainBg: 'bg-gradient-to-br from-pink-50 via-rose-50/60 to-white dark:from-zinc-950 dark:via-pink-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-rose-950 via-pink-900 to-fuchsia-950 text-white',
    headerBg: 'bg-gradient-to-r from-rose-950 via-pink-900 to-fuchsia-950 text-white',
    borderAccent: 'border-pink-800/70',
    pillGradient: 'from-pink-500 to-rose-500',
    previewSwatches: ['#881337', '#9d174d', '#ec4899'],
    particles: ['🌸', '💐', '💖', '🌹', '🦋'],
    animationDirection: 'float',
  },
  fathers_day: {
    id: 'fathers_day',
    name: 'Día del Padre',
    subtitle: 'Azul marino clásico, estrellas y distinción',
    badgeEmoji: '👔',
    mainBg: 'bg-gradient-to-br from-sky-50 via-blue-50/60 to-amber-50/35 dark:from-zinc-950 dark:via-sky-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-slate-950 via-blue-950 to-sky-950 text-white',
    headerBg: 'bg-gradient-to-r from-slate-950 via-blue-950 to-sky-950 text-white',
    borderAccent: 'border-sky-800/70',
    pillGradient: 'from-sky-600 to-blue-700',
    previewSwatches: ['#0f172a', '#172554', '#0284c7'],
    particles: ['⭐', '👔', '🏆', '💙', '✨'],
    animationDirection: 'float',
  },
  pride: {
    id: 'pride',
    name: 'Orgullo / Pride',
    subtitle: 'Arcoíris animado y destellos multicolor',
    badgeEmoji: '🏳️‍🌈',
    mainBg: 'bg-gradient-to-br from-rose-50/70 via-amber-50/45 to-violet-50/70 dark:from-zinc-950 dark:via-purple-950/25 dark:to-zinc-950',
    sidebarBg: 'bg-gradient-to-b from-slate-950 via-purple-950 to-indigo-950 text-white',
    headerBg: 'bg-gradient-to-r from-rose-950 via-amber-950 via-emerald-950 to-indigo-950 text-white',
    borderAccent: 'border-violet-700/70',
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
