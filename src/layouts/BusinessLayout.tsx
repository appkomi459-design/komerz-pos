import React, { useState, useMemo, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Tags,
  Boxes,
  Receipt,
  Users,
  Truck,
  ShoppingBag,
  Wallet,
  TrendingDown,
  TrendingUp,
  BarChart3,
  UserCheck,
  Building2,
  Settings,
  CreditCard,
  ChevronDown,
  Menu,
  X,
  Moon,
  Sun,
  LogOut,
  Store,
  PlusCircle,
  Shield,
  ChevronsLeft,
  ChevronsRight,
  MapPin,
  QrCode,
  Trash2,
  MessageSquare,
  MessageCircle,
  Crown,
  Clock,
  AlertTriangle,
  Globe,
  Flame,
  Lock,
  PlayCircle,
  FileText,
  BookOpen,
  UtensilsCrossed,
  CakeSlice,
  Scale,
  PackageCheck,
  ClipboardList,
  Palette,
  Factory,
  FlaskConical,
} from 'lucide-react';
import { getSpecializedModulesForBusiness } from '@/utils/businessUnits';
import { resolveMemberPermissions } from '@/utils/memberPermissions';
import { appNotify } from '@/utils/appNotify';
import { initNotificationAudioUnlock, playOrderNotificationSound } from '@/utils/notificationSound';
import { isSecondaryBranchSession } from '@/utils/branchStock';
import { getSavedThemeId, resolvePanelTheme, type FestiveThemeId } from '@/utils/panelThemes';
import { ThemeAnimationsOverlay } from '@/components/common/ThemeAnimationsOverlay';
import { useAuth } from '@/contexts/AuthContext';
import { useBusiness } from '@/contexts/BusinessContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/Badge';
import { NotificationsBell } from '@/components/common/NotificationsBell';
import { SupportContactButton } from '@/components/common/SupportContactButton';
import { TrialExpiredModal } from '@/components/subscription/TrialExpiredModal';

export const BusinessLayout: React.FC = () => {
  const { user, profile, isSuperAdmin, signOut } = useAuth();
  const {
    activeBusiness,
    activeMembership,
    businesses,
    currentRole,
    mainBranch,
    subscription,
    setActiveBusinessId,
  } = useBusiness();
  const { theme, toggleTheme } = useTheme();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [businessMenuOpen, setBusinessMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    sales_clients: false,
    purchases_catalog: false,
    production_group: false,
    reports_team: false,
    settings_group: false,
  });
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [trialModalDismissed, setTrialModalDismissed] = useState(false);

  // Calcular plan actual, días restantes y si venció la prueba gratis de 7 días
  const planStatus = useMemo(() => {
    const planCode = subscription?.plan?.code || 'free';
    const isTrial = planCode === 'free' || subscription?.status === 'trialing';
    const planName =
      planCode === 'pro'
        ? 'Profesional'
        : planCode === 'enterprise'
        ? 'Empresarial'
        : subscription?.plan?.name || 'Gratis';

    let endMs: number | null = null;
    if (subscription?.current_period_end) {
      endMs = new Date(subscription.current_period_end).getTime();
    } else if (isTrial && (subscription?.created_at || activeBusiness?.created_at)) {
      const base = new Date(subscription?.created_at || activeBusiness!.created_at);
      base.setDate(base.getDate() + 7);
      endMs = base.getTime();
    }

    const nowMs = Date.now();
    const diffMs = endMs !== null ? endMs - nowMs : 7 * 24 * 60 * 60 * 1000;
    const isExpired = endMs !== null ? diffMs <= 0 : false;
    const daysRemaining = isExpired ? 0 : Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

    return {
      planCode,
      planName,
      isTrial,
      daysRemaining,
      isExpired,
    };
  }, [subscription, activeBusiness]);

  const canManageBilling = currentRole === 'owner' || currentRole === 'admin';
  const onAllowedWhileExpired =
    location.pathname.startsWith('/app/subscription') ||
    location.pathname.startsWith('/app/komerz-web') ||
    location.pathname.startsWith('/app/suggestions') ||
    location.pathname.startsWith('/app/tutorials');
  const isBlockedByExpiration = !isSuperAdmin && planStatus.isExpired && !onAllowedWhileExpired;

  // Abrir notificación automáticamente cada vez que intente usar una función con el plan vencido
  useEffect(() => {
    if (isBlockedByExpiration && canManageBilling && !trialModalDismissed) {
      setTrialModalOpen(true);
    }
  }, [isBlockedByExpiration, canManageBilling, trialModalDismissed]);

  useEffect(() => {
    if (isBlockedByExpiration) {
      setTrialModalDismissed(false);
    }
  }, [location.pathname, isBlockedByExpiration]);

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [pendingClientOrdersCount, setPendingClientOrdersCount] = useState(0);
  const [pendingKitchenCount, setPendingKitchenCount] = useState(0);
  const [stockAlertCount, setStockAlertCount] = useState(0);
  const [assignedBranchName, setAssignedBranchName] = useState<string>('');
  const [activeThemeId, setActiveThemeId] = useState<FestiveThemeId>(() => getSavedThemeId(activeBusiness?.id));
  const prevWhatsappCountRef = useRef<number | null>(null);
  const prevClientCountRef = useRef<number | null>(null);
  const prevKitchenStatusMapRef = useRef<Record<string, string> | null>(null);
  const prevStockAlertRef = useRef<number | null>(null);
  const isSecondaryBranch = isSecondaryBranchSession(currentRole, activeMembership?.branch_id, mainBranch?.id);

  useEffect(() => {
    setActiveThemeId(getSavedThemeId(activeBusiness?.id));
    const onThemeChanged = () => setActiveThemeId(getSavedThemeId(activeBusiness?.id));
    window.addEventListener('komerz-theme-changed', onThemeChanged);
    return () => window.removeEventListener('komerz-theme-changed', onThemeChanged);
  }, [activeBusiness?.id]);

  const panelTheme = useMemo(
    () => resolvePanelTheme(activeBusiness?.business_type, activeThemeId),
    [activeBusiness?.business_type, activeThemeId]
  );

  useEffect(() => {
    if (!activeMembership?.branch_id || activeMembership.branch_id === mainBranch?.id) {
      setAssignedBranchName('');
      return;
    }
    supabase
      .from('branches')
      .select('name')
      .eq('id', activeMembership.branch_id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.name) setAssignedBranchName(data.name);
      });
  }, [activeMembership?.branch_id, mainBranch?.id]);

  useEffect(() => {
    return initNotificationAudioUnlock();
  }, []);

  useEffect(() => {
    if (!activeBusiness?.id) return;
    let active = true;
    prevWhatsappCountRef.current = null;
    prevClientCountRef.current = null;
    prevKitchenStatusMapRef.current = null;
    prevStockAlertRef.current = null;

    const loadPendingOrders = async () => {
      try {
        const waQuery = supabase
          .from('catalog_orders')
          .select('*', { count: 'exact', head: true })
          .eq('business_id', activeBusiness.id)
          .eq('status', 'pending');
        const clientQuery = supabase
          .from('client_screen_orders')
          .select('*', { count: 'exact', head: true })
          .eq('business_id', activeBusiness.id)
          .in('status', ['pending', 'loaded']);

        if (currentRole === 'cashier' && user?.id) {
          waQuery.eq('seller_id', user.id);
          clientQuery.eq('seller_id', user.id);
        }

        const [{ count: waCount }, { count: clientCount }, { data: prodRows }, { data: bsRows }, { data: kdsRows }] = await Promise.all([
          waQuery,
          clientQuery,
          supabase
            .from('products')
            .select('id, stock, min_stock, expiration_date, branch_id')
            .eq('business_id', activeBusiness.id)
            .eq('is_active', true),
          isSecondaryBranch && activeMembership?.branch_id
            ? supabase
                .from('branch_stocks')
                .select('product_id, stock, min_stock, expiration_date')
                .eq('business_id', activeBusiness.id)
                .eq('branch_id', activeMembership.branch_id)
            : Promise.resolve({ data: [] as Array<{ product_id: string; stock: number; min_stock: number; expiration_date?: string | null }> }),
          supabase
            .from('kitchen_orders')
            .select('id, order_number, status')
            .eq('business_id', activeBusiness.id)
            .neq('status', 'delivered'),
        ]);

        if (!active) return;

        if (typeof waCount === 'number') {
          if (prevWhatsappCountRef.current !== null && waCount > prevWhatsappCountRef.current) {
            playOrderNotificationSound('whatsapp');
            appNotify('Nuevo pedido recibido por WhatsApp', 'info', 'Pedidos WhatsApp');
          }
          prevWhatsappCountRef.current = waCount;
          setPendingOrdersCount(waCount);
        }

        if (typeof clientCount === 'number') {
          if (prevClientCountRef.current !== null && clientCount > prevClientCountRef.current) {
            playOrderNotificationSound('store');
            appNotify('Nueva orden recibida en tienda / mesa', 'info', 'Órdenes');
          }
          prevClientCountRef.current = clientCount;
          setPendingClientOrdersCount(clientCount);
        }

        if (Array.isArray(kdsRows)) {
          const nextMap: Record<string, string> = {};
          let activeKdsCount = 0;
          for (const row of kdsRows as Array<{ id: string; order_number: string; status: string }>) {
            nextMap[row.id] = row.status;
            if (row.status === 'pending' || row.status === 'preparing') activeKdsCount += 1;
            if (prevKitchenStatusMapRef.current !== null) {
              const prevStatus = prevKitchenStatusMapRef.current[row.id];
              if (!prevStatus && row.status === 'pending') {
                playOrderNotificationSound('store');
                appNotify(`Nueva comanda ${row.order_number} recibida en Cocina`, 'info', 'Cocina');
              } else if (prevStatus && prevStatus !== row.status) {
                if (row.status === 'preparing') {
                  playOrderNotificationSound('store');
                  appNotify(`Orden ${row.order_number} pasó a En Preparación`, 'info', 'Cocina');
                } else if (row.status === 'ready') {
                  playOrderNotificationSound('store');
                  appNotify(`¡Orden ${row.order_number} está LISTO para entregar y cobrar!`, 'success', 'Cocina Listo');
                }
              }
            }
          }
          prevKitchenStatusMapRef.current = nextMap;
          setPendingKitchenCount(activeKdsCount);
        }

        if (Array.isArray(prodRows)) {
          const now = new Date();
          const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          let alertTotal = 0;

          if (isSecondaryBranch && activeMembership?.branch_id) {
            const bsList = Array.isArray(bsRows) ? bsRows : [];
            for (const b of bsList) {
              const isLow = Number(b.stock ?? 0) <= Number(b.min_stock ?? 5);
              let isExpiring = false;
              if (b.expiration_date) {
                const parts = String(b.expiration_date).slice(0, 10).split('-').map(Number);
                if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
                  const expDate = new Date(parts[0], parts[1] - 1, parts[2]);
                  const diffDays = Math.round((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                  if (diffDays <= 15) isExpiring = true;
                }
              }
              if (isLow || isExpiring) alertTotal += 1;
            }
          } else {
            for (const p of prodRows) {
              if (p.branch_id && mainBranch?.id && p.branch_id !== mainBranch.id) continue;
              const isLow = Number(p.stock ?? 0) <= Number(p.min_stock ?? 5);
              let isExpiring = false;
              if (p.expiration_date) {
                const parts = String(p.expiration_date).slice(0, 10).split('-').map(Number);
                if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
                  const expDate = new Date(parts[0], parts[1] - 1, parts[2]);
                  const diffDays = Math.round((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                  if (diffDays <= 15) isExpiring = true;
                }
              }
              if (isLow || isExpiring) alertTotal += 1;
            }
          }

          if (prevStockAlertRef.current !== null && alertTotal > prevStockAlertRef.current) {
            playOrderNotificationSound('store');
            appNotify('Tienes productos con stock bajo o próximos a vencer', 'warning', 'Alerta de Stock');
          }
          prevStockAlertRef.current = alertTotal;
          setStockAlertCount(alertTotal);
        }
      } catch {
        // Silencioso si alguna tabla aún no existe
      }
    };

    loadPendingOrders();

    const ch = supabase
      .channel(`layout_orders_${activeBusiness.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'catalog_orders',
          filter: `business_id=eq.${activeBusiness.id}`,
        },
        () => {
          loadPendingOrders();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'client_screen_orders',
          filter: `business_id=eq.${activeBusiness.id}`,
        },
        () => {
          loadPendingOrders();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'products',
          filter: `business_id=eq.${activeBusiness.id}`,
        },
        () => {
          loadPendingOrders();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'kitchen_orders',
          filter: `business_id=eq.${activeBusiness.id}`,
        },
        () => {
          loadPendingOrders();
        }
      )
      .subscribe();

    const pollTimer = setInterval(loadPendingOrders, 5000);

    return () => {
      active = false;
      clearInterval(pollTimer);
      supabase.removeChannel(ch);
    };
  }, [activeBusiness?.id, isSecondaryBranch, activeMembership?.branch_id, mainBranch?.id]);

  const memberPerms = useMemo(
    () => resolveMemberPermissions(activeMembership, currentRole),
    [activeMembership, currentRole]
  );

  // Redirección automática por área para evitar acceso directo por URL
  useEffect(() => {
    if (currentRole !== 'cashier') return;
    const p = location.pathname;
    const isProductionRoute =
      p.startsWith('/app/raw-materials') ||
      p.startsWith('/app/formulas') ||
      p.startsWith('/app/production');

    if (!memberPerms.canAccessSales && memberPerms.canAccessProduction) {
      if (!isProductionRoute && !p.startsWith('/app/themes')) {
        navigate('/app/production', { replace: true });
      }
      return;
    }

    if (isProductionRoute && !memberPerms.canAccessProduction) {
      navigate('/app/pos', { replace: true });
      return;
    }

    if (p.startsWith('/app/cash') && !memberPerms.canAccessCash) {
      navigate('/app/pos', { replace: true });
    }
  }, [currentRole, location.pathname, memberPerms, navigate]);

  const navSections = useMemo(() => {
    const canUseCash = isSuperAdmin || memberPerms.canAccessCash;

    // Si el usuario es personal operativo (Vendedor o Producción), mostrar únicamente sus áreas permitidas
    if (currentRole === 'cashier') {
      const spec = getSpecializedModulesForBusiness(activeBusiness?.business_type);

      // Personal exclusivo de Producción (sin acceso a Ventas ni Caja)
      if (!memberPerms.canAccessSales && memberPerms.canAccessProduction) {
        return [
          {
            title: t('nav.production_section', 'PRODUCCIÓN Y FÓRMULAS'),
            items: [
              { name: t('nav.production_raw_materials', 'Materia Prima'), path: '/app/raw-materials', icon: Boxes, activeGradient: 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-600/30 text-white' },
              { name: t('nav.production_formulas', 'Fórmulas / Recetas'), path: '/app/formulas', icon: FlaskConical, activeGradient: 'bg-gradient-to-r from-violet-500 to-indigo-600 shadow-violet-600/30 text-white' },
              { name: t('nav.production_runs', 'Producción'), path: '/app/production', icon: Factory, activeGradient: 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-600/30 text-white' },
              { name: t('nav.themes', 'Temáticas'), path: '/app/themes', icon: Palette, activeGradient: 'bg-gradient-to-r from-fuchsia-500 to-indigo-600 shadow-fuchsia-600/30 text-white' },
            ],
          },
        ];
      }

      return [
        {
          title: t('nav.pos_section', 'PUNTO DE VENTA'),
          items: [
            { name: t('nav.pos', 'Venta (Caja)'), path: '/app/pos', icon: ShoppingCart, activeGradient: 'bg-gradient-to-r from-[#00b09b] to-[#96c93d] shadow-emerald-600/30 text-white' },
            ...(canUseCash
              ? [{ name: t('nav.cash', 'Mi Caja'), path: '/app/cash', icon: Wallet, activeGradient: 'bg-gradient-to-r from-teal-600 to-emerald-600 shadow-emerald-600/30 text-white' }]
              : []),
            { name: t('nav.orders', 'Órdenes'), path: '/app/orders', icon: ClipboardList, badge: pendingClientOrdersCount, activeGradient: 'bg-gradient-to-r from-sky-500 to-blue-600 shadow-sky-600/30 text-white' },
            { name: t('nav.seller_panel', 'Mi Panel de Vendedor'), path: '/app', icon: LayoutDashboard, exact: true, activeGradient: 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-600/30 text-white' },
            { name: t('nav.stock_check', 'Consultar Stock'), path: '/app/products', icon: Package, badge: stockAlertCount, activeGradient: 'bg-gradient-to-r from-[#00c6ff] to-[#0072ff] shadow-cyan-600/30 text-white' },
            { name: t('nav.catalog_qr', 'QR Catálogo'), path: '/app/catalog-qr', icon: QrCode, activeGradient: 'bg-gradient-to-r from-indigo-600 to-purple-600 shadow-indigo-600/30 text-white' },
            { name: t('nav.catalog_orders', 'Pedidos WhatsApp'), path: '/app/catalog-orders', icon: MessageCircle, badge: pendingOrdersCount, activeGradient: 'bg-gradient-to-r from-emerald-500 to-green-600 shadow-emerald-600/30 text-white' },
            { name: t('nav.deliveries', 'Envíos'), path: '/app/deliveries', icon: Truck, activeGradient: 'bg-gradient-to-r from-sky-500 to-blue-600 shadow-sky-600/30 text-white' },
            ...(memberPerms.canManagePromotions
              ? [{ name: t('nav.promotions', 'Promociones'), path: '/app/promotions', icon: Flame, activeGradient: 'bg-gradient-to-r from-orange-500 to-rose-600 shadow-orange-600/30 text-white' }]
              : []),
            ...(spec.quotes
              ? [{ name: t('nav.quotes', 'Cotizaciones'), path: '/app/quotes', icon: FileText, activeGradient: 'bg-gradient-to-r from-sky-500 to-indigo-600 shadow-sky-600/30 text-white' }]
              : []),
            ...(spec.credits
              ? [{ name: t('nav.credits', 'Fiados / Créditos'), path: '/app/credits', icon: BookOpen, activeGradient: 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-600/30 text-white' }]
              : []),
            ...(spec.kitchen
              ? [{ name: t('nav.kitchen', 'Pantalla Cocina'), path: '/app/kitchen', icon: UtensilsCrossed, badge: pendingKitchenCount, activeGradient: 'bg-gradient-to-r from-orange-500 to-rose-600 shadow-orange-600/30 text-white' }]
              : []),
            ...(spec.bakeryOrders
              ? [{ name: t('nav.bakery_orders', 'Agenda de Tortas'), path: '/app/bakery-orders', icon: CakeSlice, activeGradient: 'bg-gradient-to-r from-pink-500 to-rose-600 shadow-pink-600/30 text-white' }]
              : []),
            ...(spec.butchery
              ? [{ name: t('nav.butchery', 'Desposte / Cortes'), path: '/app/butchery', icon: Scale, activeGradient: 'bg-gradient-to-r from-rose-600 to-red-700 shadow-rose-600/30 text-white' }]
              : []),
            ...(memberPerms.canAccessProduction
              ? [
                  { name: t('nav.production_raw_materials', 'Materia Prima'), path: '/app/raw-materials', icon: Boxes, activeGradient: 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-600/30 text-white' },
                  { name: t('nav.production_formulas', 'Fórmulas / Recetas'), path: '/app/formulas', icon: FlaskConical, activeGradient: 'bg-gradient-to-r from-violet-500 to-indigo-600 shadow-violet-600/30 text-white' },
                  { name: t('nav.production_runs', 'Producción'), path: '/app/production', icon: Factory, activeGradient: 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-600/30 text-white' },
                ]
              : []),
            ...(spec.containers
              ? [{ name: t('nav.containers', 'Envases Retornables'), path: '/app/containers', icon: PackageCheck, activeGradient: 'bg-gradient-to-r from-indigo-500 to-purple-600 shadow-indigo-600/30 text-white' }]
              : []),
            { name: t('nav.customers', 'Clientes'), path: '/app/customers', icon: Users, activeGradient: 'bg-gradient-to-r from-[#f2994a] to-[#f2c94c] shadow-amber-600/30 text-white' },
            { name: t('nav.customer_sales', 'Ventas a Clientes'), path: '/app/customer-sales', icon: UserCheck, activeGradient: 'bg-gradient-to-r from-[#11998e] to-[#38ef7d] shadow-emerald-600/30 text-white' },
            { name: t('nav.themes', 'Temáticas'), path: '/app/themes', icon: Palette, activeGradient: 'bg-gradient-to-r from-fuchsia-500 to-indigo-600 shadow-fuchsia-600/30 text-white' },
          ],
        },
      ];
    }

    // Menú completo para el Propietario / Administrador
    return [
      {
        id: 'operations',
        title: t('nav.operations', 'OPERACIONES'),
        collapsible: false,
        items: [
          { name: t('nav.panel', 'Panel'), path: '/app', icon: LayoutDashboard, exact: true, activeGradient: 'bg-gradient-to-r from-[#eb3349] to-[#f45c43] shadow-rose-600/30 text-white' },
          { name: t('nav.pos', 'Venta (Caja)'), path: '/app/pos', icon: ShoppingCart, activeGradient: 'bg-gradient-to-r from-[#00b09b] to-[#96c93d] shadow-emerald-600/30 text-white' },
          ...(canUseCash
            ? [{ name: t('nav.cash', 'Caja'), path: '/app/cash', icon: Wallet, activeGradient: 'bg-gradient-to-r from-[#00b09b] to-[#96c93d] shadow-emerald-600/30 text-white' }]
            : []),
          { name: t('nav.orders', 'Órdenes'), path: '/app/orders', icon: ClipboardList, badge: pendingClientOrdersCount, activeGradient: 'bg-gradient-to-r from-sky-500 to-blue-600 shadow-sky-600/30 text-white' },
          { name: t('nav.products', 'Productos / Stock'), path: '/app/products', icon: Package, badge: stockAlertCount, activeGradient: 'bg-gradient-to-r from-[#00c6ff] to-[#0072ff] shadow-cyan-600/30 text-white' },
          { name: t('nav.categories', 'Categorías'), path: '/app/categories', icon: Tags, activeGradient: 'bg-gradient-to-r from-[#8e2de2] to-[#4a00e0] shadow-purple-600/30 text-white' },
          { name: t('nav.catalog_qr', 'QR Catálogo'), path: '/app/catalog-qr', icon: QrCode, activeGradient: 'bg-gradient-to-r from-indigo-600 to-purple-600 shadow-indigo-600/30 text-white' },
          { name: t('nav.catalog_orders', 'Pedidos WhatsApp'), path: '/app/catalog-orders', icon: MessageCircle, badge: pendingOrdersCount, activeGradient: 'bg-gradient-to-r from-emerald-500 to-green-600 shadow-emerald-600/30 text-white' },
          { name: t('nav.deliveries', 'Envíos'), path: '/app/deliveries', icon: Truck, activeGradient: 'bg-gradient-to-r from-sky-500 to-blue-600 shadow-sky-600/30 text-white' },
          { name: t('nav.promotions', 'Promociones'), path: '/app/promotions', icon: Flame, activeGradient: 'bg-gradient-to-r from-orange-500 to-rose-600 shadow-orange-600/30 text-white' },
          ...(() => {
            const spec = getSpecializedModulesForBusiness(activeBusiness?.business_type);
            const extra: any[] = [];
            if (spec.quotes) extra.push({ name: t('nav.quotes', 'Cotizaciones'), path: '/app/quotes', icon: FileText, activeGradient: 'bg-gradient-to-r from-sky-500 to-indigo-600 shadow-sky-600/30 text-white' });
            if (spec.credits) extra.push({ name: t('nav.credits', 'Fiados / Créditos'), path: '/app/credits', icon: BookOpen, activeGradient: 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-600/30 text-white' });
            if (spec.kitchen) extra.push({ name: t('nav.kitchen', 'Pantalla Cocina'), path: '/app/kitchen', icon: UtensilsCrossed, badge: pendingKitchenCount, activeGradient: 'bg-gradient-to-r from-orange-500 to-rose-600 shadow-orange-600/30 text-white' });
            if (spec.bakeryOrders) extra.push({ name: t('nav.bakery_orders', 'Agenda de Tortas'), path: '/app/bakery-orders', icon: CakeSlice, activeGradient: 'bg-gradient-to-r from-pink-500 to-rose-600 shadow-pink-600/30 text-white' });
            if (spec.butchery) extra.push({ name: t('nav.butchery', 'Desposte / Cortes'), path: '/app/butchery', icon: Scale, activeGradient: 'bg-gradient-to-r from-rose-600 to-red-700 shadow-rose-600/30 text-white' });
            if (spec.containers) extra.push({ name: t('nav.containers', 'Envases Retornables'), path: '/app/containers', icon: PackageCheck, activeGradient: 'bg-gradient-to-r from-indigo-500 to-purple-600 shadow-indigo-600/30 text-white' });
            return extra;
          })(),
        ],
      },
      {
        id: 'sales_clients',
        title: t('nav.sales_clients', 'VENTAS Y CLIENTES'),
        collapsible: true,
        items: [
          { name: t('nav.sales', 'Todas las ventas'), path: '/app/sales', icon: Receipt, activeGradient: 'bg-gradient-to-r from-[#eb3349] to-[#f45c43] shadow-rose-600/30 text-white' },
          { name: t('nav.customers', 'Clientes'), path: '/app/customers', icon: Users, activeGradient: 'bg-gradient-to-r from-[#f2994a] to-[#f2c94c] shadow-amber-600/30 text-white' },
          { name: t('nav.customer_sales', 'Ventas a Clientes'), path: '/app/customer-sales', icon: UserCheck, activeGradient: 'bg-gradient-to-r from-[#11998e] to-[#38ef7d] shadow-emerald-600/30 text-white' },
        ],
      },
      {
        id: 'purchases_catalog',
        title: t('nav.purchases_catalog', 'COMPRAS, GASTOS Y CATÁLOGO'),
        collapsible: true,
        items: [
          { name: t('nav.suppliers', 'Proveedores'), path: '/app/suppliers', icon: Truck, activeGradient: 'bg-gradient-to-r from-[#2980b9] to-[#2c3e50] shadow-blue-600/30 text-white' },
          { name: t('nav.purchases', 'Compras'), path: '/app/purchases', icon: ShoppingBag, activeGradient: 'bg-gradient-to-r from-[#00b09b] to-[#96c93d] shadow-emerald-600/30 text-white' },
          { name: t('nav.expenses', 'Gastos'), path: '/app/expenses', icon: TrendingDown, activeGradient: 'bg-gradient-to-r from-rose-600 to-rose-700 shadow-rose-600/30 text-white' },
        ],
      },
      ...(getSpecializedModulesForBusiness(activeBusiness?.business_type).production
        ? [
            {
              id: 'production_group',
              title: t('nav.production_section', 'PRODUCCIÓN'),
              collapsible: true,
              items: [
                {
                  name: t('nav.production_raw_materials', 'Materia Prima'),
                  path: '/app/raw-materials',
                  icon: Boxes,
                  activeGradient: 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-600/30 text-white',
                },
                {
                  name: t('nav.production_formulas', 'Fórmulas / Recetas'),
                  path: '/app/formulas',
                  icon: FlaskConical,
                  activeGradient: 'bg-gradient-to-r from-violet-600 to-indigo-600 shadow-violet-600/30 text-white',
                },
                {
                  name: t('nav.production_runs', 'Producción'),
                  path: '/app/production',
                  icon: Factory,
                  activeGradient: 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-600/30 text-white',
                },
              ],
            },
          ]
        : []),
      {
        id: 'reports_team',
        title: t('nav.reports_team', 'REPORTES Y EQUIPO'),
        collapsible: true,
        items: [
          { name: t('nav.reports', 'Reportes'), path: '/app/reports', icon: BarChart3, activeGradient: 'bg-gradient-to-r from-[#2980b9] to-[#2c3e50] shadow-blue-600/30 text-white' },
          { name: t('nav.combo_reports', 'Reportes de Combos'), path: '/app/combo-reports', icon: PackageCheck, activeGradient: 'bg-gradient-to-r from-violet-600 to-fuchsia-600 shadow-violet-600/30 text-white' },
          { name: t('nav.employees', 'Vendedores'), path: '/app/employees', icon: Users, activeGradient: 'bg-gradient-to-r from-blue-600 to-indigo-700 shadow-blue-600/30 text-white' },
          { name: t('nav.stock_control', 'Control Stock'), path: '/app/stock-control', icon: Boxes, activeGradient: 'bg-gradient-to-r from-sky-500 to-indigo-600 shadow-sky-600/30 text-white' },
          { name: t('nav.seller_reports', 'Reporte Vendedores'), path: '/app/seller-reports', icon: TrendingUp, activeGradient: 'bg-gradient-to-r from-[#11998e] to-[#38ef7d] shadow-emerald-600/30 text-white' },
          { name: t('nav.branches', 'Sucursales'), path: '/app/branches', icon: Building2, activeGradient: 'bg-gradient-to-r from-[#8e2de2] to-[#4a00e0] shadow-purple-600/30 text-white' },
        ],
      },
      {
        id: 'settings_group',
        title: t('nav.settings_section', 'CONFIGURACIÓN'),
        collapsible: true,
        items: [
          { name: t('nav.settings', 'Configuración'), path: '/app/settings', icon: Settings, activeGradient: 'bg-gradient-to-r from-[#4b6cb7] to-[#182848] shadow-slate-600/30 text-white' },
          { name: t('nav.themes', 'Temáticas'), path: '/app/themes', icon: Palette, activeGradient: 'bg-gradient-to-r from-fuchsia-500 to-indigo-600 shadow-fuchsia-600/30 text-white' },
          { name: t('nav.trash', 'Papelera'), path: '/app/trash', icon: Trash2, activeGradient: 'bg-gradient-to-r from-rose-600 to-orange-500 shadow-rose-600/30 text-white' },
        ],
      },
      {
        id: 'general',
        title: '',
        collapsible: false,
        items: [
          { name: t('nav.subscription', 'Suscripción'), path: '/app/subscription', icon: CreditCard, activeGradient: 'bg-gradient-to-r from-[#f2994a] to-[#f2c94c] shadow-amber-600/30 text-white' },
          { name: t('nav.komerz_web', 'Komerz Web'), path: '/app/komerz-web', icon: Globe, activeGradient: 'bg-gradient-to-r from-[#00b09b] to-[#0575e6] shadow-emerald-600/30 text-white' },
          { name: t('nav.suggestions', 'Sugerencias'), path: '/app/suggestions', icon: MessageSquare, activeGradient: 'bg-gradient-to-r from-[#00b09b] to-[#96c93d] shadow-emerald-600/30 text-white' },
          { name: t('nav.tutorials', 'Tutorial'), path: '/app/tutorials', icon: PlayCircle, activeGradient: 'bg-gradient-to-r from-rose-500 to-red-600 shadow-rose-600/30 text-white' },
        ],
      },
    ];
  }, [currentRole, memberPerms, isSuperAdmin, language, t, pendingOrdersCount, pendingClientOrdersCount, stockAlertCount, activeBusiness?.business_type]);

  // Abrir automáticamente la sección si el usuario navega a una de sus rutas
  useEffect(() => {
    navSections.forEach((sec: any) => {
      if (sec.collapsible && sec.id) {
        const hasActive = sec.items.some((item: any) =>
          item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path)
        );
        if (hasActive) {
          setOpenSections((prev) => (prev[sec.id] ? prev : { ...prev, [sec.id]: true }));
        }
      }
    });
  }, [location.pathname, navSections]);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const getRoleBadgeVariant = (role: string | null) => {
    switch (role) {
      case 'owner':
        return 'emerald';
      case 'admin':
        return 'blue';
      case 'manager':
        return 'amber';
      case 'cashier':
        return 'blue';
      default:
        return 'gray';
    }
  };

  const getRoleName = (role: string | null) => {
    switch (role) {
      case 'owner':
        return t('role.owner', 'Propietario');
      case 'admin':
        return t('role.admin', 'Administrador');
      case 'manager':
        return t('role.manager', 'Gerente');
      case 'cashier':
        return !memberPerms.canAccessSales && memberPerms.canAccessProduction
          ? t('role.production', 'Producción')
          : t('role.cashier', 'Vendedor / Cajero');
      default:
        return t('role.seller', 'Vendedor');
    }
  };

  return (
    <div className={`min-h-screen flex ${panelTheme.mainBg} text-slate-950 dark:text-zinc-100 transition-colors duration-300 relative overflow-x-hidden`}>
      <ThemeAnimationsOverlay themeConfig={panelTheme} />
      {/* Ambient Aurora Mesh Gradients */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-[500px] h-[500px] bg-rose-400/15 dark:bg-rose-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -left-40 w-[500px] h-[500px] bg-emerald-400/15 dark:bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 right-1/4 w-[500px] h-[500px] bg-amber-400/15 dark:bg-amber-500/10 rounded-full blur-3xl" />
      </div>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col ${
          theme === 'dark'
            ? 'bg-[#181514] border-r border-zinc-800 text-zinc-100'
            : `${panelTheme.sidebarBg} border-r ${panelTheme.borderAccent}`
        } transition-all duration-300 ease-in-out lg:static ${
          collapsed ? 'w-20' : 'w-68'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Sidebar Header & Business Switcher */}
        <div className="h-18 px-3.5 flex items-center justify-between border-b border-white/10 relative gap-2">
          <div className="flex-1 min-w-0 relative">
            <button
              onClick={() => setBusinessMenuOpen(!businessMenuOpen)}
              className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-white/10 transition-colors text-left w-full group cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 text-white flex items-center justify-center flex-shrink-0 shadow-sm font-bold overflow-hidden">
                {activeBusiness?.logo_url ? (
                  <img
                    src={activeBusiness.logo_url}
                    alt={activeBusiness.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Store className="w-4 h-4" />
                )}
              </div>

              {!collapsed && (
                <div className="flex-1 min-w-0 pr-1">
                  <p className="text-xs font-bold text-white truncate group-hover:text-emerald-300 transition-colors">
                    {activeBusiness?.name || 'Mi Negocio'}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                    <p className="text-[10px] text-white/70 capitalize truncate">
                      {activeBusiness?.business_type || 'Comercio'}
                    </p>
                  </div>
                </div>
              )}

              {!collapsed && (
                <ChevronDown className="w-3.5 h-3.5 text-white/60 group-hover:text-white transition-transform flex-shrink-0" />
              )}
            </button>

            {/* Business Switcher Dropdown */}
            {businessMenuOpen && (
              <div
                className="absolute top-14 left-0 w-64 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-2xl p-2 z-50 animate-scale-in"
                onClick={(e) => e.stopPropagation()}
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500 px-3 py-2">
                  Mis Negocios ({businesses.length})
                </p>

                <div className="max-h-56 overflow-y-auto space-y-1">
                  {businesses.map((biz) => (
                    <button
                      key={biz.id}
                      onClick={() => {
                        setActiveBusinessId(biz.id);
                        setBusinessMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-sm transition-colors cursor-pointer ${
                        biz.id === activeBusiness?.id
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-semibold'
                          : 'hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-300'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-600/10 text-emerald-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
                        {biz.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 truncate">
                        <p className="truncate text-xs font-semibold">{biz.name}</p>
                        <p className="text-[10px] text-gray-400">{biz.currency} • {biz.country}</p>
                      </div>
                      {biz.id === activeBusiness?.id && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      )}
                    </button>
                  ))}
                </div>

                <div className="pt-2 mt-2 border-t border-gray-100 dark:border-zinc-800">
                  <button
                    onClick={() => {
                      setBusinessMenuOpen(false);
                      navigate('/onboarding');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Crear nuevo negocio</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Close mobile button */}
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 flex-shrink-0 transition-colors"
            title="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Nav Items (Agrupados por Sección con Cápsulas de Color) */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
          {navSections.map((sec: any, sIdx) => {
            const isCollapsible = Boolean(sec.collapsible && sec.id);
            const isSectionOpen = !isCollapsible || collapsed || Boolean(openSections[sec.id]);

            return (
              <div key={sec.id || sIdx} className="space-y-1">
                {!collapsed && sec.title && (
                  isCollapsible ? (
                    <button
                      type="button"
                      onClick={() => toggleSection(sec.id)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[10px] uppercase font-black tracking-wider text-white/65 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 inline-block" />
                        {sec.title}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-white/60 transition-transform duration-200 ${
                          isSectionOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  ) : (
                    <p className="text-[10px] uppercase font-black tracking-wider text-white/60 px-3 mb-1.5 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400 inline-block" />
                      {sec.title}
                    </p>
                  )
                )}

                {!collapsed && !sec.title && sIdx > 0 && (
                  <div className="my-2 border-t border-white/10" />
                )}

                {isSectionOpen && (
                  <div className={`space-y-1 ${isCollapsible && !collapsed ? 'pl-1.5' : ''}`}>
                    {sec.items.map((item: any) => {
                      const Icon = item.icon;
                      const isActive = item.exact
                        ? location.pathname === item.path
                        : location.pathname.startsWith(item.path);

                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          onClick={(e) => {
                            setMobileOpen(false);
                            const isAllowed =
                              item.path === '/app/subscription' ||
                              item.path === '/app/komerz-web' ||
                              item.path === '/app/suggestions' ||
                              item.path === '/app/tutorials';
                            if (!isSuperAdmin && planStatus.isExpired && !isAllowed) {
                              e.preventDefault();
                              appNotify(
                                planStatus.isTrial
                                  ? 'Tu prueba gratuita de 7 días finalizó. Adquiere un plan Profesional o Empresarial para seguir usando Komerz POS.'
                                  : 'Tu plan de suscripción ha vencido. Renuévalo para seguir usando esta función.',
                                'warning',
                                'Plan requerido'
                              );
                              if (canManageBilling) {
                                setTrialModalDismissed(false);
                                setTrialModalOpen(true);
                              }
                            }
                          }}
                          title={collapsed ? item.name : undefined}
                          className={`relative flex items-center gap-2.5 px-3 py-2 rounded-2xl text-xs font-bold transition-all group ${
                            isActive
                              ? `${item.activeGradient} shadow-md`
                              : 'text-white/80 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105 ${
                              isActive
                                ? 'bg-white/25 text-white shadow-inner'
                                : 'bg-white/10 text-white/80 group-hover:text-white group-hover:bg-white/15'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          {!collapsed && <span className="truncate flex-1">{item.name}</span>}
                          {!collapsed && item.badge > 0 && (
                            <span className="min-w-[20px] text-center px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none shadow-sm animate-pulse">
                              {item.badge}
                            </span>
                          )}
                          {collapsed && item.badge > 0 && (
                            <span className="absolute top-1 right-1.5 min-w-[16px] text-center px-1 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black leading-none shadow-sm animate-pulse">
                              {item.badge}
                            </span>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Sidebar Footer with Collapse Toggle */}
        <div className={`p-3 border-t border-white/10 flex items-center ${collapsed ? 'justify-center' : 'justify-between gap-2'}`}>
          {!collapsed && (
            <div className="px-2 min-w-0">
              <span className="text-[10px] uppercase font-extrabold text-white/75 tracking-wider truncate block">
                Plan {subscription?.plan?.name || 'Gratis'}
              </span>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={`hidden lg:flex items-center justify-center gap-1 rounded-xl bg-white/10 border border-white/20 text-white hover:bg-white/20 shadow-xs transition-all cursor-pointer active:scale-95 ${
              collapsed ? 'w-10 h-10' : 'px-2.5 py-1.5'
            }`}
            title={collapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'}
          >
            {collapsed ? (
              <ChevronsRight className="w-5 h-5 stroke-[2.5]" />
            ) : (
              <>
                <ChevronsLeft className="w-4 h-4 stroke-[2.5]" />
                <span className="text-[10px] font-black uppercase tracking-wide">Ocultar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-18 bg-white/80 dark:bg-[#141416]/80 backdrop-blur-md border-b border-gray-200 dark:border-zinc-800 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Branch Pill */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-zinc-800 text-xs font-medium text-gray-600 dark:text-zinc-300 border border-gray-200/50 dark:border-zinc-700/50">
              <MapPin className="w-3.5 h-3.5 text-emerald-500" />
              <span>{assignedBranchName || mainBranch?.name || 'Sucursal Principal'}</span>
            </div>

            {/* Plan & Days Counter Pill */}
            {!isSuperAdmin && (
              <button
                type="button"
                onClick={() => {
                  if (planStatus.isExpired) {
                    setTrialModalOpen(true);
                  } else {
                    navigate('/app/subscription');
                  }
                }}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-black border transition-all cursor-pointer active:scale-95 ${
                  planStatus.isExpired
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700 animate-pulse shadow-xs'
                    : planStatus.isTrial
                    ? planStatus.daysRemaining <= 1
                      ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                    : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                }`}
                title="Ver detalles de tu plan y suscripción"
              >
                {planStatus.isExpired ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                ) : planStatus.isTrial ? (
                  <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                ) : (
                  <Crown className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                )}

                <span className="truncate max-w-[90px] sm:max-w-none">
                  Plan {planStatus.planName}
                </span>
                <span className="opacity-50">•</span>
                <span className="whitespace-nowrap">
                  {planStatus.isExpired
                    ? 'Vencido'
                    : `${planStatus.daysRemaining} ${planStatus.daysRemaining === 1 ? 'día' : 'días'}`}
                </span>
              </button>
            )}
          </div>

          {/* Right Header: Theme Toggle, Super Admin link, User Profile */}
          <div className="flex items-center gap-3">
            {/* Super Admin Quick Link */}
            {isSuperAdmin && (
              <Link
                to="/superadmin"
                className="hidden sm:flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-100 transition-colors"
              >
                <Shield className="w-3.5 h-3.5 text-purple-500" />
                <span>Super Admin</span>
              </Link>
            )}

            {pendingClientOrdersCount > 0 && (
              <button
                type="button"
                onClick={() => navigate('/app/orders')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black shadow-sm shadow-sky-600/25 cursor-pointer animate-pulse"
                title="Tienes órdenes pendientes de cobro"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Órdenes</span>
                <span className="px-1.5 py-0.5 rounded-full bg-white text-sky-700 text-[10px] font-black leading-none">
                  {pendingClientOrdersCount}
                </span>
              </button>
            )}

            {pendingOrdersCount > 0 && (
              <button
                type="button"
                onClick={() => navigate('/app/catalog-orders')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm shadow-emerald-600/25 cursor-pointer animate-pulse"
                title="Tienes pedidos de WhatsApp pendientes"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">WhatsApp</span>
                <span className="px-1.5 py-0.5 rounded-full bg-white text-emerald-700 text-[10px] font-black leading-none">
                  {pendingOrdersCount}
                </span>
              </button>
            )}

            {/* Support Contact (solo Propietarios) + Notifications Bell */}
            {currentRole === 'owner' && <SupportContactButton />}
            <NotificationsBell />

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-gray-200 dark:border-zinc-800 text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Cambiar modo claro/oscuro"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-zinc-600" />}
            </button>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shadow-xs">
                  {profile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-xs font-bold text-gray-800 dark:text-zinc-200 leading-tight">
                    {profile?.full_name || user?.email?.split('@')[0]}
                  </p>
                  <p className="text-[10px] text-gray-400 dark:text-zinc-500">
                    {getRoleName(currentRole)}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-zinc-300 hidden md:block" />
              </button>

              {userMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-60 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-2xl p-2 z-50 animate-scale-in"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <div className="px-3 py-2 border-b border-gray-100 dark:border-zinc-800">
                    <p className="text-xs font-bold text-gray-900 dark:text-zinc-100">
                      {profile?.full_name || 'Usuario'}
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-zinc-400 truncate mt-0.5">
                      {user?.email}
                    </p>
                    <div className="mt-2">
                      <Badge variant={getRoleBadgeVariant(currentRole)} size="sm">
                        {getRoleName(currentRole)}
                      </Badge>
                    </div>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/app/settings"
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <Settings className="w-4 h-4 text-gray-400" />
                      <span>Configuración del negocio</span>
                    </Link>

                    {isSuperAdmin && (
                      <Link
                        to="/superadmin"
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors"
                      >
                        <Shield className="w-4 h-4 text-purple-500" />
                        <span>Panel Super Admin</span>
                      </Link>
                    )}
                  </div>

                  <div className="pt-1 border-t border-gray-100 dark:border-zinc-800">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Cerrar sesión</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 relative z-10">
          {isBlockedByExpiration ? (
            <div className="min-h-[70vh] flex items-center justify-center p-4">
              <div className="max-w-lg w-full rounded-3xl border-2 border-slate-900 dark:border-zinc-700 bg-white dark:bg-[#181615] p-6 sm:p-8 text-center shadow-2xl space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto">
                  <Lock className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {planStatus.isTrial ? 'Prueba de 7 días finalizada' : `${planStatus.planName} · Vencido`}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                    Suscripción requerida para continuar
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                    {canManageBilling
                      ? 'Las funciones de Venta (Caja), Productos, Catálogo QR y Reportes están pausadas hasta que adquieras un plan Profesional o Empresarial.'
                      : 'El plan de este negocio ha vencido. Pide al propietario o administrador que renueve la suscripción para seguir operando.'}
                  </p>
                </div>

                {canManageBilling && (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setTrialModalOpen(true)}
                      className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                    >
                      <Crown className="w-4 h-4" />
                      <span>Elegir Plan Ahora</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/app/subscription')}
                      className="w-full sm:w-auto px-5 py-3 rounded-2xl border border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 font-bold text-xs cursor-pointer transition-colors"
                    >
                      Ver Planes y Precios
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Outlet context={{ sidebarCollapsed: collapsed }} />
          )}
        </main>
      </div>

      {/* Modal de Notificación para Activar Plan cuando expira la prueba */}
      <TrialExpiredModal
        isOpen={trialModalOpen}
        onClose={() => {
          setTrialModalOpen(false);
          setTrialModalDismissed(true);
        }}
        businessName={activeBusiness?.name}
        planName={planStatus.planName}
        isTrial={planStatus.isTrial}
      />
    </div>
  );
};
