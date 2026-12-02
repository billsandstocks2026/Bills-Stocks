export type CategoryCode =
  | 'retail'
  | 'grocery'
  | 'electrical'
  | 'pharmacy'
  | 'textile'
  | 'wholesale'
  | 'manufacturing'
  | 'service'
  | 'other';

export interface CategoryDefinition {
  code: CategoryCode;
  name: string;
  icon: string;
  description: string;
  modules: Record<string, 'YES' | 'NO' | 'OPTIONAL'>;
  customFields: string[];
}

export const BUSINESS_CATEGORIES: CategoryDefinition[] = [
  {
    code: 'retail',
    name: 'Retail / General Store',
    icon: 'Store',
    description: 'Barcode scan, fast POS billing, thermal receipts & daily stock',
    modules: {
      dashboard: 'YES',
      billing: 'YES',
      bills: 'YES',
      invoices: 'YES',
      clients: 'YES',
      reports: 'YES',
      users: 'YES',
      settings: 'YES',
      products: 'YES',
      brands: 'YES',
      stock: 'YES',
      quotations: 'OPTIONAL',
      sale_orders: 'NO',
      purchase_orders: 'OPTIONAL',
      dispatch: 'NO',
      transport: 'NO',
      companies: 'OPTIONAL',
    },
    customFields: ['barcode', 'hsnCode'],
  },
  {
    code: 'grocery',
    name: 'Grocery / Supermarket',
    icon: 'ShoppingCart',
    description: 'Weight-based items, barcode POS, fast checkout & purchase orders',
    modules: {
      dashboard: 'YES',
      billing: 'YES',
      bills: 'YES',
      invoices: 'YES',
      clients: 'YES',
      reports: 'YES',
      users: 'YES',
      settings: 'YES',
      products: 'YES',
      brands: 'YES',
      stock: 'YES',
      quotations: 'NO',
      sale_orders: 'NO',
      purchase_orders: 'YES',
      dispatch: 'NO',
      transport: 'NO',
      companies: 'OPTIONAL',
    },
    customFields: ['barcode', 'expiryDate', 'hsnCode'],
  },
  {
    code: 'electrical',
    name: 'Electrical / Lighting / Hardware',
    icon: 'Lightbulb',
    description: 'Brands, model numbers, warranty tracking, HSN & quotations',
    modules: {
      dashboard: 'YES',
      billing: 'YES',
      bills: 'YES',
      invoices: 'YES',
      clients: 'YES',
      reports: 'YES',
      users: 'YES',
      settings: 'YES',
      products: 'YES',
      brands: 'YES',
      stock: 'YES',
      quotations: 'YES',
      sale_orders: 'YES',
      purchase_orders: 'YES',
      dispatch: 'OPTIONAL',
      transport: 'NO',
      companies: 'OPTIONAL',
    },
    customFields: ['modelNo', 'warrantyMonths', 'hsnCode'],
  },
  {
    code: 'pharmacy',
    name: 'Pharmacy / Medical',
    icon: 'Pill',
    description: 'Batch numbers, expiry alerts, drug schedule & rack location',
    modules: {
      dashboard: 'YES',
      billing: 'YES',
      bills: 'YES',
      invoices: 'YES',
      clients: 'YES',
      reports: 'YES',
      users: 'YES',
      settings: 'YES',
      products: 'YES',
      brands: 'YES',
      stock: 'YES',
      quotations: 'NO',
      sale_orders: 'NO',
      purchase_orders: 'YES',
      dispatch: 'NO',
      transport: 'NO',
      companies: 'OPTIONAL',
    },
    customFields: ['batchNo', 'expiryDate', 'drugSchedule', 'rackLocation', 'hsnCode'],
  },
  {
    code: 'textile',
    name: 'Textile / Garments',
    icon: 'Shirt',
    description: 'Size & color variants, design numbers, quotations & sale orders',
    modules: {
      dashboard: 'YES',
      billing: 'YES',
      bills: 'YES',
      invoices: 'YES',
      clients: 'YES',
      reports: 'YES',
      users: 'YES',
      settings: 'YES',
      products: 'YES',
      brands: 'YES',
      stock: 'YES',
      quotations: 'YES',
      sale_orders: 'YES',
      purchase_orders: 'YES',
      dispatch: 'OPTIONAL',
      transport: 'NO',
      companies: 'OPTIONAL',
    },
    customFields: ['size', 'color', 'designNo', 'hsnCode'],
  },
  {
    code: 'wholesale',
    name: 'Wholesale / Distribution',
    icon: 'Truck',
    description: 'Tiered pricing, credit limits, dispatch hub, transport & e-way bill',
    modules: {
      dashboard: 'YES',
      billing: 'YES',
      bills: 'YES',
      invoices: 'YES',
      clients: 'YES',
      reports: 'YES',
      users: 'YES',
      settings: 'YES',
      products: 'YES',
      brands: 'YES',
      stock: 'YES',
      quotations: 'YES',
      sale_orders: 'YES',
      purchase_orders: 'YES',
      dispatch: 'YES',
      transport: 'YES',
      companies: 'YES',
    },
    customFields: ['hsnCode', 'barcode'],
  },
  {
    code: 'manufacturing',
    name: 'Manufacturing / Industry',
    icon: 'Factory',
    description: 'Raw materials vs finished goods, batch production, dispatch & logistics',
    modules: {
      dashboard: 'YES',
      billing: 'YES',
      bills: 'YES',
      invoices: 'YES',
      clients: 'YES',
      reports: 'YES',
      users: 'YES',
      settings: 'YES',
      products: 'YES',
      brands: 'YES',
      stock: 'YES',
      quotations: 'YES',
      sale_orders: 'YES',
      purchase_orders: 'YES',
      dispatch: 'YES',
      transport: 'YES',
      companies: 'YES',
    },
    customFields: ['itemType', 'batchNo', 'hsnCode'],
  },
  {
    code: 'service',
    name: 'Service Business (No Stock)',
    icon: 'Wrench',
    description: 'Service items, GST quotations, invoices & recurring billing without stock',
    modules: {
      dashboard: 'YES',
      billing: 'YES',
      bills: 'YES',
      invoices: 'YES',
      clients: 'YES',
      reports: 'YES',
      users: 'YES',
      settings: 'YES',
      products: 'NO',
      brands: 'NO',
      stock: 'NO',
      quotations: 'YES',
      sale_orders: 'OPTIONAL',
      purchase_orders: 'NO',
      dispatch: 'NO',
      transport: 'NO',
      companies: 'OPTIONAL',
    },
    customFields: ['hsnCode'],
  },
  {
    code: 'other',
    name: 'Others (Custom Modules)',
    icon: 'SlidersHorizontal',
    description: 'Pick your exact modules manually to fit any business workflow',
    modules: {
      dashboard: 'YES',
      billing: 'YES',
      bills: 'YES',
      invoices: 'YES',
      clients: 'YES',
      reports: 'YES',
      users: 'YES',
      settings: 'YES',
      products: 'OPTIONAL',
      brands: 'OPTIONAL',
      stock: 'OPTIONAL',
      quotations: 'OPTIONAL',
      sale_orders: 'OPTIONAL',
      purchase_orders: 'OPTIONAL',
      dispatch: 'OPTIONAL',
      transport: 'OPTIONAL',
      companies: 'OPTIONAL',
    },
    customFields: ['hsnCode'],
  },
];

export interface PlanCatalogItem {
  code: 'starter' | 'business' | 'enterprise';
  name: string;
  description: string;
  isPopular: boolean;
  prices: {
    MONTHLY: number;
    YEARLY: number;
    ONE_TIME: number;
    AMC_YEARLY: number;
  };
  features: Record<string, string>;
}

export const PLANS_CATALOG: PlanCatalogItem[] = [
  {
    code: 'starter',
    name: 'Starter',
    description: 'For small retail shops & single-counter businesses',
    isPopular: false,
    prices: {
      MONTHLY: 499,
      YEARLY: 4999,
      ONE_TIME: 14999,
      AMC_YEARLY: 2999,
    },
    features: {
      max_companies: '1',
      max_users: '2',
      max_products: '500',
      max_bills_per_month: '300',
      module_quotations: 'false',
      module_sale_orders: 'false',
      module_purchase_orders: 'false',
      module_dispatch: 'false',
      module_transport: 'false',
      reports_level: 'basic',
      activity_log_days: '0',
      barcode_thermal_print: 'true',
      whatsapp_share: 'false',
      api_access: 'false',
      custom_branding: 'false',
      support_level: 'Email',
    },
  },
  {
    code: 'business',
    name: 'Business',
    description: 'Most popular for growing shops, wholesalers & distributors',
    isPopular: true,
    prices: {
      MONTHLY: 999,
      YEARLY: 9999,
      ONE_TIME: 29999,
      AMC_YEARLY: 4999,
    },
    features: {
      max_companies: '3',
      max_users: '10',
      max_products: '-1',
      max_bills_per_month: '-1',
      module_quotations: 'true',
      module_sale_orders: 'true',
      module_purchase_orders: 'true',
      module_dispatch: 'true',
      module_transport: 'false',
      reports_level: 'advanced',
      activity_log_days: '30',
      barcode_thermal_print: 'true',
      whatsapp_share: 'true',
      api_access: 'false',
      custom_branding: 'false',
      support_level: 'Email + Chat',
    },
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    description: 'Unlimited scale for multi-branch chains & industries',
    isPopular: false,
    prices: {
      MONTHLY: 1999,
      YEARLY: 19999,
      ONE_TIME: 59999,
      AMC_YEARLY: 9999,
    },
    features: {
      max_companies: '-1',
      max_users: '-1',
      max_products: '-1',
      max_bills_per_month: '-1',
      module_quotations: 'true',
      module_sale_orders: 'true',
      module_purchase_orders: 'true',
      module_dispatch: 'true',
      module_transport: 'true',
      reports_level: 'advanced_export_scheduled',
      activity_log_days: '-1',
      barcode_thermal_print: 'true',
      whatsapp_share: 'true',
      api_access: 'true',
      custom_branding: 'true',
      support_level: 'Priority + Phone',
    },
  },
];

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function isValidGstin(gstin?: string | null): boolean {
  if (!gstin || !gstin.trim()) return true; // optional
  return GSTIN_REGEX.test(gstin.trim().toUpperCase());
}

export function computeTrialState(
  status: string,
  trialEnd?: Date | string | null,
  now: Date = new Date()
) {
  const end = trialEnd ? new Date(trialEnd) : null;
  const msLeft = end ? end.getTime() - now.getTime() : 0;
  const daysLeft = end ? Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24))) : 0;
  const isTrialExpired = status === 'TRIALING' && end !== null && end.getTime() <= now.getTime();
  const isReadOnly = status === 'EXPIRED' || status === 'CANCELLED' || isTrialExpired;

  return {
    daysLeft,
    isTrialExpired,
    isReadOnly,
  };
}
