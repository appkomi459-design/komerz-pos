import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { getCatalogTheme } from '@/utils/catalogThemes';
import { PHONE_COUNTRIES, DIAL_CODES } from '@/utils/phoneCountries';
import { formatCurrency } from '@/utils/formatters';
import {
  ALL_VARIANT_GROUPS,
  parseProductVariants,
  getColorSwatchHex,
  formatSelectedVariantGroupsLabel,
} from '@/utils/clothingVariants';
import { ComboDetailsList } from '@/components/products/ComboDetailsList';
import { isRawMaterialProduct } from '@/utils/production';
import { isComboProduct } from '@/utils/promotions';
import {
  Store,
  Phone,
  MapPin,
  Search,
  CheckCircle2,
  Package,
  Share2,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  X,
  MessageCircle,
  ArrowRight,
  AlertCircle,
  Tag,
  Sparkles,
  ArrowDown,
  Flame,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
} from 'lucide-react';

interface BusinessData {
  id: string;
  name: string;
  slug: string | null;
  business_type: string;
  logo_url: string | null;
  cover_url: string | null;
  cover_images?: string[] | null;
  cover_interval_seconds?: number | null;
  catalog_theme?: string | null;
  catalog_headline?: string | null;
  country: string;
  city: string | null;
  address: string | null;
  phone: string | null;
  currency: string;
}

interface ProductItem {
  id: string;
  name: string;
  description?: string | null;
  sku: string | null;
  sale_price: number;
  stock: number;
  unit: string | null;
  image_url: string | null;
  category_id: string | null;
  category?: { name: string } | null;
  is_active: boolean;
  is_promo?: boolean;
  promo_price?: number | null;
  promo_label?: string | null;
  promo_type?: 'discount' | 'nxm' | 'gift' | 'combo' | null;
  promo_buy_qty?: number | null;
  promo_get_qty?: number | null;
  promo_gift_product_id?: string | null;
  promo_gift_product_name?: string | null;
}

const isProductPromo = (p: ProductItem): boolean => {
  if (!p.is_promo) return false;
  const t = p.promo_type || 'discount';
  if (t === 'combo') return true;
  if (t === 'nxm') return Boolean(p.promo_buy_qty && p.promo_get_qty && p.promo_buy_qty >= 2);
  if (t === 'gift') return Boolean(p.promo_buy_qty && p.promo_get_qty && p.promo_buy_qty >= 1);
  return Boolean(p.promo_price != null && Number(p.promo_price) > 0 && Number(p.promo_price) < Number(p.sale_price));
};

const getEffectiveUnitPrice = (p: ProductItem): number => {
  if (p.promo_type === 'combo' && p.promo_price != null && Number(p.promo_price) > 0) {
    return Number(p.promo_price);
  }
  return isProductPromo(p) && (p.promo_type || 'discount') === 'discount'
    ? Number(p.promo_price)
    : Number(p.sale_price);
};

const getItemSubtotal = (p: ProductItem, qty: number): number => {
  if (!isProductPromo(p)) return Number(p.sale_price) * qty;
  const t = p.promo_type || 'discount';
  if (t === 'discount') return Number(p.promo_price) * qty;
  if (t === 'nxm' && p.promo_buy_qty && p.promo_get_qty) {
    const groups = Math.floor(qty / p.promo_buy_qty);
    const rem = qty % p.promo_buy_qty;
    return (groups * p.promo_get_qty + rem) * Number(p.sale_price);
  }
  return Number(p.sale_price) * qty;
};

const getGiftCount = (p: ProductItem, qty: number): number => {
  if (!isProductPromo(p) || p.promo_type !== 'gift' || !p.promo_buy_qty || !p.promo_get_qty) return 0;
  return Math.floor(qty / p.promo_buy_qty) * p.promo_get_qty;
};

const getPromoDetailText = (p: ProductItem): string | null => {
  if (!isProductPromo(p)) return null;
  if (p.promo_type === 'combo') {
    return null;
  }
  if (p.promo_type === 'nxm' && p.promo_buy_qty && p.promo_get_qty) {
    return `Lleva ${p.promo_buy_qty}, paga ${p.promo_get_qty}`;
  }
  if (p.promo_type === 'gift' && p.promo_buy_qty && p.promo_get_qty) {
    return `Compra ${p.promo_buy_qty} → +${p.promo_get_qty} ${p.promo_gift_product_name || p.name} GRATIS`;
  }
  return null;
};

interface CategoryItem {
  id: string;
  name: string;
}

interface CartItem {
  cartKey: string;
  product: ProductItem;
  quantity: number;
  variantLabel?: string;
}

export const PublicCatalogPage: React.FC = () => {
  const { businessId, sellerId } = useParams<{ businessId: string; sellerId?: string }>();
  const [business, setBusiness] = useState<BusinessData | null>(null);
  const [sellerName, setSellerName] = useState<string | null>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Carrito de compras público
  const [cart, setCart] = useState<CartItem[]>([]);
  const [detailProduct, setDetailProduct] = useState<ProductItem | null>(null);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});

  const openProductDetail = (p: ProductItem) => {
    const parsed = parseProductVariants(p.description);
    const initial: Record<string, string> = {};
    for (const [k, vals] of Object.entries(parsed.groups)) {
      if (vals.length > 0) initial[k] = vals[0];
    }
    setSelectedVariants(initial);
    setDetailProduct(p);
  };
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedCountryCode, setSelectedCountryCode] = useState('BO');
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const countryDropdownRef = useRef<HTMLDivElement>(null);
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [nameError, setNameError] = useState(false);
  const [phoneError, setPhoneError] = useState(false);
  const [formAlert, setFormAlert] = useState<string | null>(null);
  const [sendingOrder, setSendingOrder] = useState(false);
  const [coverSlideIdx, setCoverSlideIdx] = useState(0);
  const coverTouchStartX = useRef<number | null>(null);

  const coverSlides = useMemo(() => {
    const arr = Array.isArray(business?.cover_images)
      ? business.cover_images.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      : [];
    if (arr.length > 0) return arr;
    return business?.cover_url ? [business.cover_url] : [];
  }, [business?.cover_images, business?.cover_url]);

  const coverIntervalMs = Math.max(
    2000,
    Math.min(60000, Number(business?.cover_interval_seconds || 7) * 1000)
  );

  useEffect(() => {
    setCoverSlideIdx(0);
  }, [business?.id, coverSlides.length]);

  useEffect(() => {
    if (coverSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setCoverSlideIdx((prev) => (prev + 1) % coverSlides.length);
    }, coverIntervalMs);
    return () => window.clearInterval(timer);
  }, [coverSlides.length, coverIntervalMs]);

  useEffect(() => {
    const fetchPublicData = async () => {
      if (!businessId) {
        setError('Enlace de catálogo no válido');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const { data: catalogData, error: rpcErr } = await supabase.rpc('get_public_catalog', {
          p_identifier: businessId,
        });

        if (rpcErr || !catalogData || !catalogData.business) {
          setError('Negocio no encontrado');
          setLoading(false);
          return;
        }

        const bizObj = catalogData.business as BusinessData;
        if (sellerId) {
          try {
            const { data: sellerInfo } = await supabase.rpc('get_public_seller_whatsapp', {
              p_business_id: bizObj.id,
              p_seller_id: sellerId,
            });
            const row = Array.isArray(sellerInfo) ? sellerInfo[0] : sellerInfo;
            if (row?.seller_name) setSellerName(row.seller_name);
            if (row?.whatsapp_phone) {
              bizObj.phone = row.whatsapp_phone;
            }
          } catch {}
        }

        setBusiness(bizObj);
        const bizCountry = (catalogData.business?.country || '').toUpperCase();
        if (bizCountry && DIAL_CODES[bizCountry]) {
          setSelectedCountryCode(bizCountry);
        }
        let loadedProducts = (catalogData.products || []) as ProductItem[];
        try {
          const { data: descRows } = await supabase
            .from('products')
            .select('id, description')
            .eq('business_id', bizObj.id)
            .eq('is_active', true);
          if (descRows && descRows.length > 0) {
            const descMap = new Map<string, string | null>(
              descRows.map((r: { id: string; description: string | null }) => [r.id, r.description])
            );
            loadedProducts = loadedProducts.map((p) => ({
              ...p,
              description: p.description ?? descMap.get(p.id) ?? null,
            }));
          }
        } catch {}

        setProducts(loadedProducts.filter((p) => !isRawMaterialProduct(p)));
        setCategories((catalogData.categories || []) as CategoryItem[]);
      } catch (err: any) {
        console.error('Error cargando catálogo público:', err);
        setError('Ocurrió un error al cargar la información del negocio.');
      } finally {
        setLoading(false);
      }
    };

    fetchPublicData();
  }, [businessId]);

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      search.trim() === '' ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()));
    const matchesCat =
      selectedCategory === 'all'
        ? true
        : selectedCategory === 'offers'
        ? isProductPromo(p)
        : p.category_id === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const formatMoney = (val: number) => {
    return formatCurrency(Number(val || 0), business?.currency || 'BOB');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: business?.name || 'Catálogo Digital',
        text: `Conoce el catálogo de precios y productos de ${business?.name}`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('¡Enlace del catálogo copiado al portapapeles!');
    }
  };

  const getCartQuantity = (productId: string) =>
    cart
      .filter((item) => item.product.id === productId)
      .reduce((acc, item) => acc + item.quantity, 0);

  const addToCart = (product: ProductItem, variantLabel?: string) => {
    if (Number(product.stock) <= 0) return;
    const cleanVariant = (variantLabel || '').trim();
    const cartKey = cleanVariant ? `${product.id}__${cleanVariant}` : product.id;
    setCart((prev) => {
      const totalForProduct = prev
        .filter((item) => item.product.id === product.id)
        .reduce((acc, item) => acc + item.quantity, 0);
      if (totalForProduct >= Number(product.stock)) return prev;
      const existing = prev.find((item) => item.cartKey === cartKey);
      if (existing) {
        return prev.map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { cartKey, product, quantity: 1, variantLabel: cleanVariant || undefined }];
    });
  };

  const handleCardAdd = (product: ProductItem) => {
    const parsed = parseProductVariants(product.description);
    const hasMultipleChoice = Object.values(parsed.groups).some((vals) => vals.length > 1);
    if (hasMultipleChoice) {
      openProductDetail(product);
      return;
    }
    const singleMap: Record<string, string> = {};
    for (const [k, vals] of Object.entries(parsed.groups)) {
      if (vals[0]) singleMap[k] = vals[0];
    }
    const autoVariant = formatSelectedVariantGroupsLabel(singleMap, parsed.model);
    addToCart(product, autoVariant);
  };

  const updateCartQty = (cartKeyOrProductId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.cartKey !== cartKeyOrProductId && item.product.id !== cartKeyOrProductId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (nextQty > Number(item.product.stock)) return item;
          return { ...item, quantity: nextQty };
        })
        .filter((item): item is CartItem => item !== null)
    );
  };

  const removeFromCart = (cartKeyOrProductId: string) => {
    setCart((prev) =>
      prev.filter((item) => item.cartKey !== cartKeyOrProductId && item.product.id !== cartKeyOrProductId)
    );
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cart.reduce(
    (acc, item) => acc + getItemSubtotal(item.product, item.quantity),
    0
  );

  const handleSendWhatsAppOrder = async () => {
    if (!business?.phone || cart.length === 0 || sendingOrder) return;

    const missingName = !customerName.trim();
    const missingPhone = !customerPhone.trim();

    if (missingName || missingPhone) {
      setNameError(missingName);
      setPhoneError(missingPhone);
      if (missingName && missingPhone) {
        setFormAlert('Por favor ingresa tu nombre completo y tu número de WhatsApp / celular para continuar.');
      } else if (missingName) {
        setFormAlert('Por favor ingresa tu nombre completo para continuar.');
      } else {
        setFormAlert('Por favor ingresa tu número de WhatsApp / celular para continuar.');
      }
      return;
    }

    setNameError(false);
    setPhoneError(false);
    setFormAlert(null);

    const cleanPhone = business.phone.replace(/[^0-9]/g, '');
    if (!cleanPhone) return;

    const orderNumber = `PED-${Date.now().toString().slice(-6)}`;
    const fullNote = [
      customerNote.trim(),
      customerEmail.trim() ? `Correo: ${customerEmail.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const rawPhone = customerPhone.trim();
    const selectedPhoneCountry =
      PHONE_COUNTRIES.find((c) => c.code === selectedCountryCode) || PHONE_COUNTRIES[0];
    const formattedCustomerPhone = rawPhone.startsWith('+')
      ? rawPhone
      : `${selectedPhoneCountry.dial} ${rawPhone}`;

    try {
      setSendingOrder(true);
      await supabase.from('catalog_orders').insert({
        business_id: business.id,
        seller_id: sellerId || 'owner',
        order_number: orderNumber,
        customer_name: customerName.trim(),
        customer_phone: formattedCustomerPhone,
        customer_note: fullNote || null,
        items: cart.map((item) => {
          const subtotal = getItemSubtotal(item.product, item.quantity);
          return {
            product_id: item.product.id,
            name: item.variantLabel ? `${item.product.name} (${item.variantLabel})` : item.product.name,
            price: Number((subtotal / Math.max(1, item.quantity)).toFixed(2)),
            quantity: item.quantity,
            image_url: item.product.image_url || null,
          };
        }),
        total: cartTotal,
        currency: business.currency || 'BOB',
        status: 'pending',
      });
    } catch (err) {
      console.error('Error al guardar pedido de catálogo:', err);
    } finally {
      setSendingOrder(false);
    }

    const lines = [
      `Hola *${business.name}*, quiero realizar el siguiente pedido:`,
      `*Pedido:* #${orderNumber}`,
      '',
      ...cart.map((item, idx) => {
        const sub = getItemSubtotal(item.product, item.quantity);
        const giftQty = getGiftCount(item.product, item.quantity);
        const giftText =
          giftQty > 0
            ? ` (+ 🎁 ${giftQty}x ${item.product.promo_gift_product_name || item.product.name} GRATIS)`
            : '';
        const variantTxt = item.variantLabel ? ` [${item.variantLabel}]` : '';
        return `${idx + 1}. *${item.product.name}*${variantTxt} x${item.quantity} = *${formatMoney(sub)}*${giftText}`;
      }),
      '',
      `*TOTAL: ${formatMoney(cartTotal)}*`,
      '',
      `Cliente: ${customerName.trim()}`,
      `Teléfono: ${formattedCustomerPhone}`,
    ];

    if (customerEmail.trim()) {
      lines.push(`Correo: ${customerEmail.trim()}`);
    }
    if (customerNote.trim()) {
      lines.push(`Nota / Dirección: ${customerNote.trim()}`);
    }

    const message = encodeURIComponent(lines.join('\n'));
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank', 'noopener,noreferrer');
    setCart([]);
    setIsCartOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-14 h-14 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-base font-black tracking-wider uppercase">Cargando Catálogo Digital...</h2>
        <p className="text-xs text-slate-400 mt-1">Komerz POS · Sistema de Ventas</p>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center text-white">
        <Store className="w-16 h-16 text-slate-600 mb-4" />
        <h1 className="text-xl font-black">Catálogo No Disponible</h1>
        <p className="text-sm text-slate-400 mt-2 max-w-sm">
          {error || 'No fue posible cargar el catálogo de este establecimiento.'}
        </p>
        <div className="mt-8 text-xs text-slate-500 font-bold">
          Emitido por Sistema Komerz POS
        </div>
      </div>
    );
  }

  const theme = getCatalogTheme(business.catalog_theme);
  const heroHeadline = business.catalog_headline?.trim() || theme.defaultHeadline;

  return (
    <div className={`min-h-screen flex flex-col antialiased transition-colors ${theme.pageBg}`}>
      {/* NAVBAR SUPERIOR LIMPIO (STICKY) */}
      <nav className={`sticky top-0 z-30 backdrop-blur-md ${theme.navBg}`}>
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 border border-black/10 shadow-xs flex items-center justify-center bg-slate-800">
              {business.logo_url ? (
                <img src={business.logo_url} alt={business.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-base font-black text-white">{business.name.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className={`text-sm sm:text-base font-black truncate leading-tight ${theme.navText}`}>
                {business.name}
              </h1>
              <p className={`text-[10px] font-bold uppercase tracking-wider truncate ${theme.navSubtext}`}>
                {business.city || business.business_type} · Tienda Online{sellerName ? ` · Vendedor: ${sellerName}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className={`relative px-3 py-2 rounded-xl text-white transition-all active:scale-95 shadow-sm flex items-center gap-1.5 font-black text-xs cursor-pointer ${theme.accentBg} ${theme.accentBgHover}`}
              title="Ver carrito"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Carrito</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white text-slate-900 text-[10px] font-black leading-none">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className={`p-2 rounded-xl border transition-all active:scale-95 cursor-pointer ${
                theme.isDark
                  ? 'bg-zinc-800 border-zinc-700 text-zinc-200 hover:bg-zinc-700'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
              title="Compartir catálogo"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>

      {/* HERO BANNER PRINCIPAL CON PORTADA ANIMADA DEL NEGOCIO */}
      <section
        className="relative w-full overflow-hidden group"
        onTouchStart={(e) => {
          coverTouchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (coverTouchStartX.current === null || coverSlides.length <= 1) return;
          const endX = e.changedTouches[0]?.clientX ?? coverTouchStartX.current;
          const diff = coverTouchStartX.current - endX;
          if (Math.abs(diff) > 40) {
            setCoverSlideIdx((prev) =>
              diff > 0
                ? (prev + 1) % coverSlides.length
                : (prev - 1 + coverSlides.length) % coverSlides.length
            );
          }
          coverTouchStartX.current = null;
        }}
      >
        <div className="relative w-full min-h-[270px] sm:min-h-[360px] lg:min-h-[410px] flex items-center py-8 sm:py-12">
          {coverSlides.length > 0 ? (
            <>
              {coverSlides.map((slideUrl, idx) => {
                const isActive = idx === coverSlideIdx % coverSlides.length;
                return (
                  <img
                    key={`${slideUrl}_${idx}`}
                    src={slideUrl}
                    alt={`${business.name} ${idx + 1}`}
                    className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ease-in-out ${
                      isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
                    }`}
                  />
                );
              })}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.28) 45%, rgba(0,0,0,0.04) 100%)',
                }}
              />
              {coverSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setCoverSlideIdx((prev) => (prev - 1 + coverSlides.length) % coverSlides.length)
                    }
                    className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/40 hover:bg-black/65 text-white items-center justify-center backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    aria-label="Portada anterior"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoverSlideIdx((prev) => (prev + 1) % coverSlides.length)}
                    className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/40 hover:bg-black/65 text-white items-center justify-center backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    aria-label="Siguiente portada"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-black/40 backdrop-blur-xs px-2.5 py-1.5 rounded-full">
                    {coverSlides.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCoverSlideIdx(idx)}
                        aria-label={`Ver portada ${idx + 1}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === coverSlideIdx % coverSlides.length
                            ? 'w-5 bg-white'
                            : 'w-2 bg-white/50 hover:bg-white/80'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div
                className="absolute inset-0"
                style={{ background: theme.previewGradient }}
              />
              <div
                className="absolute inset-0"
                style={{ background: theme.heroOverlay }}
              />
            </>
          )}

          <div className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8">
            <div className="max-w-xl space-y-3.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/30 backdrop-blur-xs border border-white/25 text-white text-[10px] sm:text-[11px] font-black uppercase tracking-wider">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                <span>Catálogo Oficial · {business.name}</span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-black text-white leading-[1.1] tracking-tight drop-shadow-md">
                {heroHeadline}
              </h2>

              <p className="text-xs sm:text-sm text-white/90 font-medium max-w-md drop-shadow-xs">
                {theme.defaultSubheadline}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href="#catalogo-productos"
                  className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg transition-all active:scale-95 ${theme.heroCta}`}
                >
                  <span>Ver Productos</span>
                  <ArrowDown className="w-3.5 h-3.5" />
                </a>

                {business.phone && (
                  <a
                    href={`https://wa.me/${business.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-black/30 hover:bg-black/45 backdrop-blur-xs border border-white/30 text-white font-black text-xs transition-all"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>

              {business.address && (
                <div className="flex items-center gap-1.5 text-[11px] text-white/85 font-medium pt-0.5 drop-shadow-xs">
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    {business.address}
                    {business.city ? `, ${business.city}` : ''}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CONTENIDO PRINCIPAL */}
      <main id="catalogo-productos" className="flex-1 max-w-5xl w-full mx-auto px-4 py-5">
        {/* BUSCADOR */}
        <div className="relative mb-5">
          <Search className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${theme.isDark ? 'text-zinc-400' : 'text-slate-400'}`} />
          <input
            type="text"
            placeholder="Buscar productos por nombre o código..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`w-full pl-11 pr-4 py-3 rounded-2xl text-sm font-semibold focus:outline-none transition-all border ${
              theme.isDark
                ? 'bg-[#1a1715] border-zinc-800 text-white placeholder-zinc-500 focus:border-amber-500'
                : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-500 shadow-xs'
            }`}
          />
        </div>

        {/* CATEGORÍAS Y OFERTAS */}
        {(categories.some((c) => products.some((p) => p.category_id === c.id)) || products.some(isProductPromo)) && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className={`text-xs font-black uppercase tracking-wider ${theme.navSubtext}`}>
                Categorías y Ofertas
              </h3>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3.5 py-2 rounded-2xl border text-xs font-black whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                  selectedCategory === 'all' ? theme.categoryActive : theme.categoryIdle
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Todos ({products.length})</span>
              </button>
              {products.some(isProductPromo) && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('offers')}
                  className={`px-3.5 py-2 rounded-2xl border text-xs font-black whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                    selectedCategory === 'offers'
                      ? 'bg-gradient-to-r from-orange-500 to-rose-600 text-white border-transparent shadow-md shadow-orange-500/25'
                      : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Ofertas ({products.filter(isProductPromo).length})</span>
                </button>
              )}
              {categories.map((c) => {
                const count = products.filter((p) => p.category_id === c.id).length;
                if (count === 0) return null;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCategory(c.id)}
                    className={`px-3.5 py-2 rounded-2xl border text-xs font-black whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                      selectedCategory === c.id ? theme.categoryActive : theme.categoryIdle
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5 opacity-80" />
                    <span>{c.name} ({count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SECCIÓN DE OFERTAS Y PROMOCIONES (Carrusel continuo hacia la izquierda) */}
        {products.some(isProductPromo) && !search.trim() && selectedCategory === 'all' && (() => {
          const promoProducts = products.filter(isProductPromo);
          const marqueeItems = promoProducts.length > 1 ? [...promoProducts, ...promoProducts] : promoProducts;
          const durationSec = Math.max(12, promoProducts.length * 5);

          return (
            <div className="mb-7">
              <style>{`
                @keyframes komerzPromoMarquee {
                  0% { transform: translateX(0); }
                  100% { transform: translateX(-50%); }
                }
                .komerz-promo-track {
                  display: flex;
                  width: max-content;
                  gap: 0.75rem;
                  animation: komerzPromoMarquee ${durationSec}s linear infinite;
                }
                .komerz-promo-wrap:hover .komerz-promo-track,
                .komerz-promo-wrap:active .komerz-promo-track {
                  animation-play-state: paused;
                }
              `}</style>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-orange-500 to-rose-600 text-white flex items-center justify-center shadow-sm">
                    <Flame className="w-4 h-4" />
                  </span>
                  <h3 className={`text-base sm:text-lg font-black tracking-tight ${theme.navText}`}>
                    Ofertas Especiales
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-500 text-[10px] font-black uppercase">
                  Promociones
                </span>
              </div>

              <div className="komerz-promo-wrap overflow-hidden pb-2">
                <div className={promoProducts.length > 1 ? 'komerz-promo-track' : 'flex gap-3 overflow-x-auto scrollbar-none'}>
                  {marqueeItems.map((p, idx) => {
                    const qtyInCart = getCartQuantity(p.id);
                    const stockAvailable = Number(p.stock);
                    const isOutOfStock = stockAvailable <= 0;
                    const isDiscount = (p.promo_type || 'discount') === 'discount';
                    const promoVal = getEffectiveUnitPrice(p);
                    const pct =
                      isDiscount && Number(p.sale_price) > 0
                        ? Math.round(((Number(p.sale_price) - promoVal) / Number(p.sale_price)) * 100)
                        : 0;
                    const detailText = getPromoDetailText(p);

                    return (
                      <div
                        key={`promo-${p.id}-${idx}`}
                        className={`w-40 sm:w-48 flex-shrink-0 border-2 border-orange-500/40 rounded-2xl p-2.5 flex flex-col justify-between gap-2 transition-all group ${theme.cardBg}`}
                      >
                        <div>
                          <div
                            onClick={() => openProductDetail(p)}
                            className="w-full aspect-square rounded-xl overflow-hidden relative mb-2 bg-slate-100 dark:bg-zinc-900 cursor-pointer"
                          >
                            {p.image_url ? (
                              <img src={p.image_url} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center"><Package className="w-7 h-7 opacity-30" /></div>
                            )}
                            <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-gradient-to-r from-orange-500 to-rose-600 text-white text-[9px] font-black uppercase shadow">
                              {p.promo_label || 'OFERTA'} {pct > 0 ? `-${pct}%` : ''}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openProductDetail(p);
                              }}
                              className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-white/95 hover:bg-emerald-600 text-slate-700 hover:text-white border border-slate-200 shadow-sm cursor-pointer transition-colors"
                              title="Ver detalles"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <h4 className={`font-bold text-xs line-clamp-2 leading-snug ${theme.cardTitle}`}>
                            {p.name}
                          </h4>
                          <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                            <span className={`text-sm font-black ${isDiscount ? 'text-orange-500' : theme.cardPrice}`}>
                              {formatMoney(promoVal)}
                            </span>
                            {isDiscount && (
                              <span className="text-[11px] line-through opacity-55">
                                {formatMoney(p.sale_price)}
                              </span>
                            )}
                          </div>
                          {detailText && (
                            <p className="text-[10px] font-bold text-orange-500 mt-0.5 leading-tight">
                              {detailText}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={isOutOfStock || qtyInCart >= stockAvailable}
                          onClick={() => handleCardAdd(p)}
                          className={`w-full py-1.5 px-2 rounded-xl text-[11px] font-black uppercase flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                            isOutOfStock
                              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              : 'bg-gradient-to-r from-orange-500 to-rose-600 hover:from-orange-400 hover:to-rose-500 text-white shadow-sm active:scale-95'
                          }`}
                        >
                          <ShoppingCart className="w-3 h-3" />
                          <span>{qtyInCart > 0 ? `En carrito (${qtyInCart})` : isOutOfStock ? 'Agotado' : 'Aprovechar'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* TÍTULO DE SECCIÓN PRODUCTOS */}
        <div className="flex items-center justify-between mb-3.5">
          <h3 className={`text-base sm:text-lg font-black tracking-tight ${theme.navText}`}>
            Productos disponibles
          </h3>
          <span className={`text-xs font-bold ${theme.navSubtext}`}>
            {filteredProducts.length} {filteredProducts.length === 1 ? 'artículo' : 'artículos'}
          </span>
        </div>

        {/* LISTADO DE PRODUCTOS (3 COLS CUADRADAS MÓVIL / 4 COLS PC) */}
        {filteredProducts.length === 0 ? (
          <div className={`py-20 text-center rounded-3xl border ${theme.cardBg}`}>
            <Package className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-bold">No se encontraron artículos</p>
            <p className={`text-xs mt-1 ${theme.navSubtext}`}>Prueba con otra palabra en el buscador</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
            {filteredProducts.map((p) => {
              const qtyInCart = getCartQuantity(p.id);
              const stockAvailable = Number(p.stock);
              const isOutOfStock = stockAvailable <= 0;

              return (
                <div
                  key={p.id}
                  className={`border rounded-xl sm:rounded-2xl p-1.5 sm:p-3 flex flex-col justify-between gap-1.5 sm:gap-2.5 transition-all group overflow-hidden min-w-0 ${theme.cardBg}`}
                >
                  <div className="min-w-0">
                    {/* FOTO (tocar para ver detalle completo sin recortes) */}
                    <div
                      onClick={() => openProductDetail(p)}
                      className={`w-full aspect-square rounded-lg sm:rounded-xl overflow-hidden flex items-center justify-center relative mb-1.5 sm:mb-2.5 border cursor-pointer ${
                        theme.isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-slate-100 border-slate-200/70'
                      }`}
                    >
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <Package className="w-8 h-8 opacity-30" />
                      )}

                      {/* Badge de stock */}
                      <span
                        className={`absolute bottom-1.5 right-1.5 text-[10px] font-black px-2 py-0.5 rounded-lg backdrop-blur-sm ${
                          !isOutOfStock
                            ? 'bg-slate-950/75 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-950/85 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {!isOutOfStock ? `${p.stock} disp.` : 'Agotado'}
                      </span>

                      {/* Cantidad en carrito */}
                      {qtyInCart > 0 && (
                        <span className={`absolute top-1.5 left-1.5 text-white text-[10px] font-black px-2 py-0.5 rounded-lg shadow flex items-center gap-1 ${theme.accentBg}`}>
                          <ShoppingCart className="w-3 h-3" />
                          <span>{qtyInCart}</span>
                        </span>
                      )}

                      {/* Badge de oferta */}
                      {isProductPromo(p) && (
                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-gradient-to-r from-orange-500 to-rose-600 text-white text-[9px] font-black uppercase shadow">
                          {p.promo_label || 'OFERTA'}
                        </span>
                      )}

                      {/* Botón ojito para ver detalles */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openProductDetail(p);
                        }}
                        className="absolute top-1.5 right-1.5 p-1 sm:p-1.5 rounded-full bg-white/95 hover:bg-emerald-600 text-slate-700 hover:text-white border border-slate-200 shadow-sm cursor-pointer transition-colors"
                        title="Ver detalles"
                      >
                        <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      </button>
                    </div>

                    {/* INFO */}
                    <h4
                      className={`font-bold text-[11px] sm:text-sm line-clamp-2 leading-snug break-words ${theme.cardTitle}`}
                      title={p.name}
                    >
                      {p.name}
                    </h4>
                    <div className="mt-1 flex items-baseline gap-1 sm:gap-1.5 flex-wrap">
                      {isProductPromo(p) && (p.promo_type || 'discount') === 'discount' ? (
                        <>
                          <span className="text-xs sm:text-base font-black text-orange-500 tracking-tight">
                            {formatMoney(getEffectiveUnitPrice(p))}
                          </span>
                          <span className="text-[10px] sm:text-[11px] line-through opacity-55">
                            {formatMoney(p.sale_price)}
                          </span>
                        </>
                      ) : (
                        <span className={`text-xs sm:text-base font-black tracking-tight block truncate ${theme.cardPrice}`}>
                          {formatMoney(p.sale_price)}
                        </span>
                      )}
                    </div>
                    {getPromoDetailText(p) && (
                      <p className="text-[10px] font-bold text-orange-500 mt-0.5 leading-tight">
                        {getPromoDetailText(p)}
                      </p>
                    )}
                    {(() => {
                      const pv = parseProductVariants(p.description);
                      const activeGroups = ALL_VARIANT_GROUPS.filter((g) => (pv.groups[g.key]?.length || 0) > 0);
                      if (activeGroups.length === 0) return null;
                      return (
                        <div className="mt-1 space-y-1">
                          {activeGroups.map((g) => {
                            const vals = pv.groups[g.key] || [];
                            if (g.isColorSwatch) {
                              return (
                                <div key={g.key} className="flex items-center gap-1 flex-wrap">
                                  {vals.slice(0, 5).map((col) => (
                                    <span
                                      key={col}
                                      title={col}
                                      className="w-3 h-3 rounded-full border border-slate-300 inline-block shrink-0"
                                      style={{ backgroundColor: getColorSwatchHex(col) }}
                                    />
                                  ))}
                                  {vals.length > 5 && (
                                    <span className="text-[9px] font-bold opacity-70">+{vals.length - 5}</span>
                                  )}
                                </div>
                              );
                            }
                            return (
                              <p key={g.key} className="text-[9px] font-bold opacity-75 truncate">
                                {g.cardLabel}: {vals.join(' · ')}
                              </p>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>

                  {/* CONTROLES DE CARRITO */}
                  <div className={`pt-1.5 sm:pt-2 border-t min-w-0 ${theme.isDark ? 'border-zinc-800' : 'border-slate-100'}`}>
                    {qtyInCart === 0 ? (
                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => handleCardAdd(p)}
                        className={`w-full py-1.5 sm:py-2 px-1.5 sm:px-2 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-tight flex items-center justify-center gap-1 sm:gap-1.5 transition-all overflow-hidden ${
                          isOutOfStock
                            ? theme.isDark
                              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : `${theme.accentBg} ${theme.accentBgHover} text-white shadow-sm active:scale-95 cursor-pointer`
                        }`}
                      >
                        <ShoppingCart className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">{isOutOfStock ? 'Agotado' : 'Agregar'}</span>
                      </button>
                    ) : (
                      <div
                        className={`w-full flex items-center justify-between gap-1 rounded-xl p-1 border ${
                          theme.isDark
                            ? 'bg-zinc-900 border-zinc-700'
                            : 'bg-slate-100 border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => updateCartQty(p.id, -1)}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer active:scale-95 flex-shrink-0 ${
                            theme.isDark
                              ? 'bg-zinc-800 hover:bg-zinc-700 text-white'
                              : 'bg-white hover:bg-slate-200 text-slate-800 shadow-xs'
                          }`}
                          title="Quitar uno"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className={`text-xs font-black truncate px-1 ${theme.cardTitle}`}>
                          {qtyInCart}
                        </span>
                        <button
                          type="button"
                          disabled={qtyInCart >= stockAvailable}
                          onClick={() => updateCartQty(p.id, 1)}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors flex-shrink-0 ${
                            qtyInCart >= stockAvailable
                              ? 'bg-slate-300/40 text-slate-400 cursor-not-allowed'
                              : `${theme.accentBg} ${theme.accentBgHover} text-white cursor-pointer active:scale-95`
                          }`}
                          title="Agregar uno más"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* FOOTER PÚBLICO */}
      <footer
        className={`mt-auto border-t py-6 text-center text-xs ${
          theme.isDark ? 'border-zinc-900 bg-[#0c0a09] text-zinc-500' : 'border-slate-200 bg-white text-slate-500'
        } ${cartCount > 0 ? 'pb-28' : ''}`}
      >
        <p className="font-bold">
          {business.name} · Catálogo Digital Oficial
        </p>
        <p className="text-[11px] text-slate-600 mt-1">
          Desarrollado y certificado por <strong className="text-emerald-500">Komerz POS</strong>
        </p>
      </footer>

      {/* BARRA FLOTANTE DEL CARRITO (ESTILO DOCK MODERNO) */}
      {cartCount > 0 && (
        <div className="fixed bottom-3 left-0 right-0 z-40 px-3 sm:px-4 pointer-events-none">
          <div className="max-w-3xl mx-auto pointer-events-auto">
            <div className="p-2 sm:p-2.5 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-emerald-500/40 shadow-[0_12px_40px_rgba(0,0,0,0.65)] flex items-center justify-between gap-3">
              {/* Izquierda: Miniaturas + Resumen */}
              <div className="flex items-center gap-2.5 min-w-0 pl-1">
                <div className="flex -space-x-2 flex-shrink-0">
                  {cart.slice(0, 3).map((item) => (
                    <div
                      key={item.product.id}
                      className="w-9 h-9 rounded-xl bg-slate-800 border-2 border-slate-900 overflow-hidden flex items-center justify-center shadow-sm"
                    >
                      {item.product.image_url ? (
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  ))}
                  {cart.length > 3 && (
                    <div className="w-9 h-9 rounded-xl bg-emerald-600/20 border-2 border-slate-900 flex items-center justify-center text-[10px] font-black text-emerald-400">
                      +{cart.length - 3}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[10px] font-black">
                      {cartCount} {cartCount === 1 ? 'ítem' : 'ítems'}
                    </span>
                    <span className="text-sm sm:text-base font-black font-mono text-white">
                      {formatMoney(cartTotal)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate hidden sm:block">
                    {cart.map((c) => `${c.quantity}x ${c.product.name}`).join(' · ')}
                  </p>
                </div>
              </div>

              {/* Derecha: Botón Ver Pedido */}
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="flex-shrink-0 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 transition-all active:scale-95 cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Ver Pedido</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL / DRAWER DEL CARRITO */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-lg bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Cabecera del modal */}
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-black text-white">Tu Pedido</h2>
                  <p className="text-[11px] text-slate-400 font-medium">
                    {business.name} · {cartCount} {cartCount === 1 ? 'artículo' : 'artículos'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Lista de productos en el carrito */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {cart.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-bold text-slate-300">Tu carrito está vacío</p>
                  <p className="text-xs mt-1">
                    Agrega productos del catálogo para armar tu pedido
                  </p>
                </div>
              ) : (
                <>
                  {cart.map((item) => (
                    <div
                      key={item.cartKey}
                      className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3 flex items-center gap-3"
                    >
                      <div className="w-12 h-12 rounded-xl bg-slate-800 flex-shrink-0 overflow-hidden flex items-center justify-center">
                        {item.product.image_url ? (
                          <img
                            src={item.product.image_url}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package className="w-5 h-5 text-slate-500" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {item.product.name}
                        </p>
                        {item.variantLabel && (
                          <p className="text-[10px] text-sky-300 font-bold truncate">
                            {item.variantLabel}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-400 font-mono">
                          {formatMoney(getEffectiveUnitPrice(item.product))} c/u
                        </p>
                        <p className="text-xs font-black text-emerald-400 font-mono mt-0.5">
                          Subtotal: {formatMoney(getItemSubtotal(item.product, item.quantity))}
                        </p>
                        {getGiftCount(item.product, item.quantity) > 0 && (
                          <p className="text-[10px] font-black text-orange-400 mt-0.5">
                            🎁 +{getGiftCount(item.product, item.quantity)}x {item.product.promo_gift_product_name || item.product.name} GRATIS
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.cartKey, -1)}
                          className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-black text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= Number(item.product.stock)}
                          onClick={() => updateCartQty(item.cartKey, 1)}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                            item.quantity >= Number(item.product.stock)
                              ? 'bg-slate-800/40 text-slate-600 cursor-not-allowed'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.cartKey)}
                          className="w-7 h-7 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 flex items-center justify-center ml-1 cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Datos del cliente */}
                  <div className="pt-3 border-t border-slate-800 space-y-2.5">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Tus datos para el pedido
                    </p>
                    <div>
                      <input
                        type="text"
                        placeholder="Tu nombre completo *"
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (nameError && e.target.value.trim()) setNameError(false);
                          if (formAlert && e.target.value.trim() && customerPhone.trim()) setFormAlert(null);
                        }}
                        className={`w-full px-3.5 py-2.5 bg-slate-950 border rounded-xl text-xs font-semibold text-white placeholder-slate-500 focus:outline-none ${
                          nameError
                            ? 'border-rose-500 focus:border-rose-500'
                            : 'border-slate-800 focus:border-emerald-500'
                        }`}
                      />
                      {nameError && (
                        <p className="text-[11px] font-bold text-rose-400 mt-1">
                          Ingresa tu nombre completo
                        </p>
                      )}
                    </div>
                    <div ref={countryDropdownRef} className="relative">
                      {(() => {
                        const activeCountry =
                          PHONE_COUNTRIES.find((c) => c.code === selectedCountryCode) ||
                          PHONE_COUNTRIES[0];
                        const filteredCountries = PHONE_COUNTRIES.filter(
                          (c) =>
                            c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
                            c.dial.includes(countrySearch) ||
                            c.code.toLowerCase().includes(countrySearch.toLowerCase())
                        );
                        return (
                          <>
                            <div
                              className={`flex items-center bg-slate-950 border rounded-xl overflow-hidden ${
                                phoneError
                                  ? 'border-rose-500'
                                  : 'border-slate-800 focus-within:border-emerald-500'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setIsCountryOpen((prev) => !prev)}
                                className="flex items-center gap-1.5 px-3 py-2.5 bg-slate-900/90 hover:bg-slate-800 border-r border-slate-800 text-xs font-bold text-white flex-shrink-0 cursor-pointer transition-colors"
                              >
                                <img
                                  src={`https://flagcdn.com/w40/${activeCountry.code.toLowerCase()}.png`}
                                  alt={activeCountry.name}
                                  className="w-5 h-3.5 object-cover rounded-[2px]"
                                />
                                <span className="font-mono text-emerald-400">{activeCountry.dial}</span>
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                              </button>
                              <input
                                type="tel"
                                placeholder="Tu número de WhatsApp / Celular *"
                                value={customerPhone}
                                onChange={(e) => {
                                  setCustomerPhone(e.target.value);
                                  if (phoneError && e.target.value.trim()) setPhoneError(false);
                                  if (formAlert && customerName.trim() && e.target.value.trim()) {
                                    setFormAlert(null);
                                  }
                                }}
                                className="w-full px-3 py-2.5 bg-transparent text-xs font-semibold text-white placeholder-slate-500 focus:outline-none"
                              />
                            </div>

                            {isCountryOpen && (
                              <div className="absolute left-0 right-0 mt-1.5 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl z-30 overflow-hidden">
                                <div className="p-2 border-b border-slate-800">
                                  <input
                                    type="text"
                                    placeholder="Buscar país o código (+591)..."
                                    value={countrySearch}
                                    onChange={(e) => setCountrySearch(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                                <div className="max-h-44 overflow-y-auto divide-y divide-slate-800/60">
                                  {filteredCountries.map((c) => (
                                    <button
                                      key={c.code}
                                      type="button"
                                      onClick={() => {
                                        setSelectedCountryCode(c.code);
                                        setIsCountryOpen(false);
                                        setCountrySearch('');
                                      }}
                                      className={`w-full px-3 py-2 flex items-center justify-between text-xs hover:bg-slate-800 transition-colors cursor-pointer ${
                                        c.code === activeCountry.code
                                          ? 'bg-emerald-500/15 text-emerald-300 font-black'
                                          : 'text-slate-200 font-semibold'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2 truncate">
                                        <img
                                          src={`https://flagcdn.com/w40/${c.code.toLowerCase()}.png`}
                                          alt={c.name}
                                          className="w-5 h-3.5 object-cover rounded-[2px] flex-shrink-0"
                                        />
                                        <span className="truncate">{c.name}</span>
                                      </span>
                                      <span className="font-mono text-emerald-400 ml-2 flex-shrink-0">
                                        {c.dial}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}
                      {phoneError && (
                        <p className="text-[11px] font-bold text-rose-400 mt-1">
                          Ingresa tu número de WhatsApp / celular
                        </p>
                      )}
                    </div>
                    <input
                      type="email"
                      placeholder="Tu correo electrónico (opcional)"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    <input
                      type="text"
                      placeholder="Dirección o nota del pedido (opcional)"
                      value={customerNote}
                      onChange={(e) => setCustomerNote(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Footer del modal con Total y Botón WhatsApp */}
            {cart.length > 0 && (
              <div className="p-5 border-t border-slate-800 bg-slate-950/90 space-y-3">
                {formAlert && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                    <span>{formAlert}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                    Total del Pedido
                  </span>
                  <span className="text-2xl font-black text-emerald-400 font-mono">
                    {formatMoney(cartTotal)}
                  </span>
                </div>

                {business.phone ? (
                  <button
                    type="button"
                    disabled={sendingOrder}
                    onClick={handleSendWhatsAppOrder}
                    className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 disabled:opacity-60 text-white font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition-all active:scale-95 cursor-pointer"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>{sendingOrder ? 'Registrando pedido...' : 'Enviar Pedido por WhatsApp'}</span>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold text-center">
                    Este negocio aún no configuró su número de WhatsApp en Configuración.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL DE DETALLE DEL PRODUCTO (IMAGEN COMPLETA SIN RECORTES) */}
      {detailProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
          onClick={() => setDetailProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white text-slate-900 border border-slate-200 overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
          >
            <div className="min-h-[200px] max-h-[52vh] bg-slate-50 relative flex items-center justify-center p-3 border-b border-slate-100 shrink-0">
              {detailProduct.image_url ? (
                <img
                  src={detailProduct.image_url}
                  alt={detailProduct.name}
                  className="max-h-[46vh] w-auto max-w-full object-contain rounded-xl"
                />
              ) : (
                <Package className="w-16 h-16 text-slate-300" />
              )}
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-white/95 text-slate-700 hover:bg-rose-500 hover:text-white shadow-sm cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xl font-black text-slate-900">{detailProduct.name}</h3>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                    {Number(detailProduct.stock) > 0
                      ? `Disponible: ${detailProduct.stock} ${detailProduct.unit || 'unid.'}`
                      : 'Agotado'}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-2xl font-black text-emerald-600 block">
                    {formatMoney(getEffectiveUnitPrice(detailProduct))}
                  </span>
                  {isProductPromo(detailProduct) && getEffectiveUnitPrice(detailProduct) < Number(detailProduct.sale_price) && (
                    <span className="text-xs text-slate-400 line-through">
                      {formatMoney(detailProduct.sale_price)}
                    </span>
                  )}
                </div>
              </div>

              {detailProduct.unit && (
                <p className="text-xs text-slate-500 font-semibold">
                  Presentación: {detailProduct.unit}
                </p>
              )}

              {(() => {
                if (isComboProduct(detailProduct)) {
                  return <ComboDetailsList product={detailProduct} allProducts={products} />;
                }
                const pv = parseProductVariants(detailProduct.description);
                const activeGroups = ALL_VARIANT_GROUPS.filter((g) => (pv.groups[g.key]?.length || 0) > 0);
                return (
                  <div className="space-y-3">
                    {pv.model && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200 text-purple-800 text-xs font-bold">
                        Modelo / Diseño: {pv.model}
                      </div>
                    )}
                    {pv.cleanDescription && (
                      <p className="text-xs text-slate-600 leading-relaxed">{pv.cleanDescription}</p>
                    )}
                    {activeGroups.map((g) => {
                      const vals = pv.groups[g.key] || [];
                      return (
                        <div key={g.key}>
                          <span className="block text-[11px] font-black uppercase text-slate-500 mb-1.5">
                            {g.customerLabel}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {vals.map((val) => {
                              const active = (selectedVariants[g.key] || vals[0]) === val;
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => setSelectedVariants((prev) => ({ ...prev, [g.key]: val }))}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-1.5 cursor-pointer transition-all ${
                                    active
                                      ? g.activeBtnClass
                                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                                  }`}
                                >
                                  {g.isColorSwatch && (
                                    <span
                                      className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                                      style={{ backgroundColor: getColorSwatchHex(val) }}
                                    />
                                  )}
                                  {val}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <button
                type="button"
                disabled={Number(detailProduct.stock) <= 0}
                onClick={() => {
                  const pv = parseProductVariants(detailProduct.description);
                  const chosenMap: Record<string, string> = {};
                  for (const [k, vals] of Object.entries(pv.groups)) {
                    if (vals.length > 0) chosenMap[k] = selectedVariants[k] || vals[0];
                  }
                  const chosen = formatSelectedVariantGroupsLabel(chosenMap, pv.model);
                  addToCart(detailProduct, chosen);
                  setDetailProduct(null);
                }}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                {Number(detailProduct.stock) > 0 ? 'Agregar al Pedido' : 'Sin Stock'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
