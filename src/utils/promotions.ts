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
const COMBO_GIFTS_REGEX = /\[COMBO_GIFTS:(\[.*?\])\]/;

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

export function parseComboGifts(
  description?: string | null,
  fallbackGiftId?: string | null,
  fallbackGiftName?: string | null,
): ComboComponentItem[] {
  if (description) {
    const m = description.match(COMBO_GIFTS_REGEX);
    if (m && m[1]) {
      try {
        const parsed = JSON.parse(m[1]);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed
            .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string')
            .map((x) => ({
              id: x.id,
              name: x.name,
              qty: Math.max(1, Number(x.qty) || 1),
            }));
          if (valid.length > 0) return valid;
        }
      } catch {
        // Fallback below
      }
    }
  }
  if (fallbackGiftName || fallbackGiftId) {
    return [
      {
        id: fallbackGiftId || 'gift',
        name: fallbackGiftName || 'Regalo',
        qty: 1,
      },
    ];
  }
  return [];
}

export function stripComboTag(description?: string | null): string {
  if (!description) return '';
  return description
    .replace(COMBO_TAG_REGEX, '')
    .replace(COMBO_GIFTS_REGEX, '')
    .replace(/\[PROD_FORMULA\][\s\S]*?\[\/PROD_FORMULA\]/, '')
    .replace(/\[PROD_FORMULA:(\{.*\})\]/, '')
    .replace(/\[RAW_MATERIAL\]/g, '')
    .trim();
}

export function composeComboDescription(
  items: ComboComponentItem[],
  note?: string,
  gifts?: ComboComponentItem[],
): string {
  const cleanItems = items.map((i) => ({
    id: i.id,
    name: i.name,
    qty: Math.max(1, Number(i.qty) || 1),
  }));
  const cleanGifts = (gifts || []).map((g) => ({
    id: g.id,
    name: g.name,
    qty: Math.max(1, Number(g.qty) || 1),
  }));
  const summary = cleanItems.map((i) => `${i.qty}x ${i.name}`).join(' + ');
  const giftsSummary =
    cleanGifts.length > 0
      ? ` + 🎁 ${cleanGifts.map((g) => `${g.qty > 1 ? `${g.qty}x ` : ''}${g.name}`).join(' + ')} GRATIS`
      : '';
  const baseText = [note?.trim(), summary ? `Incluye: ${summary}${giftsSummary}` : '']
    .filter(Boolean)
    .join(' · ');
  const giftsTag = cleanGifts.length > 0 ? ` [COMBO_GIFTS:${JSON.stringify(cleanGifts)}]` : '';
  return `${baseText} [COMBO_ITEMS:${JSON.stringify(cleanItems)}]${giftsTag}`.trim();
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
    const gifts = parseComboGifts(p.description, p.promo_gift_product_id, p.promo_gift_product_name);
    if (gifts.length > 0) {
      const giftsText = gifts
        .map((g) => `${g.qty > 1 ? `${g.qty}x ` : ''}${g.name}`)
        .join(' + ');
      return `${itemsText} + 🎁 ${giftsText} GRATIS`;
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

export async function recordComboPickupEntry(
  supabaseClient: any,
  params: {
    businessId: string;
    branchId?: string | null;
    branchName?: string;
    saleId?: string | null;
    userId?: string | null;
    sellerName?: string;
    customerName?: string;
    orderRef: string;
    product: PromoLikeProduct & { id: string };
    qty: number;
    lineTotal: number;
    channel: 'POS' | 'QR Mesa' | 'QR WhatsApp' | 'Envío';
    specs?: string | null;
    markDelivered?: boolean;
  }
): Promise<void> {
  if (!isComboProduct(params.product)) return;
  const detailSummary = getPromoDetailText(params.product) || params.product.name;
  const cleanSpecs = (params.specs || '').trim();
  const itemsSummary = [
    `${params.qty}x ${params.product.name} (${detailSummary})`,
    cleanSpecs ? `Esp.: ${cleanSpecs}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const sellerLabel = (params.sellerName || 'Caja').trim();
  const branchLabel = (params.branchName || 'Sucursal Principal').trim();
  const nowIso = new Date().toISOString();

  try {
    await supabaseClient.from('deliveries').insert({
      business_id: params.businessId,
      branch_id: params.branchId || null,
      sale_id: params.saleId || null,
      user_id: params.userId || null,
      delivery_number: `CMB-${params.orderRef}`,
      customer_name: (params.customerName || 'Consumidor Final').trim(),
      delivery_address: branchLabel,
      transport_type: 'COMBO_PICKUP',
      driver_name: sellerLabel,
      vehicle_plate: params.markDelivered ? sellerLabel : null,
      items_summary: itemsSummary,
      order_total: Number(Number(params.lineTotal || 0).toFixed(2)),
      payment_status: 'paid',
      status: params.markDelivered ? 'delivered' : 'pending',
      delivered_at: params.markDelivered ? nowIso : null,
      notes: JSON.stringify({
        combo_id: params.product.id,
        combo_name: params.product.name,
        qty: params.qty,
        branch_id: params.branchId || 'main',
        branch_name: branchLabel,
        seller_name: sellerLabel,
        channel: params.channel,
        specs: cleanSpecs || undefined,
      }),
    });
  } catch {}
}
