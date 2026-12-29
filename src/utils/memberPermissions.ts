import type { BusinessMember, BusinessRole } from '@/types';

export type EmployeeArea = 'sales' | 'production' | 'admin';

export interface ResolvedMemberPermissions {
  isManager: boolean;
  area: EmployeeArea;
  canAccessSales: boolean;
  canAccessCash: boolean;
  canAccessProduction: boolean;
  canManagePromotions: boolean;
}

export function resolveMemberPermissions(
  membership: Pick<
    BusinessMember,
    'role' | 'can_access_cash' | 'can_access_sales' | 'can_access_production' | 'can_manage_promotions'
  > | null | undefined,
  fallbackRole?: BusinessRole | null
): ResolvedMemberPermissions {
  const role = membership?.role ?? fallbackRole ?? null;
  const isManager = role === 'owner' || role === 'admin' || role === 'manager';

  if (isManager) {
    return {
      isManager: true,
      area: 'admin',
      canAccessSales: true,
      canAccessCash: true,
      canAccessProduction: true,
      canManagePromotions: true,
    };
  }

  const canAccessSales = membership?.can_access_sales !== false;
  const canAccessProduction = membership?.can_access_production === true;
  const canAccessCash = canAccessSales && membership?.can_access_cash !== false;
  const canManagePromotions = canAccessSales && membership?.can_manage_promotions === true;

  const area: EmployeeArea =
    !canAccessSales && canAccessProduction ? 'production' : 'sales';

  return {
    isManager: false,
    area,
    canAccessSales,
    canAccessCash,
    canAccessProduction,
    canManagePromotions,
  };
}
