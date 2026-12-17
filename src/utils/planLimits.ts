import type { Subscription } from '@/types';

export interface PlanLimits {
  planCode: 'free' | 'pro' | 'enterprise';
  planName: string;
  maxBranches: number;
  maxSellers: number;
  maxProducts: number;
  nextPlanName: string | null;
  nextPlanPrice: string | null;
}

export function getPlanLimits(subscription: Subscription | null): PlanLimits {
  const code = (subscription?.plan?.code || 'free') as 'free' | 'pro' | 'enterprise';

  if (code === 'pro') {
    return {
      planCode: 'pro',
      planName: 'Profesional',
      maxBranches: 3,
      maxSellers: 5,
      maxProducts: 800,
      nextPlanName: 'Empresarial',
      nextPlanPrice: '$75/mes',
    };
  }

  if (code === 'enterprise') {
    return {
      planCode: 'enterprise',
      planName: 'Empresarial',
      maxBranches: 10,
      maxSellers: 20,
      maxProducts: 2500,
      nextPlanName: null,
      nextPlanPrice: null,
    };
  }

  return {
    planCode: 'free',
    planName: 'Gratis / Prueba',
    maxBranches: 1,
    maxSellers: 2,
    maxProducts: 20,
    nextPlanName: 'Profesional',
    nextPlanPrice: '$25/mes',
  };
}

export const BOLIVIA_PLAN_PRICES = {
  free: { monthly: 0, yearly: 0 },
  pro: { monthly: 80, yearly: 800 },
  enterprise: { monthly: 250, yearly: 2500 },
} as const;

export interface LocalCountryPlanPricing {
  countryCode: string;
  countryName: string;
  flag: string;
  currency: string;
  proMonthly: string;
  proYearly: string;
  enterpriseMonthly: string;
  enterpriseYearly: string;
}

export const LOCAL_PLAN_PRICES: Record<string, LocalCountryPlanPricing> = {
  BO: {
    countryCode: 'BO',
    countryName: 'Bolivia',
    flag: '🇧🇴',
    currency: 'BOB',
    proMonthly: '80 Bs',
    proYearly: '800 Bs',
    enterpriseMonthly: '250 Bs',
    enterpriseYearly: '2.500 Bs',
  },
  BR: {
    countryCode: 'BR',
    countryName: 'Brasil',
    flag: '🇧🇷',
    currency: 'BRL',
    proMonthly: 'R$ 159,00',
    proYearly: 'R$ 1.587',
    enterpriseMonthly: 'R$ 477,00',
    enterpriseYearly: 'R$ 4.760',
  },
  PY: {
    countryCode: 'PY',
    countryName: 'Paraguay',
    flag: '🇵🇾',
    currency: 'PYG',
    proMonthly: 'Gs. 166',
    proYearly: 'Gs. 1.657.272',
    enterpriseMonthly: 'Gs. 498',
    enterpriseYearly: 'Gs. 4.972',
  },
  UY: {
    countryCode: 'UY',
    countryName: 'Uruguay',
    flag: '🇺🇾',
    currency: 'UYU',
    proMonthly: '$U 1.102,00',
    proYearly: '$U 11.009,00',
    enterpriseMonthly: '$U 3.304,00',
    enterpriseYearly: '$U 33.025,00',
  },
  PE: {
    countryCode: 'PE',
    countryName: 'Perú',
    flag: '🇵🇪',
    currency: 'PEN',
    proMonthly: 'S/ 92.00',
    proYearly: 'S/ 920.00',
    enterpriseMonthly: 'S/ 277.00',
    enterpriseYearly: 'S/ 2,760.00',
  },
  CO: {
    countryCode: 'CO',
    countryName: 'Colombia',
    flag: '🇨🇴',
    currency: 'COP',
    proMonthly: '$ 91.530,00',
    proYearly: '$ 915.297',
    enterpriseMonthly: '$ 274.590,00',
    enterpriseYearly: '$ 2.745.892,00',
  },
  MX: {
    countryCode: 'MX',
    countryName: 'México',
    flag: '🇲🇽',
    currency: 'MXN',
    proMonthly: '$ 613.64',
    proYearly: '$ 6,117.84',
    enterpriseMonthly: '$ 1,836',
    enterpriseYearly: '$ 18,348',
  },
  CL: {
    countryCode: 'CL',
    countryName: 'Chile',
    flag: '🇨🇱',
    currency: 'CLP',
    proMonthly: '$ 32',
    proYearly: '$ 319',
    enterpriseMonthly: '$ 96',
    enterpriseYearly: '$ 956',
  },
  AR: {
    countryCode: 'AR',
    countryName: 'Argentina',
    flag: '🇦🇷',
    currency: 'ARS',
    proMonthly: '$ 47.799,00',
    proYearly: '$ 477.987,00',
    enterpriseMonthly: '$ 143.397',
    enterpriseYearly: '$ 1.433.960,00',
  },
};

export function resolveCountryCodeFromBusiness(
  business?: { country?: string | null; currency?: string | null } | null
): string {
  const c = (business?.country || '').trim().toUpperCase();
  if (LOCAL_PLAN_PRICES[c]) return c;
  const cur = (business?.currency || '').trim().toUpperCase();
  const byCurrency: Record<string, string> = {
    BOB: 'BO',
    BRL: 'BR',
    PYG: 'PY',
    UYU: 'UY',
    PEN: 'PE',
    COP: 'CO',
    MXN: 'MX',
    CLP: 'CL',
    ARS: 'AR',
  };
  return byCurrency[cur] || 'USD';
}

export function detectVisitorCountryCode(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('La_Paz')) return 'BO';
    if (tz.includes('Sao_Paulo') || tz.includes('Fortaleza') || tz.includes('Manaus') || tz.includes('Recife') || tz.includes('Belem')) return 'BR';
    if (tz.includes('Asuncion')) return 'PY';
    if (tz.includes('Montevideo')) return 'UY';
    if (tz.includes('Lima')) return 'PE';
    if (tz.includes('Bogota')) return 'CO';
    if (tz.includes('Mexico_City') || tz.includes('Monterrey') || tz.includes('Tijuana') || tz.includes('Cancun') || tz.includes('Merida')) return 'MX';
    if (tz.includes('Santiago')) return 'CL';
    if (tz.includes('Argentina') || tz.includes('Buenos_Aires')) return 'AR';
  } catch {}
  return 'USD';
}

export function getLocalPlanLabel(
  countryCode: string,
  planCode: 'pro' | 'enterprise',
  cycle: 'monthly' | 'yearly'
): { formatted: string; currency: string; isLocal: boolean } {
  const entry = LOCAL_PLAN_PRICES[countryCode];
  if (!entry) {
    const usd = planCode === 'enterprise' ? (cycle === 'yearly' ? 750 : 75) : cycle === 'yearly' ? 250 : 25;
    return { formatted: `$${usd}`, currency: 'USD', isLocal: false };
  }
  const formatted =
    planCode === 'enterprise'
      ? cycle === 'yearly'
        ? entry.enterpriseYearly
        : entry.enterpriseMonthly
      : cycle === 'yearly'
      ? entry.proYearly
      : entry.proMonthly;
  return { formatted, currency: entry.currency, isLocal: true };
}

export function isBoliviaBusiness(
  business?: { country?: string | null; currency?: string | null } | null
): boolean {
  const c = (business?.country || '').trim().toUpperCase();
  const cur = (business?.currency || '').trim().toUpperCase();
  return c === 'BO' || c === 'BOLIVIA' || cur === 'BOB';
}

export function isLifetimeSubscription(currentPeriodEnd?: string | null): boolean {
  if (!currentPeriodEnd) return false;
  const endMs = new Date(currentPeriodEnd).getTime();
  if (Number.isNaN(endMs)) return false;
  const tenYearsMs = 10 * 365 * 24 * 60 * 60 * 1000;
  return endMs - Date.now() > tenYearsMs;
}
