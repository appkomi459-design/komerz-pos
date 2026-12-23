export interface ComboComponentItem {
  id: string;
  name: string;
  qty: number;
}

export interface PromoLikeProduct {
  id?: string;
  name: string;
  description?: string | null;
  sale_price: number;
  is_promo?: boolean | null;
  promo_type?: string | null;
  promo_price?: number | null;
  promo_label?: string | null;
  promo_buy_qty?: number | null;
  promo_get_qty?: number | null;
  promo_gift_product_id?: string | null;
  promo_gift_product_name?: string | null;
}

const COMBO_TAG_REGEX = /\[COMBO_ITEMS:(\[.*?\])\]/;

export function parseComboItems(description?: string | null): ComboComponentItem[] {
  if (!description) return [];
  const m = description.match(COMBO_TAG_REGEX);
  if (!m || !m[1]) return [];
  try {
    const parsed = JSON.parse(m[1]);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string')
      .map((x) => ({
        id: x.id,
        name: x.name,
        qty: Math.max(1, Number(x.qty) || 1),
      }));
  } catch {
    return [];
  }
}

export function stripComboTag(description?: string | null): string {
  if (!description) return '';
  return description.replace(COMBO_TAG_REGEX, '').trim();
}

export function composeComboDescription(items: ComboComponentItem[], note?: string): string {
  const cleanItems = items.map((i) => ({
    id: i.id,
    name: i.name,
    qty: Math.max(1, Number(i.qty) || 1),
  }));
  const summary = cleanItems.map((i) => `${i.qty}x ${i.name}`).join(' + ');
  const baseText = [note?.trim(), summary ? `Incluye: ${summary}` : ''].filter(Boolean).join(' · ');
  return `${baseText} [COMBO_ITEMS:${JSON.stringify(cleanItems)}]`.trim();
}

export function isComboProduct(p: PromoLikeProduct): boolean {
  return p.promo_type === 'combo' || parseComboItems(p.description).length > 0;
}

export function isProductPromo(p: PromoLikeProduct): boolean {
  if (isComboProduct(p)) return true;
  if (!p.is_promo) return false;
  const t = p.promo_type || 'discount';
  if (t === 'nxm') return Boolean(p.promo_buy_qty && p.promo_get_qty && p.promo_buy_qty >= 2);
  if (t === 'gift') return Boolean(p.promo_buy_qty && p.promo_get_qty && p.promo_buy_qty >= 1);
  return Boolean(p.promo_price != null && Number(p.promo_price) > 0 && Number(p.promo_price) < Number(p.sale_price));
}

export function getEffectiveUnitPrice(p: PromoLikeProduct): number {
  if (isComboProduct(p)) {
    if (p.promo_price != null && Number(p.promo_price) > 0) return Number(p.promo_price);
    return Number(p.sale_price);
  }
  if (isProductPromo(p) && (p.promo_type || 'discount') === 'discount') {
    return Number(p.promo_price);
  }
  return Number(p.sale_price);
}

export function getPromoItemSubtotal(p: PromoLikeProduct, qty: number): number {
  if (isComboProduct(p)) {
    return getEffectiveUnitPrice(p) * qty;
  }
  if (!isProductPromo(p)) return Number(p.sale_price) * qty;
  const t = p.promo_type || 'discount';
  if (t === 'discount') return Number(p.promo_price) * qty;
  if (t === 'nxm' && p.promo_buy_qty && p.promo_get_qty) {
    const groups = Math.floor(qty / p.promo_buy_qty);
    const rem = qty % p.promo_buy_qty;
    return (groups * p.promo_get_qty + rem) * Number(p.sale_price);
  }
  return Number(p.sale_price) * qty;
}

export function getPromoDetailText(p: PromoLikeProduct): string | null {
  if (isComboProduct(p)) {
    const items = parseComboItems(p.description);
    const itemsText = items.length > 0 ? items.map((i) => `${i.qty}x ${i.name}`).join(' + ') : 'Combo Especial';
    if (p.promo_gift_product_name) {
      return `${itemsText} + 🎁 ${p.promo_gift_product_name} GRATIS`;
    }
    return itemsText;
  }
  if (!isProductPromo(p)) return null;
  if (p.promo_type === 'nxm' && p.promo_buy_qty && p.promo_get_qty) {
    return `Lleva ${p.promo_buy_qty}, paga ${p.promo_get_qty}`;
  }
  if (p.promo_type === 'gift' && p.promo_buy_qty && p.promo_get_qty) {
    return `Compra ${p.promo_buy_qty} → +${p.promo_get_qty} ${p.promo_gift_product_name || p.name} GRATIS`;
  }
  return null;
}

export function getPromoBadgeLabel(p: PromoLikeProduct): string {
  if (isComboProduct(p)) return p.promo_label || 'COMBO';
  return p.promo_label || 'OFERTA';
}
