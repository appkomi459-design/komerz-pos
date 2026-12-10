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
      maxProducts: 1500,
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
      maxProducts: 5000,
      nextPlanName: null,
      nextPlanPrice: null,
    };
  }

  return {
    planCode: 'free',
    planName: 'Gratis / Prueba',
    maxBranches: 1,
    maxSellers: 2,
    maxProducts: 100,
    nextPlanName: 'Profesional',
    nextPlanPrice: '$25/mes',
  };
}

export const BOLIVIA_PLAN_PRICES = {
  free: { monthly: 0, lifetime: 0 },
  pro: { monthly: 80, lifetime: 850 },
  enterprise: { monthly: 250, lifetime: 4500 },
} as const;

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
