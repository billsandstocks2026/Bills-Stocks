import { prisma } from './prisma.js';
import {
  BUSINESS_CATEGORIES,
  PLANS_CATALOG,
  type CategoryCode,
} from './catalog.js';

export const ROUTE_TO_MODULE: Record<string, string> = {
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

const PLAN_FEATURE_FOR_MODULE: Record<string, string> = {
  quotations: 'module_quotations',
  sale_orders: 'module_sale_orders',
  purchase_orders: 'module_purchase_orders',
  dispatch: 'module_dispatch',
  transport: 'module_transport',
};

export interface ModuleResolutionInput {
  categoryCode: CategoryCode;
  planCode: 'starter' | 'business' | 'enterprise';
  planFeatures?: Record<string, string>;
  categoryModules?: Record<string, 'YES' | 'NO' | 'OPTIONAL'>;
  tenantOverrides?: { moduleKey: string; enabled: boolean; source: string }[];
}

export interface ResolvedModulesResult {
  categoryCode: CategoryCode;
  planCode: string;
  enabledModules: Record<string, boolean>;
  optionalModules: string[];
  customFields: string[];
  planFeatures: Record<string, string>;
}

/**
 * Pure resolution formula:
 * Feature access = (category modules) ∩ (plan features) ∪ (super admin overrides)
 * Owner toggles apply only to OPTIONAL modules (or 'other' category) when allowed by plan.
 */
export function computeEffectiveModules(input: ModuleResolutionInput): ResolvedModulesResult {
  const catDef =
    BUSINESS_CATEGORIES.find((c) => c.code === input.categoryCode) || BUSINESS_CATEGORIES[0];
  const planDef =
    PLANS_CATALOG.find((p) => p.code === input.planCode) || PLANS_CATALOG[1];

  const catModules = input.categoryModules || catDef.modules;
  const planFeatures = input.planFeatures || planDef.features;
  const overrideMap = new Map(
    (input.tenantOverrides || []).map((o) => [o.moduleKey, o])
  );

  const enabledModules: Record<string, boolean> = {};
  const optionalModules: string[] = [];

  for (const [modKey, catAccess] of Object.entries(catModules)) {
    if (catAccess === 'OPTIONAL') {
      optionalModules.push(modKey);
    }

    // 1. Category base
    let allowedByCategory = catAccess === 'YES';

    // Owner toggle for OPTIONAL modules
    const override = overrideMap.get(modKey);
    if (catAccess === 'OPTIONAL' && override && override.source === 'OWNER_TOGGLE') {
      allowedByCategory = override.enabled;
    }

    // 2. Plan feature intersection
    let allowedByPlan = true;
    const planFeatKey = PLAN_FEATURE_FOR_MODULE[modKey];
    if (planFeatKey && planFeatures[planFeatKey] !== undefined) {
      allowedByPlan = planFeatures[planFeatKey] === 'true';
    }
    if (modKey === 'logs' && planFeatures.activity_log_days === '0') {
      allowedByPlan = false;
    }
    if (modKey === 'companies' && planFeatures.max_companies === '1') {
      allowedByPlan = false;
    }

    let finalEnabled = allowedByCategory && allowedByPlan;

    // 3. Super admin override wins unconditionally
    if (override && override.source === 'SUPER_ADMIN_OVERRIDE') {
      finalEnabled = override.enabled;
    }

    enabledModules[modKey] = finalEnabled;
  }

  // Activity logs follow plan unless overridden
  const logsOverride = overrideMap.get('logs');
  if (logsOverride && logsOverride.source === 'SUPER_ADMIN_OVERRIDE') {
    enabledModules.logs = logsOverride.enabled;
  } else {
    enabledModules.logs = planFeatures.activity_log_days !== '0';
  }

  return {
    categoryCode: catDef.code,
    planCode: planDef.code,
    enabledModules,
    optionalModules,
    customFields: catDef.customFields,
    planFeatures,
  };
}

export async function resolveTenantModules(tenantId: string): Promise<ResolvedModulesResult> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    include: {
      category: { include: { modules: true } },
      tenantModules: true,
      subscriptions: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: { plan: { include: { features: true } } },
      },
    },
  });

  const categoryCode = (tenant?.category?.code as CategoryCode) || 'retail';
  const sub = tenant?.subscriptions?.[0];
  const planCode = (sub?.plan?.code as 'starter' | 'business' | 'enterprise') || 'business';

  const dbFeatures =
    sub?.plan?.features && sub.plan.features.length > 0
      ? Object.fromEntries(sub.plan.features.map((f) => [f.featureKey, f.featureValue]))
      : undefined;

  const dbCatModules =
    tenant?.category?.modules && tenant.category.modules.length > 0
      ? (Object.fromEntries(
          tenant.category.modules.map((m) => [m.moduleKey, m.accessLevel])
        ) as Record<string, 'YES' | 'NO' | 'OPTIONAL'>)
      : undefined;

  const tenantOverrides = (tenant?.tenantModules || []).map((tm) => ({
    moduleKey: tm.moduleKey,
    enabled: tm.enabled,
    source: tm.source,
  }));

  return computeEffectiveModules({
    categoryCode,
    planCode,
    planFeatures: dbFeatures,
    categoryModules: dbCatModules,
    tenantOverrides,
  });
}
