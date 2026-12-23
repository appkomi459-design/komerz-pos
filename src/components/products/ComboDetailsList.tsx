import React from 'react';
import { Package, Gift, Sparkles } from 'lucide-react';
import {
  isComboProduct,
  parseComboItems,
  parseComboGifts,
  stripComboTag,
  type PromoLikeProduct,
} from '@/utils/promotions';

interface CatalogLookupItem {
  id: string;
  name: string;
  image_url?: string | null;
}

interface ComboDetailsListProps {
  product: PromoLikeProduct;
  allProducts: CatalogLookupItem[];
  emptyText?: string;
}

export const ComboDetailsList: React.FC<ComboDetailsListProps> = ({
  product,
  allProducts,
  emptyText = 'Sin descripción adicional registrada.',
}) => {
  const isCombo = isComboProduct(product);
  const comboItems = isCombo ? parseComboItems(product.description) : [];

  if (isCombo && comboItems.length > 0) {
    const comboGifts = parseComboGifts(
      product.description,
      product.promo_gift_product_id,
      product.promo_gift_product_name,
    );

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-violet-600 dark:text-violet-400">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Productos incluidos en este Combo ({comboItems.length})</span>
        </div>
        <div className="space-y-1.5">
          {comboItems.map((ci) => {
            const matched = allProducts.find((p) => p.id === ci.id);
            return (
              <div
                key={ci.id}
                className="flex items-center gap-2.5 p-2 rounded-xl bg-white dark:bg-zinc-900 border border-violet-200/80 dark:border-violet-800/50 shadow-2xs"
              >
                <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 overflow-hidden flex items-center justify-center shrink-0">
                  {matched?.image_url ? (
                    <img
                      src={matched.image_url}
                      alt={ci.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                    {ci.name}
                  </p>
                  <span className="inline-block text-[10px] font-bold text-violet-600 dark:text-violet-400">
                    Cantidad: {ci.qty} {ci.qty === 1 ? 'unidad' : 'unidades'}
                  </span>
                </div>
              </div>
            );
          })}

          {comboGifts.map((gift, gIdx) => {
            const giftProduct =
              gift.id && gift.id !== 'gift'
                ? allProducts.find((p) => p.id === gift.id)
                : null;
            return (
              <div
                key={`${gift.id}-${gIdx}`}
                className="flex items-center gap-2.5 p-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60"
              >
                <div className="w-10 h-10 rounded-lg bg-white dark:bg-zinc-800 border border-amber-200 overflow-hidden flex items-center justify-center shrink-0">
                  {giftProduct?.image_url ? (
                    <img
                      src={giftProduct.image_url}
                      alt={gift.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Gift className="w-4 h-4 text-amber-500" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-amber-900 dark:text-amber-200 truncate">
                    🎁 {gift.qty > 1 ? `${gift.qty}× ` : ''}{gift.name}
                  </p>
                  <span className="inline-block text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                    Regalo incluido GRATIS {gift.qty > 1 ? `(${gift.qty} unid.)` : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const clean = stripComboTag(product.description);
  return (
    <p className="font-bold text-slate-800 dark:text-zinc-200">
      {clean || emptyText}
    </p>
  );
};
