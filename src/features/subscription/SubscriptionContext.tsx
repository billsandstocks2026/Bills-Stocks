import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/apiClient';

const ROUTE_MODULE_MAP: Record<string, string> = {
  '/dashboard': 'dashboard',
  '/billing': 'billing',
  '/bills': 'bills',
  '/quotations': 'quotations',
  '/sale-orders': 'sale_orders',
  '/purchase-orders': 'purchase_orders',
  '/dispatch': 'dispatch',
  '/transport': 'transport',
  '/invoices': 'invoices',
  '/stock': 'stock',
  '/products': 'products',
  '/brands': 'brands',
  '/clients': 'clients',
  '/reports': 'reports',
  '/users': 'users',
  '/companies': 'companies',
  '/logs': 'logs',
  '/settings': 'settings',
};

const DEFAULT_ALL_ENABLED: Record<string, boolean> = {
  dashboard: true,
  billing: true,
  bills: true,
  quotations: true,
  sale_orders: true,
  purchase_orders: true,
  dispatch: true,
  transport: true,
  invoices: true,
  stock: true,
  products: true,
  brands: true,
  clients: true,
  reports: true,
  users: true,
  companies: true,
  logs: true,
  settings: true,
};

export interface SubscriptionContextValue {
  canAccessRoute: (route: string) => boolean;
  isModuleEnabled: (moduleKey: string) => boolean;
  toggleOptionalModule: (moduleKey: string, enabled: boolean) => Promise<{ error?: string }>;
  refreshModules: () => Promise<void>;
  enabledModules: Record<string, boolean>;
  optionalModules: string[];
  customFields: string[];
  categoryCode: string;
  planCode: string;
  planName: string;
  status: string;
  isReadOnly: boolean;
  trialDaysLeft: number | null;
}

const SubscriptionContext = createContext<SubscriptionContextValue>({
  canAccessRoute: () => true,
  isModuleEnabled: () => true,
  toggleOptionalModule: async () => ({}),
  refreshModules: async () => {},
  enabledModules: DEFAULT_ALL_ENABLED,
  optionalModules: [],
  customFields: ['hsnCode'],
  categoryCode: 'wholesale',
  planCode: 'business',
  planName: 'Business Trial',
  status: 'TRIALING',
  isReadOnly: false,
  trialDaysLeft: 14,
});

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [enabledModules, setEnabledModules] = useState<Record<string, boolean>>(DEFAULT_ALL_ENABLED);
  const [optionalModules, setOptionalModules] = useState<string[]>([]);
  const [customFields, setCustomFields] = useState<string[]>(['hsnCode']);
  const [categoryCode, setCategoryCode] = useState<string>('wholesale');
  const [planCode, setPlanCode] = useState<string>('business');
  const [status, setStatus] = useState<string>('TRIALING');
  const [isReadOnly, setIsReadOnly] = useState<boolean>(false);
  const [trialDaysLeft, setTrialDaysLeft] = useState<number | null>(null);
  const [trialEnd, setTrialEnd] = useState<string | null>(null);

  const computeLiveDaysLeft = (endIso?: string | null): number | null => {
    if (!endIso) return null;
    const ms = new Date(endIso).getTime() - Date.now();
    return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
  };

  const refreshModules = useCallback(async () => {
    const token = sessionStorage.getItem('bs_access_token');
    if (!token) {
      setTrialDaysLeft(null);
      setTrialEnd(null);
      return;
    }
    try {
      const res = await apiFetch('/tenant/modules');
      if (!res.ok) return;
      const data = await res.json();
      if (data.enabledModules) setEnabledModules(data.enabledModules);
      if (Array.isArray(data.optionalModules)) setOptionalModules(data.optionalModules);
      if (Array.isArray(data.customFields)) setCustomFields(data.customFields);
      if (data.categoryCode) setCategoryCode(data.categoryCode);
      if (data.planCode) setPlanCode(data.planCode);
      if (data.tenantStatus) setStatus(data.tenantStatus);
      if (typeof data.isReadOnly === 'boolean') setIsReadOnly(data.isReadOnly);
      if (data.trialEnd) {
        setTrialEnd(data.trialEnd);
        setTrialDaysLeft(computeLiveDaysLeft(data.trialEnd));
      } else if (typeof data.trialDaysLeft === 'number') {
        setTrialDaysLeft(data.trialDaysLeft);
      }
      if (data.isTrialExpired) {
        setStatus('EXPIRED');
        setIsReadOnly(true);
      }
    } catch {
      // Offline fallback keeps cached/default modules
    }
  }, []);

  useEffect(() => {
    refreshModules();
    const handler = () => {
      refreshModules();
    };
    window.addEventListener('bs-auth-changed', handler);
    // Keep daily countdown fresh if tab stays open across midnight
    const interval = window.setInterval(() => {
      setTrialDaysLeft((prev) => (trialEnd ? computeLiveDaysLeft(trialEnd) : prev));
    }, 60 * 60 * 1000);
    return () => {
      window.removeEventListener('bs-auth-changed', handler);
      window.clearInterval(interval);
    };
  }, [refreshModules, trialEnd]);

  const isModuleEnabled = useCallback(
    (moduleKey: string) => enabledModules[moduleKey] !== false,
    [enabledModules]
  );

  const canAccessRoute = useCallback(
    (route: string) => {
      const cleanPath = '/' + route.replace(/^\//, '').split('/')[0];
      const modKey = ROUTE_MODULE_MAP[cleanPath];
      if (!modKey) return true;
      return enabledModules[modKey] !== false;
    },
    [enabledModules]
  );

  const toggleOptionalModule = useCallback(async (moduleKey: string, enabled: boolean) => {
    const token = sessionStorage.getItem('bs_access_token');
    if (!token) {
      setEnabledModules((prev) => ({ ...prev, [moduleKey]: enabled }));
      return {};
    }
    try {
      const res = await apiFetch(`/tenant/modules/${moduleKey}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || 'Could not update module' };
      if (data.enabledModules) setEnabledModules(data.enabledModules);
      return {};
    } catch {
      return { error: 'Network error updating module' };
    }
  }, []);

  const planName =
    planCode === 'starter'
      ? 'Starter'
      : planCode === 'enterprise'
      ? 'Enterprise'
      : 'Business';

  return (
    <SubscriptionContext.Provider
      value={{
        canAccessRoute,
        isModuleEnabled,
        toggleOptionalModule,
        refreshModules,
        enabledModules,
        optionalModules,
        customFields,
        categoryCode,
        planCode,
        planName,
        status,
        isReadOnly,
        trialDaysLeft,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
};

export function useSubscription(): SubscriptionContextValue {
  return useContext(SubscriptionContext);
}
