import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useBusiness } from '@/contexts/BusinessContext';

// Layouts
import { PublicLayout }     from '@/layouts/PublicLayout';
import { AuthLayout }       from '@/layouts/AuthLayout';
import { BusinessLayout }   from '@/layouts/BusinessLayout';
import { SuperAdminLayout } from '@/layouts/SuperAdminLayout';

// Public & Auth Pages
import { LandingPage }        from '@/pages/public/LandingPage';
import { PublicCatalogPage }        from '@/pages/public/PublicCatalogPage';
import { PublicInvoicePage }        from '@/pages/public/PublicInvoicePage';
import { PublicKitchenDisplayPage } from '@/pages/public/PublicKitchenDisplayPage';
import { PublicOrderBoardPage }     from '@/pages/public/PublicOrderBoardPage';
import { PublicCustomerScreenPage } from '@/pages/public/PublicCustomerScreenPage';
import { PrivacyPolicyPage }        from '@/pages/public/PrivacyPolicyPage';
import { LoginPage }          from '@/pages/auth/LoginPage';
import { RegisterPage }       from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage }  from '@/pages/auth/ResetPasswordPage';

// Onboarding
import { OnboardingWizardPage } from '@/pages/onboarding/OnboardingWizardPage';

// Business Modules
import { DashboardOverviewPage } from '@/pages/business/DashboardOverviewPage';
import { PosPage }               from '@/pages/business/PosPage';
import { ProductsPage }          from '@/pages/business/ProductsPage';
import { CategoriesPage }        from '@/pages/business/CategoriesPage';
import { InventoryPage }         from '@/pages/business/InventoryPage';
import { SalesPage }             from '@/pages/business/SalesPage';
import { CustomersPage }         from '@/pages/business/CustomersPage';
import { CustomerSalesPage }     from '@/pages/business/CustomerSalesPage';
import { SuppliersPage }         from '@/pages/business/SuppliersPage';
import { PurchasesPage }         from '@/pages/business/PurchasesPage';
import { CashPage }              from '@/pages/business/CashPage';
import { ExpensesPage }          from '@/pages/business/ExpensesPage';
import { ReportsPage }           from '@/pages/business/ReportsPage';
import { ComboReportsPage }      from '@/pages/business/ComboReportsPage';
import { EmployeesPage }         from '@/pages/business/EmployeesPage';
import { SellerReportsPage }     from '@/pages/business/SellerReportsPage';
import { BranchesPage }          from '@/pages/business/BranchesPage';
import { SettingsPage }          from '@/pages/business/SettingsPage';
import { SubscriptionPage }      from '@/pages/business/SubscriptionPage';
import { KomerzWebPage }         from '@/pages/business/KomerzWebPage';
import { SuggestionsPage }       from '@/pages/business/SuggestionsPage';
import { TutorialsPage }         from '@/pages/business/TutorialsPage';
import { CatalogQRPage }         from '@/pages/business/CatalogQRPage';
import { CatalogOrdersPage }     from '@/pages/business/CatalogOrdersPage';
import { DeliveriesPage }        from '@/pages/business/DeliveriesPage';
import { PromotionsPage }        from '@/pages/business/PromotionsPage';
import { QuotesPage }            from '@/pages/business/QuotesPage';
import { CreditsPage }           from '@/pages/business/CreditsPage';
import { KitchenDisplayPage }    from '@/pages/business/KitchenDisplayPage';
import { BakeryOrdersPage }      from '@/pages/business/BakeryOrdersPage';
import { ButcheryYieldPage }     from '@/pages/business/ButcheryYieldPage';
import { ContainersPage }        from '@/pages/business/ContainersPage';
import { OrdersPage }            from '@/pages/business/OrdersPage';
import { BranchStockControlPage } from '@/pages/business/BranchStockControlPage';
import { ThemesPage }             from '@/pages/business/ThemesPage';
import { TrashPage }              from '@/pages/business/TrashPage';
import { ProductionPage }         from '@/pages/business/ProductionPage';
import { RawMaterialsPage }       from '@/pages/business/RawMaterialsPage';

// Super Admin Pages
import { SuperAdminOverviewPage }      from '@/pages/superadmin/SuperAdminOverviewPage';
import { SuperAdminDashboardPage }     from '@/pages/superadmin/SuperAdminDashboardPage';
import { SuperAdminPlansPage }         from '@/pages/superadmin/SuperAdminPlansPage';
import { SuperAdminNotificationsPage } from '@/pages/superadmin/SuperAdminNotificationsPage';
import { SuperAdminSuggestionsPage }   from '@/pages/superadmin/SuperAdminSuggestionsPage';
import { SuperAdminPaymentProofsPage } from '@/pages/superadmin/SuperAdminPaymentProofsPage';

// ─────────────────────────────────────────────
// Pantalla de carga global
// ─────────────────────────────────────────────
const LoadingScreen = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-[#101012] text-gray-900 dark:text-zinc-100">
    <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center animate-pulse mb-3 shadow-lg shadow-emerald-500/20">
      <span className="text-xl font-black">K</span>
    </div>
    <p className="text-xs font-semibold text-gray-500 dark:text-zinc-400">
      Cargando Komerz POS…
    </p>
  </div>
);

// ─────────────────────────────────────────────
// Guard: rutas públicas de autenticación
// Si el usuario ya está logueado → redirigir a su panel
// ─────────────────────────────────────────────
const PublicAuthRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isSuperAdmin, loading: authLoading, profile } = useAuth();
  const { businesses, loading: bizLoading } = useBusiness();

  // Esperar a que termine la carga de sesión
  if (authLoading) return <LoadingScreen />;

  if (user) {
    // Esperar el perfil antes de decidir a dónde redirigir
    if (!profile) return <LoadingScreen />;

    if (isSuperAdmin) return <Navigate to="/superadmin" replace />;

    // Esperar negocios
    if (bizLoading) return <LoadingScreen />;

    if (businesses.length === 0) return <Navigate to="/onboarding" replace />;

    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
};

// ─────────────────────────────────────────────
// Guard: dashboard privado del negocio
// ─────────────────────────────────────────────
const BusinessRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const { businesses, loading: bizLoading } = useBusiness();
  const location = useLocation();

  if (authLoading || (user && bizLoading)) return <LoadingScreen />;

  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  if (businesses.length === 0) return <Navigate to="/onboarding" replace />;

  return <>{children}</>;
};

// ─────────────────────────────────────────────
// Guard: wizard de configuración inicial
// Si el usuario YA tiene un negocio → lo mandamos directo al /app
// ─────────────────────────────────────────────
const OnboardingRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const { businesses, loading: bizLoading } = useBusiness();

  if (authLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;

  // Esperar a que se carguen los negocios para no decidir prematuramente
  if (bizLoading) return <LoadingScreen />;

  // Si ya tiene un negocio creado no necesita pasar por el wizard
  if (businesses.length > 0) return <Navigate to="/app" replace />;

  return <>{children}</>;
};

// ─────────────────────────────────────────────
// Guard: callback de OAuth (Google)
// Espera sesión/negocios y envía directo a /onboarding o /app (nunca al landing)
// ─────────────────────────────────────────────
const AuthCallbackRoute = () => {
  const { user, isSuperAdmin, loading: authLoading, profile } = useAuth();
  const { businesses, loading: bizLoading } = useBusiness();

  if (authLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile || bizLoading) return <LoadingScreen />;
  if (isSuperAdmin) return <Navigate to="/superadmin" replace />;
  if (businesses.length === 0) return <Navigate to="/onboarding" replace />;
  return <Navigate to="/app" replace />;
};

// ─────────────────────────────────────────────
// Rutas principales
// ─────────────────────────────────────────────
export const AppRoutes: React.FC = () => (
  <Routes>
    {/* Catálogo público accesible por QR (sin autenticación requerida) */}
    <Route path="/c/:businessId" element={<PublicCatalogPage />} />
    <Route path="/c/:businessId/:sellerId" element={<PublicCatalogPage />} />
    <Route path="/factura/:invoiceNumber" element={<PublicInvoicePage />} />
    <Route path="/kds/:businessId" element={<PublicKitchenDisplayPage />} />
    <Route path="/turnos/:businessId" element={<PublicOrderBoardPage />} />
    <Route path="/visor/:businessId" element={<PublicCustomerScreenPage />} />
    <Route path="/visor/:businessId/:sellerId" element={<PublicCustomerScreenPage />} />
    <Route path="/privacidad"    element={<PrivacyPolicyPage />} />

    {/* 1. Landing pública */}
    <Route element={<PublicLayout />}>
      <Route path="/" element={<LandingPage />} />
    </Route>

    {/* 2. Autenticación (redirige si ya está logueado) */}
    <Route
      element={
        <PublicAuthRoute>
          <AuthLayout />
        </PublicAuthRoute>
      }
    >
      <Route path="/login"           element={<LoginPage />} />
      <Route path="/register"        element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password"  element={<ResetPasswordPage />} />
    </Route>

    {/* Callback de OAuth (Google) → espera sesión y redirige directo a /onboarding o /app */}
    <Route path="/auth/callback" element={<AuthCallbackRoute />} />

    {/* 3. Wizard de configuración inicial */}
    <Route
      path="/onboarding"
      element={
        <OnboardingRoute>
          <OnboardingWizardPage />
        </OnboardingRoute>
      }
    />

    {/* 4. Dashboard privado del negocio */}
    <Route
      path="/app"
      element={
        <BusinessRoute>
          <BusinessLayout />
        </BusinessRoute>
      }
    >
      <Route index            element={<DashboardOverviewPage />} />
      <Route path="pos"          element={<PosPage />} />
      <Route path="products"     element={<ProductsPage />} />
      <Route path="categories"   element={<CategoriesPage />} />
      <Route path="catalog-qr"   element={<CatalogQRPage />} />
      <Route path="catalog-orders" element={<CatalogOrdersPage />} />
      <Route path="deliveries"     element={<DeliveriesPage />} />
      <Route path="promotions"     element={<PromotionsPage />} />
      <Route path="quotes"         element={<QuotesPage />} />
      <Route path="credits"        element={<CreditsPage />} />
      <Route path="kitchen"        element={<KitchenDisplayPage />} />
      <Route path="bakery-orders"  element={<BakeryOrdersPage />} />
      <Route path="butchery"       element={<ButcheryYieldPage />} />
      <Route path="containers"     element={<ContainersPage />} />
      <Route path="orders"         element={<OrdersPage />} />
      <Route path="inventory"    element={<Navigate to="/app/products" replace />} />
      <Route path="sales"        element={<SalesPage />} />
      <Route path="customers"       element={<CustomersPage />} />
      <Route path="customer-sales"  element={<CustomerSalesPage />} />
      <Route path="suppliers"    element={<SuppliersPage />} />
      <Route path="purchases"    element={<PurchasesPage />} />
      <Route path="raw-materials" element={<RawMaterialsPage />} />
      <Route path="formulas"     element={<ProductionPage defaultTab="formulas" />} />
      <Route path="production"   element={<ProductionPage defaultTab="production" />} />
      <Route path="cash"         element={<CashPage />} />
      <Route path="expenses"     element={<ExpensesPage />} />
      <Route path="reports"      element={<ReportsPage />} />
      <Route path="combo-reports" element={<ComboReportsPage />} />
      <Route path="employees"    element={<EmployeesPage />} />
      <Route path="stock-control" element={<BranchStockControlPage />} />
      <Route path="seller-reports" element={<SellerReportsPage />} />
      <Route path="branches"     element={<BranchesPage />} />
      <Route path="settings"     element={<SettingsPage />} />
      <Route path="themes"       element={<ThemesPage />} />
      <Route path="trash"        element={<TrashPage />} />
      <Route path="subscription" element={<SubscriptionPage />} />
      <Route path="komerz-web"   element={<KomerzWebPage />} />
      <Route path="suggestions"  element={<SuggestionsPage />} />
      <Route path="tutorials"    element={<TutorialsPage />} />
    </Route>

    {/* 5. Panel Super Admin */}
    <Route path="/superadmin" element={<SuperAdminLayout />}>
      <Route index              element={<SuperAdminOverviewPage />} />
      <Route path="users"       element={<SuperAdminDashboardPage />} />
      <Route path="plans"       element={<SuperAdminPlansPage />} />
      <Route path="proofs"      element={<SuperAdminPaymentProofsPage />} />
      <Route path="notifications" element={<SuperAdminNotificationsPage />} />
      <Route path="suggestions" element={<SuperAdminSuggestionsPage />} />
    </Route>

    {/* Fallback */}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);
