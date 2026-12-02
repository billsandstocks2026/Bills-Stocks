import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Printer,
  ShieldCheck,
  WifiOff,
  BarChart3,
  Store,
  ShoppingCart,
  Lightbulb,
  Pill,
  Shirt,
  Truck,
  Factory,
  Wrench,
  SlidersHorizontal,
  Sparkles,
  Layers,
  FileText,
  PackageCheck,
  Building2,
  Zap,
  ChevronDown,
  ChevronUp,
  Globe,
  Headphones,
  Check,
  X,
  Menu,
  Receipt,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { VnaLogo } from '@/components/VnaLogo';
import { InstallAppButton } from '@/components/InstallAppPrompt';
import { useAuth } from '@/features/auth/AuthContext';
import { ZEONY_DETAILS } from '@/features/legal/LegalPages';
import { PUBLIC_CATEGORIES, PUBLIC_PLANS } from './catalog';

import { API_BASE } from '@/lib/apiClient';

const CATEGORY_ICON_MAP: Record<string, React.ReactNode> = {
  Store: <Store size={20} />,
  ShoppingCart: <ShoppingCart size={20} />,
  Lightbulb: <Lightbulb size={20} />,
  Pill: <Pill size={20} />,
  Shirt: <Shirt size={20} />,
  Truck: <Truck size={20} />,
  Factory: <Factory size={20} />,
  Wrench: <Wrench size={20} />,
  SlidersHorizontal: <SlidersHorizontal size={20} />,
};

interface NormalizedPlan {
  code: string;
  name: string;
  description: string;
  isPopular: boolean;
  gstPercent: number;
  prices: {
    MONTHLY: number;
    YEARLY: number;
    ONE_TIME: number;
    AMC_YEARLY: number;
  };
  features: Record<string, string>;
}

function normalizePlan(raw: any): NormalizedPlan {
  const priceMap: Record<string, number> = Array.isArray(raw.prices)
    ? Object.fromEntries(raw.prices.map((pr: any) => [pr.billingCycle, Number(pr.amountInr)]))
    : raw.prices || {};

  const featMap: Record<string, string> = Array.isArray(raw.features)
    ? Object.fromEntries(raw.features.map((f: any) => [f.featureKey, String(f.featureValue)]))
    : raw.features || {};

  return {
    code: String(raw.code),
    name: String(raw.name || raw.code),
    description: String(raw.description || raw.tagline || ''),
    isPopular: Boolean(raw.isPopular),
    gstPercent: Number(raw.gstPercent ?? 18),
    prices: {
      MONTHLY: Number(priceMap.MONTHLY ?? raw.monthly ?? 0),
      YEARLY: Number(priceMap.YEARLY ?? raw.yearly ?? 0),
      ONE_TIME: Number(priceMap.ONE_TIME ?? raw.oneTime ?? 0),
      AMC_YEARLY: Number(priceMap.AMC_YEARLY ?? raw.amcYearly ?? 0),
    },
    features: {
      max_companies: String(featMap.max_companies ?? raw.limits?.companies ?? '-1'),
      max_users: String(featMap.max_users ?? raw.limits?.users ?? '-1'),
      max_products: String(featMap.max_products ?? raw.limits?.products ?? '-1'),
      max_bills_per_month: String(featMap.max_bills_per_month ?? raw.limits?.billsPerMonth ?? '-1'),
      module_quotations: String(featMap.module_quotations ?? (raw.code === 'starter' ? 'false' : 'true')),
      module_sale_orders: String(featMap.module_sale_orders ?? (raw.code === 'starter' ? 'false' : 'true')),
      module_purchase_orders: String(featMap.module_purchase_orders ?? (raw.code === 'starter' ? 'false' : 'true')),
      module_dispatch: String(featMap.module_dispatch ?? (raw.code === 'starter' ? 'false' : 'true')),
      module_transport: String(featMap.module_transport ?? (raw.code === 'enterprise' ? 'true' : 'false')),
      whatsapp_share: String(featMap.whatsapp_share ?? (raw.code === 'starter' ? 'false' : 'true')),
      api_access: String(featMap.api_access ?? (raw.code === 'enterprise' ? 'true' : 'false')),
      custom_branding: String(featMap.custom_branding ?? (raw.code === 'enterprise' ? 'true' : 'false')),
      support_level: String(featMap.support_level ?? 'Email + Chat'),
      ...featMap,
    },
  };
}

const APP_SHOWCASE_TABS = [
  {
    id: 'pos',
    label: 'POS & Thermal Billing',
    icon: <Receipt size={15} />,
    title: 'Sub-Second Billing with Barcode, UPI & 80mm Print',
    subtitle:
      'Create GST or non-GST customer bills in seconds. Works seamlessly offline and syncs to your cloud ledger automatically.',
    bullets: [
      'Barcode / SKU / Voice-fast product search with keyboard shortcuts (/)',
      'Instant 58mm / 80mm thermal receipt & A4 PDF tax invoice',
      'Split payment mix across Cash, UPI & Card with automatic change calculation',
    ],
    stats: [
      { k: 'Bill #BS-2026-1042', v: '₹3,213.00', tag: 'Paid via UPI' },
      { k: 'CGST + SGST', v: '₹490.12', tag: 'Auto Computed' },
      { k: 'Print & Share', v: '80mm / PDF', tag: '1-Click Ready' },
    ],
  },
  {
    id: 'stock',
    label: 'Stock & Inventory',
    icon: <PackageCheck size={15} />,
    title: 'Real-Time Stock Ledger & Automated Reorder Alerts',
    subtitle:
      'Every sale, return, and purchase inward updates inventory immediately across all counters and branches.',
    bullets: [
      'Instant out-of-stock & low-stock alerts on your executive dashboard',
      'Batch & expiry tracking for Pharmacy/Grocery; model & warranty for Electrical',
      'Bulk brand discounts and price updates without re-entering stock',
    ],
    stats: [
      { k: 'Active SKUs', v: '1,248 Items', tag: 'Barcode Linked' },
      { k: 'Low Stock Alerts', v: '4 Items', tag: 'PO Ready' },
      { k: 'Stock Valuation', v: '₹14.8L', tag: 'Live Ledger' },
    ],
  },
  {
    id: 'orders',
    label: 'Orders & Dispatch',
    icon: <Truck size={15} />,
    title: 'Quotations, Sale Orders, Purchase Orders & LR Dispatch',
    subtitle:
      'Built for wholesalers and distributors — track orders from initial quotation to packed dispatch and lorry receipt.',
    bullets: [
      'Convert approved GST Quotations into Sale Orders & Invoices in 1 click',
      'Dispatch Hub verifies packing quantities before stock leaves your warehouse',
      'Generate Lorry Receipts (LR) with vehicle number, transporter & freight tracking',
    ],
    stats: [
      { k: 'Quote → Order', v: '1-Click', tag: 'Zero Re-entry' },
      { k: 'Dispatch Queue', v: '12 Orders', tag: 'Verified' },
      { k: 'LR / Freight', v: 'Tracked', tag: 'E-Way Ready' },
    ],
  },
  {
    id: 'gst',
    label: 'GST & Multi-Branch',
    icon: <BarChart3 size={15} />,
    title: 'Multi-Company GSTINs, Staff Roles & Audit Reports',
    subtitle:
      'Manage multiple branches or sister companies under one roof with isolated ledgers, role permissions, and GST exports.',
    bullets: [
      'Separate Cashiers, Managers, Accountants & Stock Keepers with role limits',
      'Instant CGST/SGST/IGST & HSN summaries ready for GSTR-1 filing',
      'Daily collection mix, brand share, and profit movement analytics',
    ],
    stats: [
      { k: 'Multi-GSTIN', v: 'Branch Switch', tag: 'Instant' },
      { k: 'Role Security', v: '5 Roles', tag: 'Granular ACL' },
      { k: 'GST Export', v: 'CSV / PDF', tag: 'Auditor Ready' },
    ],
  },
];

const SOFTWARE_MODULES = [
  {
    icon: <Zap size={20} />,
    title: 'Fast POS & Thermal Billing',
    desc: 'Generate GST & non-GST bills in seconds with barcode scanning, 58mm/80mm thermal receipts, and A4 PDF invoices.',
    badge: 'Core POS',
  },
  {
    icon: <FileText size={20} />,
    title: 'Quotations & Sale Orders',
    desc: 'Send professional GST estimates, track approvals, and convert quotations into sale orders or invoices in one click.',
    badge: 'B2B Sales',
  },
  {
    icon: <PackageCheck size={20} />,
    title: 'Stock Ledger & Alerts',
    desc: 'Live inventory tracking across every bill, purchase receipt, and manual adjustment with automated reorder alerts.',
    badge: 'Inventory',
  },
  {
    icon: <Truck size={20} />,
    title: 'Dispatch Hub & LR Transport',
    desc: 'Manage packing checklists, delivery challans, lorry receipts (LR), vehicle details, and freight tracking.',
    badge: 'Logistics',
  },
  {
    icon: <Layers size={20} />,
    title: 'Purchase Orders & Suppliers',
    desc: 'Create supplier POs, record inward stock, track pending vendor payables, and keep purchase prices updated.',
    badge: 'Procurement',
  },
  {
    icon: <Building2 size={20} />,
    title: 'Multi-Company & GSTINs',
    desc: 'Operate multiple branches, warehouses, or legal GST entities from a single login with isolated ledgers.',
    badge: 'Enterprise',
  },
  {
    icon: <ShieldCheck size={20} />,
    title: 'Role-Based Staff Control',
    desc: 'Assign granular permissions for Owners, Managers, Cashiers, Accountants, and Stock Keepers with audit logs.',
    badge: 'Security',
  },
  {
    icon: <BarChart3 size={20} />,
    title: 'GST Reports & Analytics',
    desc: 'Instant CGST/SGST/IGST summaries, HSN reports, daily collections, top-selling items, and CSV/Excel exports.',
    badge: 'Analytics',
  },
];

const FAQS = [
  {
    q: 'How does the 14-day free trial work?',
    a: 'Sign up in 60 seconds with your business category — no credit card required. You get full access to explore billing, stock, and your category modules for 14 days.',
  },
  {
    q: 'What does category-based software login mean?',
    a: 'When you choose your industry (e.g., Retail, Grocery, Pharmacy, Electrical, Wholesale, Manufacturing), Bills & Stocks automatically enables the exact modules and product fields your business needs — keeping your workspace clean and fast.',
  },
  {
    q: 'Can I use Bills & Stocks without internet?',
    a: 'Yes! Our offline-first engine stores bills and product catalogs locally in your browser and automatically syncs with your cloud PostgreSQL database when internet returns.',
  },
  {
    q: 'Are the plans shown here synced with Super Admin?',
    a: 'Yes. Every plan price, GST rate, usage limit, and module toggle configured in the Platform Super Admin portal updates live on this website and on the pricing page.',
  },
  {
    q: 'Can I upgrade or switch plans anytime?',
    a: 'Yes. You can upgrade or switch between Monthly, Yearly, and One-Time licences right from Plans & Billing inside the app via Cashfree UPI, Cards, or NetBanking.',
  },
];

export const LandingPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY' | 'ONE_TIME'>('MONTHLY');
  const [rawPlans, setRawPlans] = useState<any[]>(PUBLIC_PLANS);
  const [plansLoading, setPlansLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [previewCat, setPreviewCat] = useState(0);
  const [showcaseTab, setShowcaseTab] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadPlans = () => {
    setPlansLoading(true);
    fetch(`${API_BASE}/public/plans?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.plans?.length) setRawPlans(d.plans);
      })
      .catch(() => {
        // Fallback to PUBLIC_PLANS silently
      })
      .finally(() => setPlansLoading(false));
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const plans = useMemo(() => rawPlans.map(normalizePlan), [rawPlans]);
  const activePreview = PUBLIC_CATEGORIES[previewCat] || PUBLIC_CATEGORIES[0];
  const activeShowcase = APP_SHOWCASE_TABS[showcaseTab] || APP_SHOWCASE_TABS[0];

  const fmtLimit = (val: string) => (val === '-1' || val === 'Unlimited' ? 'Unlimited' : val);

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 flex flex-col selection:bg-blue-600 selection:text-white">
      {/* Sticky Glass Navbar */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/website" className="flex items-center gap-2.5 shrink-0">
            <VnaLogo size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#about" className="hover:text-blue-600 transition-colors">About</a>
            <a href="#showcase" className="hover:text-blue-600 transition-colors">Live Tour</a>
            <a href="#features" className="hover:text-blue-600 transition-colors">Modules</a>
            <a href="#categories" className="hover:text-blue-600 transition-colors">Industries</a>
            <a href="#plans" className="hover:text-blue-600 transition-colors">Plans (INR)</a>
            <a href="#contact" className="hover:text-blue-600 transition-colors">Contact Us</a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <InstallAppButton compact />
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Sign Out
                </button>
                <Link
                  to="/dashboard"
                  className="px-4 py-2 text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg shadow-sm transition-all hover:-translate-y-0.5 flex items-center gap-1.5"
                >
                  <span>Open App</span>
                  <ArrowRight size={15} />
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-2 text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 flex items-center gap-1.5"
                >
                  <span>Start 14-Day Trial</span>
                  <ArrowRight size={15} />
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden shrink-0">
            {user ? (
              <Link
                to="/dashboard"
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
              >
                Open App
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
              >
                Login
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 text-sm font-medium animate-fade-up">
            <div className="grid grid-cols-2 gap-2 text-slate-700">
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-lg hover:bg-slate-50">About</a>
              <a href="#showcase" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-lg hover:bg-slate-50">Live Tour</a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-lg hover:bg-slate-50">Modules</a>
              <a href="#categories" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-lg hover:bg-slate-50">Industries</a>
              <a href="#plans" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-lg hover:bg-slate-50">Plans (INR)</a>
              <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-lg hover:bg-slate-50">Contact Us</Link>
              <Link to="/terms" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-lg hover:bg-slate-50">Terms</Link>
              <Link to="/refund-policy" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-lg hover:bg-slate-50">Refunds</Link>
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              <InstallAppButton className="w-full" />
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                    className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-700 font-semibold text-xs"
                  >
                    Sign Out
                  </button>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 py-2.5 rounded-lg bg-emerald-600 text-white text-center font-semibold text-xs"
                  >
                    Open App
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-700 text-center font-semibold text-xs"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 py-2.5 rounded-lg bg-blue-600 text-white text-center font-semibold text-xs"
                  >
                    Start Free Trial
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-10 sm:py-16 md:py-24 px-4 sm:px-6 bg-gradient-to-b from-blue-50/80 via-white to-slate-50 border-b border-slate-200/80">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-400/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-indigo-400/10 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5 sm:space-y-6 animate-fade-up text-center lg:text-left flex flex-col items-center lg:items-start">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-600/10 border border-blue-600/20 text-[11px] sm:text-xs font-bold text-blue-700">
              <Sparkles size={14} className="text-blue-600 shrink-0" />
              <span>14-Day Free Trial • No Credit Card Required</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold tracking-tight leading-[1.12] text-slate-900">
              Smart GST Billing &amp; Stock Control for{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 bg-clip-text text-transparent">
                Every Indian Business
              </span>
            </h1>

            <p className="text-sm sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              <strong>Bills &amp; Stocks</strong> automatically shapes itself around your business category —
              Retail, Grocery, Pharmacy, Electrical, Textile, Wholesale, or Manufacturing. Print 80mm thermal
              bills offline, track live stock, and file GST with confidence.
            </p>

            <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link
                to="/signup"
                className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5"
              >
                <span>Start 14-Day Free Trial</span>
                <ArrowRight size={17} />
              </Link>
              <a
                href="#plans"
                className="px-6 py-3.5 bg-white border border-slate-300 hover:border-blue-500 hover:text-blue-600 text-slate-800 text-sm font-bold rounded-xl text-center transition-all hover:-translate-y-0.5 shadow-xs"
              >
                Explore Plans &amp; Pricing
              </a>
            </div>

            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs font-medium text-slate-600 justify-items-center lg:justify-items-start">
              <div className="flex items-center gap-1.5">
                <WifiOff size={15} className="text-blue-600 shrink-0" />
                <span>Offline Ready</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Printer size={15} className="text-indigo-600 shrink-0" />
                <span>58/80mm &amp; A4</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
                <span>CGST / SGST / IGST</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Globe size={15} className="text-amber-600 shrink-0" />
                <span>Cloud Multi-Branch</span>
              </div>
            </div>
          </div>

          {/* Floating Interactive Software Preview */}
          <div className="lg:col-span-6 animate-float">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xl shadow-slate-900/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                  <span className="ml-1.5 text-[11px] sm:text-xs font-mono text-slate-400 truncate">billsandstocks.app/dashboard</span>
                </div>
                <span className="text-[10px] sm:text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold shrink-0">
                  ● Live Cloud Sync
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="p-2.5 sm:p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 transition-transform hover:-translate-y-0.5">
                  <div className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-slate-500">Today&apos;s Sales</div>
                  <div className="font-display text-sm sm:text-lg font-extrabold text-slate-900 mt-0.5">₹48,920</div>
                  <div className="text-[9px] sm:text-[10px] font-semibold text-emerald-600 mt-0.5">+18.4%</div>
                </div>
                <div className="p-2.5 sm:p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 transition-transform hover:-translate-y-0.5">
                  <div className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-slate-500">GST Summary</div>
                  <div className="font-display text-sm sm:text-lg font-extrabold text-slate-900 mt-0.5">₹7,462</div>
                  <div className="text-[9px] sm:text-[10px] font-semibold text-blue-600 mt-0.5">CGST + SGST</div>
                </div>
                <div className="p-2.5 sm:p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 transition-transform hover:-translate-y-0.5">
                  <div className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-slate-500">Stock Alerts</div>
                  <div className="font-display text-sm sm:text-lg font-extrabold text-amber-600 mt-0.5">4 Items</div>
                  <div className="text-[9px] sm:text-[10px] font-semibold text-slate-500 mt-0.5">Auto PO Ready</div>
                </div>
              </div>

              <div className="p-3.5 sm:p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                  <span className="font-bold text-slate-800">Category Auto-Configuration:</span>
                  <span className="text-[11px] text-blue-700 font-bold">{activePreview.name}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PUBLIC_CATEGORIES.slice(0, 6).map((cat, idx) => (
                    <button
                      key={cat.code}
                      type="button"
                      onClick={() => setPreviewCat(idx)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                        previewCat === idx
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-400 hover:text-blue-600'
                      }`}
                    >
                      {cat.name.split('/')[0].trim()}
                    </button>
                  ))}
                </div>
                <div className="pt-2 border-t border-blue-100 text-xs space-y-2">
                  <p className="text-slate-600">{activePreview.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {activePreview.highlights.map((h) => (
                      <span
                        key={h}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-blue-200 text-blue-700 text-[11px] font-semibold"
                      >
                        <Check size={11} /> {h}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Bills & Stocks */}
      <section id="about" className="py-12 sm:py-20 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-4 text-center lg:text-left">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">About the Software</span>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
              Built for Real Indian Shops, Distributors &amp; Multi-Branch Chains
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Most billing software forces every business into one rigid screen — cluttering retail counters
              with factory fields or leaving wholesalers without dispatch &amp; lorry receipt (LR) tracking.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              <strong>Bills &amp; Stocks</strong> gives you an offline-first POS, real-time stock ledger,
              automated GST (CGST/SGST/IGST) invoicing, brand-wise discounts, and multi-company branch
              control — tailored automatically to your business category on signup.
            </p>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            {[
              { value: '9+', label: 'Business Categories', sub: 'Auto-enabled modules & fields' },
              { value: '100%', label: 'GST Compliant', sub: 'HSN/SAC, 58/80mm & A4 PDF' },
              { value: 'Offline', label: 'First Engine', sub: 'Zero downtime if Wi-Fi drops' },
              { value: '14 Days', label: 'Free Trial', sub: 'Full access, ₹0 upfront' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all space-y-1"
              >
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-blue-600">{stat.value}</div>
                <div className="text-sm font-bold text-slate-900">{stat.label}</div>
                <div className="text-xs text-slate-500">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Live Application Tour */}
      <section id="showcase" className="py-16 sm:py-20 px-4 sm:px-6 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">Inside the App</span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Explore Every Workflow in One Place
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Switch tabs to see how Bills &amp; Stocks handles billing, stock, dispatch, and GST reporting.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:justify-center gap-2 mb-8">
            {APP_SHOWCASE_TABS.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setShowcaseTab(idx)}
                className={`px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-all ${
                  showcaseTab === idx
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20 -translate-y-0.5'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>

          <div
            key={activeShowcase.id}
            className="rounded-3xl border border-slate-200 bg-slate-50/70 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-fade-up"
          >
            <div className="lg:col-span-7 space-y-4">
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">{activeShowcase.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{activeShowcase.subtitle}</p>
              <ul className="space-y-2.5 pt-1">
                {activeShowcase.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 font-medium">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline"
                >
                  <span>Try {activeShowcase.label} free for 14 days</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 gap-3">
              {activeShowcase.stats.map((st) => (
                <div
                  key={st.k}
                  className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500">{st.k}</div>
                    <div className="font-display text-lg font-extrabold text-slate-900 mt-0.5">{st.v}</div>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                    {st.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Software Modules */}
      <section id="features" className="py-16 sm:py-20 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">Complete Suite</span>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            Every Module Working Together in Real Time
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Only the modules relevant to your category are activated — zero clutter for your staff.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SOFTWARE_MODULES.map((m) => (
            <div
              key={m.title}
              className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-lg hover:-translate-y-1 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    {m.icon}
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {m.badge}
                  </span>
                </div>
                <h3 className="font-display font-bold text-sm text-slate-900">{m.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{m.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories Section */}
      <section id="categories" className="py-16 sm:py-20 px-4 sm:px-6 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">Industry Solutions</span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Tailored for Your Shop or Industry
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Pick your business category during signup — Bills &amp; Stocks configures your modules and product fields automatically.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {PUBLIC_CATEGORIES.map((cat) => (
              <div
                key={cat.code}
                className="bg-slate-50/70 border border-slate-200 rounded-2xl p-5 hover:bg-white hover:border-blue-400 hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center mb-3">
                  {CATEGORY_ICON_MAP[cat.icon]}
                </div>
                <h3 className="font-display font-bold text-base text-slate-900">{cat.name}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{cat.description}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {cat.highlights.map((h) => (
                    <span
                      key={h}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-medium"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Super-Admin Synced Plans & Pricing Section */}
      <section id="plans" className="py-16 sm:py-20 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-blue-600">
            <span>Live Plans &amp; Pricing</span>
            <button
              type="button"
              onClick={loadPlans}
              className="p-1 rounded hover:bg-blue-50 text-blue-600"
              title="Refresh latest plans from Super Admin"
            >
              <RefreshCw size={12} className={plansLoading ? 'animate-spin' : ''} />
            </button>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            Transparent Plans Synced Directly with Platform Admin
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Start with a 14-day free trial. Prices exclusive of applicable GST.
          </p>
        </div>

        {/* Billing Cycle Toggle */}
        <div className="flex justify-center mb-10">
          <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex p-1 rounded-xl bg-slate-200/70 border border-slate-200 text-[11px] sm:text-xs font-bold gap-1">
            {(
              [
                ['MONTHLY', 'Monthly'],
                ['YEARLY', 'Yearly (-17%)'],
                ['ONE_TIME', 'One-Time'],
              ] as const
            ).map(([cycle, label]) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setBillingCycle(cycle)}
                className={`px-2 sm:px-4 py-2 rounded-lg transition-all text-center truncate ${
                  billingCycle === cycle
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const price = plan.prices[billingCycle];
            const f = plan.features;
            const moduleList = [
              ['GST Quotations', f.module_quotations === 'true'],
              ['Sale & Purchase Orders', f.module_sale_orders === 'true'],
              ['Dispatch Hub', f.module_dispatch === 'true'],
              ['Transportation / LR', f.module_transport === 'true'],
              ['WhatsApp Invoice Share', f.whatsapp_share === 'true'],
              ['API Access & Custom Branding', f.api_access === 'true' || f.custom_branding === 'true'],
            ] as const;

            return (
              <div
                key={plan.code}
                className={`rounded-2xl p-6 border flex flex-col justify-between transition-all hover:-translate-y-1 ${
                  plan.isPopular
                    ? 'border-blue-600 bg-white shadow-xl shadow-blue-600/10 ring-1 ring-blue-600/20'
                    : 'border-slate-200 bg-white shadow-xs hover:shadow-md'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-extrabold text-slate-900">{plan.name}</h3>
                    {plan.isPopular && (
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-600 text-white">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 min-h-[2rem]">{plan.description}</p>

                  <div className="mt-5 pb-5 border-b border-slate-100">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
                        ₹{price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {billingCycle === 'MONTHLY'
                          ? '/ month'
                          : billingCycle === 'YEARLY'
                          ? '/ year'
                          : 'one-time'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      + {plan.gstPercent}% GST
                      {billingCycle === 'ONE_TIME' &&
                        ` • Optional AMC ₹${plan.prices.AMC_YEARLY.toLocaleString('en-IN')}/yr`}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 py-4 border-b border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Companies</span>
                      <strong className="text-slate-900">{fmtLimit(f.max_companies)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Staff Users</span>
                      <strong className="text-slate-900">{fmtLimit(f.max_users)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Products</span>
                      <strong className="text-slate-900">{fmtLimit(f.max_products)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Bills / Month</span>
                      <strong className="text-slate-900">{fmtLimit(f.max_bills_per_month)}</strong>
                    </div>
                  </div>

                  <ul className="mt-4 space-y-2.5 text-xs">
                    {moduleList.map(([label, included]) => (
                      <li key={label} className="flex items-center gap-2">
                        {included ? (
                          <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        ) : (
                          <X size={14} className="text-slate-300 shrink-0" />
                        )}
                        <span className={included ? 'text-slate-700 font-medium' : 'text-slate-400'}>{label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={`/signup?plan=${plan.code}&cycle=${billingCycle}`}
                  className={`mt-7 w-full py-3 rounded-xl text-center text-sm font-bold transition-all ${
                    plan.isPopular
                      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  Start 14-Day Free Trial
                </Link>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-8">
          <Link to="/pricing" className="text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline">
            View detailed feature comparison matrix →
          </Link>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 sm:py-20 px-4 sm:px-6 bg-white border-t border-slate-200/80">
        <div className="max-w-4xl mx-auto w-full">
          <div className="text-center mb-10">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">FAQ</span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="rounded-2xl border border-slate-200 bg-slate-50/50 overflow-hidden transition-all">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-sm font-bold text-slate-900 hover:bg-slate-100/70 transition-colors"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <ChevronUp size={16} className="text-blue-600 shrink-0" />
                    ) : (
                      <ChevronDown size={16} className="text-slate-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-200/70 pt-3 bg-white animate-fade-up">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact Us Section (Zeony Technologies) */}
      <section id="contact" className="py-14 sm:py-16 px-4 sm:px-6 bg-slate-50 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600">Contact Us</span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
              Operated by {ZEONY_DETAILS.company}
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              All products &amp; subscriptions are priced in Indian Rupees (INR / ₹). Reach out for sales, onboarding, or billing support.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-start gap-3">
              <MapPin size={20} className="text-blue-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Registered Office</div>
                <div className="font-bold text-sm text-slate-900 mt-1">{ZEONY_DETAILS.company}</div>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{ZEONY_DETAILS.address}</p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-start gap-3">
              <Mail size={20} className="text-blue-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Email &amp; Website</div>
                <a href={`mailto:${ZEONY_DETAILS.email}`} className="font-bold text-sm text-blue-600 hover:underline mt-1 block">
                  {ZEONY_DETAILS.email}
                </a>
                <a href={ZEONY_DETAILS.website} target="_blank" rel="noopener noreferrer" className="text-xs text-slate-600 hover:text-blue-600 mt-1 block">
                  www.zeonytechnologies.com
                </a>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-start gap-3 sm:col-span-2 lg:col-span-1">
              <Phone size={20} className="text-blue-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Phone &amp; Support</div>
                <a href="tel:+916382654365" className="font-bold text-sm text-slate-900 hover:text-blue-600 mt-1 block">
                  {ZEONY_DETAILS.phone}
                </a>
                <Link to="/contact" className="text-xs font-semibold text-blue-600 hover:underline mt-1 inline-flex items-center gap-1">
                  Open Contact Form <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="px-4 sm:px-6 py-16 bg-white">
        <div className="max-w-5xl mx-auto rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 p-8 sm:p-12 text-center space-y-5 shadow-2xl shadow-blue-600/20">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold">
            <Headphones size={14} /> Ready in 60 Seconds
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Start Your 14-Day Free Trial Today
          </h2>
          <p className="text-sm text-blue-100 max-w-xl mx-auto">
            Pick your business category, explore pre-configured modules, and print your first GST invoice in minutes.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
            <Link
              to="/signup"
              className="px-6 py-3 rounded-xl bg-white text-blue-700 font-bold text-sm hover:bg-slate-100 transition-all hover:-translate-y-0.5"
            >
              Start Free Trial
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 rounded-xl bg-blue-950/35 border border-white/30 text-white font-semibold text-sm hover:bg-blue-950/55 transition-all"
            >
              Business Login
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-10 px-4 sm:px-6 border-t border-slate-200 bg-slate-950 text-xs text-slate-400 text-center md:text-left">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-800/80">
          <div className="space-y-3 md:col-span-2 flex flex-col items-center md:items-start">
            <div className="inline-block rounded-xl bg-white/95 px-3 py-1.5">
              <VnaLogo size="sm" />
            </div>
            <p className="text-xs text-slate-400 max-w-md leading-relaxed">
              Bills &amp; Stocks is an offline-first, category-adaptive GST billing, inventory, dispatch, and multi-branch management platform by <strong>{ZEONY_DETAILS.company}</strong>. All plans &amp; services priced in INR (₹).
            </p>
            <p className="text-[11px] text-slate-500">
              {ZEONY_DETAILS.address} • {ZEONY_DETAILS.phone} • {ZEONY_DETAILS.email}
            </p>
          </div>
          <div className="space-y-2">
            <div className="text-white font-semibold">Product</div>
            <div className="flex flex-col gap-1.5">
              <Link to="/website" className="hover:text-white transition-colors">Website Home</Link>
              <Link to="/pricing" className="hover:text-white transition-colors">Plans &amp; Pricing (INR)</Link>
              <Link to="/signup" className="hover:text-white transition-colors">Start 14-Day Free Trial</Link>
              <Link to="/login" className="hover:text-white transition-colors">Business Login</Link>
            </div>
          </div>
          <div className="space-y-2">
            <div className="text-white font-semibold">Policies &amp; Support</div>
            <div className="flex flex-col gap-1.5">
              <Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link>
              <Link to="/terms" className="hover:text-white transition-colors">Terms &amp; Conditions</Link>
              <Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
              <Link to="/refund-policy" className="hover:text-white transition-colors">Refunds &amp; Cancellations</Link>
              <Link to="/superadmin/login" className="hover:text-white transition-colors">Platform Admin</Link>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <p>© {new Date().getFullYear()} {ZEONY_DETAILS.company} • Bills &amp; Stocks. All rights reserved.</p>
          <p>GST Ready • INR (₹) Pricing • Cloud Multi-Tenant</p>
        </div>
      </footer>
    </div>
  );
};
