export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function isValidGstin(gstin?: string): boolean {
  if (!gstin || !gstin.trim()) return true;
  return GSTIN_REGEX.test(gstin.trim().toUpperCase());
}

export const INDIAN_STATES: { name: string; code: string }[] = [
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Assam', code: '18' },
  { name: 'Bihar', code: '10' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Delhi', code: '07' },
  { name: 'Goa', code: '30' },
  { name: 'Gujarat', code: '24' },
  { name: 'Haryana', code: '06' },
  { name: 'Himachal Pradesh', code: '02' },
  { name: 'Jharkhand', code: '20' },
  { name: 'Karnataka', code: '29' },
  { name: 'Kerala', code: '32' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Odisha', code: '21' },
  { name: 'Punjab', code: '03' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Telangana', code: '36' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'Uttarakhand', code: '05' },
  { name: 'West Bengal', code: '19' },
];

export interface PublicCategory {
  code:
    | 'retail'
    | 'grocery'
    | 'electrical'
    | 'pharmacy'
    | 'textile'
    | 'wholesale'
    | 'manufacturing'
    | 'service'
    | 'other';
  name: string;
  description: string;
  icon: string;
  highlights: string[];
}

export const PUBLIC_CATEGORIES: PublicCategory[] = [
  {
    code: 'retail',
    name: 'Retail / General Store',
    description: 'Fast POS billing, barcode scan, thermal printer & daily stock.',
    icon: 'Store',
    highlights: ['POS Billing', 'Barcode Scan', 'Thermal Print'],
  },
  {
    code: 'grocery',
    name: 'Grocery / Supermarket',
    description: 'Weight-based items, fast checkout, purchase orders & expiry alerts.',
    icon: 'ShoppingCart',
    highlights: ['Weight Items', 'Fast POS', 'Purchase Orders'],
  },
  {
    code: 'electrical',
    name: 'Electrical / Lighting / Hardware',
    description: 'Brand catalog, model numbers, warranty tracking & GST quotations.',
    icon: 'Lightbulb',
    highlights: ['Model & Warranty', 'Quotations', 'Sale Orders'],
  },
  {
    code: 'pharmacy',
    name: 'Pharmacy / Medical',
    description: 'Batch numbers, expiry alerts, drug schedule & rack location.',
    icon: 'Pill',
    highlights: ['Batch & Expiry', 'Drug Schedule', 'Rack Location'],
  },
  {
    code: 'textile',
    name: 'Textile / Garments',
    description: 'Size & color variants, design numbers, quotations & orders.',
    icon: 'Shirt',
    highlights: ['Size & Color', 'Design No.', 'Sale Orders'],
  },
  {
    code: 'wholesale',
    name: 'Wholesale / Distribution',
    description: 'Client price tiers, credit limits, dispatch hub, transport & e-way bill.',
    icon: 'Truck',
    highlights: ['Price Lists', 'Dispatch & LR', 'E-Way Bill'],
  },
  {
    code: 'manufacturing',
    name: 'Manufacturing / Industry',
    description: 'Raw materials vs finished goods, batch production & multi-company.',
    icon: 'Factory',
    highlights: ['Raw & Finished', 'Batch Production', 'Multi-Branch'],
  },
  {
    code: 'service',
    name: 'Service Business (No Stock)',
    description: 'Service items, GST quotations, invoices & recurring billing.',
    icon: 'Wrench',
    highlights: ['No Stock Needed', 'GST Invoices', 'Quotations'],
  },
  {
    code: 'other',
    name: 'Others (Custom Modules)',
    description: 'Choose your exact modules manually to match your workflow.',
    icon: 'SlidersHorizontal',
    highlights: ['Custom Modules', 'Flexible Setup', 'Any Industry'],
  },
];

export type BillingMode = 'MONTHLY' | 'YEARLY' | 'ONE_TIME';

export interface PublicPlan {
  code: 'starter' | 'business' | 'enterprise';
  name: string;
  tagline: string;
  isPopular?: boolean;
  monthly: number;
  yearly: number;
  oneTime: number;
  amcYearly: number;
  limits: {
    companies: string;
    users: string;
    products: string;
    billsPerMonth: string;
    quotationsAndOrders: string;
    purchaseOrders: string;
    dispatchHub: string;
    transportation: string;
    reports: string;
    activityLogs: string;
    barcodeThermal: string;
    whatsappSms: string;
    apiAndBranding: string;
    support: string;
  };
}

export const PUBLIC_PLANS: PublicPlan[] = [
  {
    code: 'starter',
    name: 'Starter',
    tagline: 'For small retail shops & single-counter stores',
    monthly: 499,
    yearly: 4999,
    oneTime: 14999,
    amcYearly: 2999,
    limits: {
      companies: '1',
      users: '2',
      products: '500',
      billsPerMonth: '300',
      quotationsAndOrders: 'No',
      purchaseOrders: 'No',
      dispatchHub: 'No',
      transportation: 'No',
      reports: 'Basic',
      activityLogs: 'No',
      barcodeThermal: 'Yes',
      whatsappSms: 'No',
      apiAndBranding: 'No',
      support: 'Email',
    },
  },
  {
    code: 'business',
    name: 'Business',
    tagline: 'Most popular for growing shops & wholesalers',
    isPopular: true,
    monthly: 999,
    yearly: 9999,
    oneTime: 29999,
    amcYearly: 4999,
    limits: {
      companies: '3',
      users: '10',
      products: 'Unlimited',
      billsPerMonth: 'Unlimited',
      quotationsAndOrders: 'Yes',
      purchaseOrders: 'Yes',
      dispatchHub: 'Yes',
      transportation: 'No',
      reports: 'Advanced',
      activityLogs: '30 days',
      barcodeThermal: 'Yes',
      whatsappSms: 'Yes',
      apiAndBranding: 'No',
      support: 'Email + Chat',
    },
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    tagline: 'For chains, distributors & industries',
    monthly: 1999,
    yearly: 19999,
    oneTime: 59999,
    amcYearly: 9999,
    limits: {
      companies: 'Unlimited',
      users: 'Unlimited',
      products: 'Unlimited',
      billsPerMonth: 'Unlimited',
      quotationsAndOrders: 'Yes',
      purchaseOrders: 'Yes',
      dispatchHub: 'Yes',
      transportation: 'Yes',
      reports: 'Advanced + Export + Scheduled',
      activityLogs: 'Unlimited',
      barcodeThermal: 'Yes',
      whatsappSms: 'Yes',
      apiAndBranding: 'Yes',
      support: 'Priority + Phone',
    },
  },
];

export const CUSTOMIZABLE_MODULES = [
  { key: 'products', label: 'Products & Brands' },
  { key: 'stock', label: 'Stock Ledger' },
  { key: 'quotations', label: 'GST Quotations' },
  { key: 'sale_orders', label: 'Sale Orders' },
  { key: 'purchase_orders', label: 'Purchase Orders' },
  { key: 'dispatch', label: 'Dispatch Hub' },
  { key: 'transport', label: 'Transportation / LR' },
  { key: 'companies', label: 'Multi-Company' },
];
