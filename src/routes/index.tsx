import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { AppShell } from '@/layouts/AppShell';
import { LoginPage } from '@/features/auth/LoginPage';
import { SignupWizardPage } from '@/features/auth/SignupWizardPage';
import { ForgotPasswordPage, ResetPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { LandingPage } from '@/features/pricing/LandingPage';
import { PricingPage } from '@/features/pricing/PricingPage';
import { TermsPage, PrivacyPage, RefundPolicyPage, ContactPage } from '@/features/legal/LegalPages';
import { SuperAdminLoginPage } from '@/features/super-admin/SuperAdminLoginPage';

const SuperAdminPortal = lazy(() =>
  import('@/features/super-admin/SuperAdminPortal').then((m) => ({ default: m.SuperAdminPortal }))
);
import { NewBillPage } from '@/features/billing/NewBillPage';
import { BillsPage } from '@/features/bills/BillsPage';
import { ProductsPage } from '@/features/products/ProductsPage';
import { BrandsPage } from '@/features/brands/BrandsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { ForbiddenPage } from '@/components/ForbiddenPage';
import { Skeleton } from '@/components/ui/Skeleton';
import { canViewAnalytics } from '@/lib/permissions';
import { useSubscription } from '@/features/subscription/SubscriptionContext';

// Lazy-load heavy admin-only and operational routes to keep billing bundle ultra-light
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ReportsPage = lazy(() =>
  import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const UsersPage = lazy(() =>
  import('@/features/users/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const ActivityLogsPage = lazy(() =>
  import('@/features/logs/ActivityLogsPage').then((m) => ({ default: m.ActivityLogsPage }))
);
const StockPage = lazy(() =>
  import('@/features/stock/StockPage').then((m) => ({ default: m.StockPage }))
);
const ClientsPage = lazy(() =>
  import('@/features/clients/ClientsPage').then((m) => ({ default: m.ClientsPage }))
);
const PurchaseOrdersPage = lazy(() =>
  import('@/features/orders/PurchaseOrdersPage').then((m) => ({ default: m.PurchaseOrdersPage }))
);
const SaleOrdersPage = lazy(() =>
  import('@/features/orders/SaleOrdersPage').then((m) => ({ default: m.SaleOrdersPage }))
);
const InvoicesPage = lazy(() =>
  import('@/features/invoices/InvoicesPage').then((m) => ({ default: m.InvoicesPage }))
);
const QuotationsPage = lazy(() =>
  import('@/features/quotations/QuotationsPage').then((m) => ({ default: m.QuotationsPage }))
);
const DispatchPage = lazy(() =>
  import('@/features/dispatch/DispatchPage').then((m) => ({ default: m.DispatchPage }))
);
const TransportPage = lazy(() =>
  import('@/features/transport/TransportPage').then((m) => ({ default: m.TransportPage }))
);
const CompaniesPage = lazy(() =>
  import('@/features/companies/CompaniesPage').then((m) => ({ default: m.CompaniesPage }))
);
const BillingPlanPage = lazy(() =>
  import('@/features/subscription/BillingPlanPage').then((m) => ({ default: m.BillingPlanPage }))
);
const ExpensesPage = lazy(() =>
  import('@/features/business/ExpensesPage').then((m) => ({ default: m.ExpensesPage }))
);
const SupportHelpPage = lazy(() =>
  import('@/features/business/SupportHelpPage').then((m) => ({ default: m.SupportHelpPage }))
);

const LazyFallback = () => (
  <div className="space-y-4 p-4">
    <Skeleton className="h-10 w-48" />
    <Skeleton className="h-64 w-full" />
  </div>
);

// Auth Route Guard
const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-text-muted text-sm">
        Loading session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

// Admin Role Guard
const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  if (user?.role !== 'admin') {
    return <Navigate to="/403" replace />;
  }

  return <>{children}</>;
};

// Admin or Manager Guard (e.g. Activity Logs)
const RequireAdminOrManager: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  if (user?.role !== 'admin' && user?.role !== 'manager') {
    return <Navigate to="/403" replace />;
  }

  return <>{children}</>;
};

// Analytics Role Guard (Admin, Manager, Supervisor)
const RequireAnalytics: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  if (!canViewAnalytics(user)) {
    return <Navigate to="/403" replace />;
  }

  return <>{children}</>;
};

// Category & Plan Module Guard
const RequireModule: React.FC<{ moduleKey: string; children: React.ReactNode }> = ({
  moduleKey,
  children,
}) => {
  const { isModuleEnabled } = useSubscription();
  if (!isModuleEnabled(moduleKey)) {
    return <Navigate to="/403" replace />;
  }
  return <>{children}</>;
};

export const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();

  const RootHome = () => {
    const location = useLocation();
    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-text-muted text-sm">
          Loading...
        </div>
      );
    }
    if (location.pathname === '/') {
      return <LandingPage />;
    }
    return (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    );
  };

  return (
    <Routes>
      {/* Public SaaS Pages */}
      <Route path="/website" element={<LandingPage />} />
      <Route path="/about" element={<LandingPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/signup" element={<SignupWizardPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/refund-policy" element={<RefundPolicyPage />} />
      <Route path="/refunds" element={<RefundPolicyPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/superadmin/login" element={<SuperAdminLoginPage />} />
      <Route
        path="/superadmin/*"
        element={
          <Suspense fallback={<LazyFallback />}>
            <SuperAdminPortal />
          </Suspense>
        }
      />

      <Route path="/" element={<RootHome />}>
        {/* Default route redirect */}
        <Route
          index
          element={
            <Navigate
              to={
                user?.role === 'dispatcher'
                  ? '/dispatch'
                  : canViewAnalytics(user)
                  ? '/dashboard'
                  : '/billing'
              }
              replace
            />
          }
        />

        {/* Dispatch Workstation Route */}
        <Route
          path="dispatch"
          element={
            <RequireModule moduleKey="dispatch">
              <Suspense fallback={<LazyFallback />}>
                <DispatchPage />
              </Suspense>
            </RequireModule>
          }
        />

        {/* Transportation & Logistics Route */}
        <Route
          path="transport"
          element={
            <RequireModule moduleKey="transport">
              <Suspense fallback={<LazyFallback />}>
                <TransportPage />
              </Suspense>
            </RequireModule>
          }
        />

        {/* Staff & Admin Common Routes */}
        <Route path="billing" element={<NewBillPage />} />
        <Route path="bills" element={<BillsPage />} />
        <Route
          path="products"
          element={
            <RequireModule moduleKey="products">
              <ProductsPage />
            </RequireModule>
          }
        />
        <Route
          path="brands"
          element={
            <RequireModule moduleKey="brands">
              <BrandsPage />
            </RequireModule>
          }
        />
        <Route
          path="stock"
          element={
            <RequireModule moduleKey="stock">
              <Suspense fallback={<LazyFallback />}>
                <StockPage />
              </Suspense>
            </RequireModule>
          }
        />
        <Route
          path="clients"
          element={
            <Suspense fallback={<LazyFallback />}>
              <ClientsPage />
            </Suspense>
          }
        />
        <Route
          path="purchase-orders"
          element={
            <RequireModule moduleKey="purchase_orders">
              <RequireAdminOrManager>
                <Suspense fallback={<LazyFallback />}>
                  <PurchaseOrdersPage />
                </Suspense>
              </RequireAdminOrManager>
            </RequireModule>
          }
        />
        <Route
          path="sale-orders"
          element={
            <RequireModule moduleKey="sale_orders">
              <Suspense fallback={<LazyFallback />}>
                <SaleOrdersPage />
              </Suspense>
            </RequireModule>
          }
        />
        <Route
          path="quotations"
          element={
            <Suspense fallback={<LazyFallback />}>
              <QuotationsPage />
            </Suspense>
          }
        />
        <Route
          path="invoices"
          element={
            <Suspense fallback={<LazyFallback />}>
              <InvoicesPage />
            </Suspense>
          }
        />

        {/* Analytics & Reports Routes (Admin, Manager, Supervisor) */}
        <Route
          path="dashboard"
          element={
            <RequireAnalytics>
              <Suspense fallback={<LazyFallback />}>
                <DashboardPage />
              </Suspense>
            </RequireAnalytics>
          }
        />
        <Route
          path="reports"
          element={
            <RequireAnalytics>
              <Suspense fallback={<LazyFallback />}>
                <ReportsPage />
              </Suspense>
            </RequireAnalytics>
          }
        />
        <Route
          path="users"
          element={
            <RequireAdmin>
              <Suspense fallback={<LazyFallback />}>
                <UsersPage />
              </Suspense>
            </RequireAdmin>
          }
        />
        <Route
          path="companies"
          element={
            <RequireAdminOrManager>
              <Suspense fallback={<LazyFallback />}>
                <CompaniesPage />
              </Suspense>
            </RequireAdminOrManager>
          }
        />
        <Route
          path="logs"
          element={
            <RequireAdminOrManager>
              <Suspense fallback={<LazyFallback />}>
                <ActivityLogsPage />
              </Suspense>
            </RequireAdminOrManager>
          }
        />
        <Route
          path="settings"
          element={
            <RequireAdmin>
              <SettingsPage />
            </RequireAdmin>
          }
        />
        <Route
          path="plan"
          element={
            <Suspense fallback={<LazyFallback />}>
              <BillingPlanPage />
            </Suspense>
          }
        />
        <Route
          path="expenses"
          element={
            <Suspense fallback={<LazyFallback />}>
              <ExpensesPage />
            </Suspense>
          }
        />
        <Route
          path="help"
          element={
            <Suspense fallback={<LazyFallback />}>
              <SupportHelpPage />
            </Suspense>
          }
        />

        <Route path="403" element={<ForbiddenPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
