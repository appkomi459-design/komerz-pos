import { supabase } from '@/integrations/supabase/client';

export interface BranchStockRow {
  id?: string;
  business_id: string;
  branch_id: string;
  product_id: string;
  stock: number;
  min_stock: number;
  expiration_date?: string | null;
}

export function isSecondaryBranchSession(
  currentRole?: string | null,
  memberBranchId?: string | null,
  mainBranchId?: string | null
): boolean {
  if (currentRole !== 'cashier') return false;
  if (!memberBranchId || !mainBranchId) return false;
  return memberBranchId !== mainBranchId;
}

export function applyBranchStockOverlay<
  T extends {
    id: string;
    branch_id?: string | null;
    stock: number;
    min_stock?: number;
    expiration_date?: string | null;
  }
>(
  products: T[],
  branchStocks: BranchStockRow[],
  activeBranchId: string | null | undefined,
  mainBranchId: string | null | undefined,
  isSecondary: boolean
): T[] {
  if (isSecondary && activeBranchId) {
    const stockMap = new Map<string, BranchStockRow>();
    for (const row of branchStocks) {
      stockMap.set(row.product_id, row);
    }

    return products
      .filter((p) => {
        if (p.branch_id && p.branch_id !== activeBranchId) return false;
        return stockMap.has(p.id) || p.branch_id === activeBranchId;
      })
      .map((p) => {
        const bs = stockMap.get(p.id);
        return {
          ...p,
          stock: bs ? Number(bs.stock) : 0,
          min_stock: bs ? Number(bs.min_stock) : p.min_stock ?? 5,
          expiration_date: bs?.expiration_date !== undefined ? bs.expiration_date : p.expiration_date,
        };
      });
  }

  return products.filter((p) => !p.branch_id || (mainBranchId ? p.branch_id === mainBranchId : true));
}

export async function upsertBranchStock(params: {
  businessId: string;
  branchId: string;
  productId: string;
  stock: number;
  minStock?: number;
  expirationDate?: string | null;
}) {
  const { businessId, branchId, productId, stock, minStock, expirationDate } = params;
  const payload: Record<string, unknown> = {
    business_id: businessId,
    branch_id: branchId,
    product_id: productId,
    stock: Math.max(0, Number(stock) || 0),
    updated_at: new Date().toISOString(),
  };
  if (minStock !== undefined) payload.min_stock = Number(minStock) || 5;
  if (expirationDate !== undefined) payload.expiration_date = expirationDate || null;

  const { error } = await supabase
    .from('branch_stocks')
    .upsert(payload, { onConflict: 'branch_id,product_id' });
  if (error) throw error;
}
