import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, isConfigured } from '@/lib/supabase';
import {
  ShopTenant,
  SubscriptionPlan,
  ShopSubscription,
  PaymentTransaction,
} from '@/types';
import {
  Building2,
  CreditCard,
  LayoutDashboard,
  Settings,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  AlertTriangle,
  IndianRupee,
  LogOut,
  Bell,
  Edit2,
  Package,
  Shield,
  RefreshCw,
  BarChart3,
  Zap,
  Star,
  Crown,
  Sliders,
  ExternalLink,
  Database,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { generateUUID } from '@/lib/uuid';

// ── Types & Constants ─────────────────────────────────────────────────────
type Tab = 'overview' | 'shops' | 'subscriptions' | 'payments' | 'plans' | 'settings';

const LOCAL_STORAGE_KEY = 'bills_stocks_master_admin_cache_v1';

export const MODULE_DEFINITIONS: { key: keyof SubscriptionPlan; label: string; group: string }[] = [
  { key: 'module_billing', label: 'POS Billing & Thermal Print', group: 'Core' },
  { key: 'module_inventory', label: 'Inventory & Stock Ledger', group: 'Core' },
  { key: 'module_clients', label: 'Client & Supplier Records', group: 'Core' },
  { key: 'module_whatsapp', label: 'WhatsApp Bill Sharing', group: 'Core' },
  { key: 'module_purchase_orders', label: 'Purchase Orders', group: 'Operations' },
  { key: 'module_sale_orders', label: 'Sale Orders', group: 'Operations' },
  { key: 'module_quotations', label: 'GST Quotations', group: 'Operations' },
  { key: 'module_invoices', label: 'GST Tax Invoices', group: 'Operations' },
  { key: 'module_transport', label: 'Transport & Dispatch Hub', group: 'Logistics' },
  { key: 'module_reports', label: 'Analytics & GST Reports', group: 'Analytics' },
  { key: 'module_multi_company', label: 'Multi-Company / Multi-Branch', group: 'Enterprise' },
  { key: 'module_api_access', label: 'API / Tally Webhook Access', group: 'Enterprise' },
];

const DEFAULT_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan-starter',
    name: 'Starter',
    tier: 'starter',
    monthly_price: 999,
    yearly_price: 8999,
    onetime_price: 24999,
    max_users: 2,
    max_products: 500,
    max_terminals: 1,
    max_companies: 1,
    module_billing: true,
    module_inventory: true,
    module_clients: true,
    module_purchase_orders: false,
    module_sale_orders: false,
    module_quotations: false,
    module_invoices: false,
    module_transport: false,
    module_reports: false,
    module_multi_company: false,
    module_whatsapp: true,
    module_api_access: false,
    is_active: true,
  },
  {
    id: 'plan-professional',
    name: 'Professional',
    tier: 'professional',
    monthly_price: 2499,
    yearly_price: 22999,
    onetime_price: 59999,
    max_users: 5,
    max_products: -1,
    max_terminals: 3,
    max_companies: 1,
    module_billing: true,
    module_inventory: true,
    module_clients: true,
    module_purchase_orders: true,
    module_sale_orders: true,
    module_quotations: true,
    module_invoices: true,
    module_transport: true,
    module_reports: true,
    module_multi_company: false,
    module_whatsapp: true,
    module_api_access: false,
    is_active: true,
  },
  {
    id: 'plan-enterprise',
    name: 'Enterprise',
    tier: 'enterprise',
    monthly_price: 5999,
    yearly_price: 54999,
    onetime_price: 149999,
    max_users: -1,
    max_products: -1,
    max_terminals: -1,
    max_companies: -1,
    module_billing: true,
    module_inventory: true,
    module_clients: true,
    module_purchase_orders: true,
    module_sale_orders: true,
    module_quotations: true,
    module_invoices: true,
    module_transport: true,
    module_reports: true,
    module_multi_company: true,
    module_whatsapp: true,
    module_api_access: true,
    is_active: true,
  },
];

const PLAN_COLORS: Record<string, string> = {
  starter: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  professional: 'bg-blue-100 text-blue-800 border-blue-200',
  enterprise: 'bg-purple-100 text-purple-800 border-purple-200',
};

const PLAN_ICONS: Record<string, React.ReactNode> = {
  starter: <Zap size={13} />,
  professional: <Star size={13} />,
  enterprise: <Crown size={13} />,
};

const STATUS_STYLES: Record<string, string> = {
  trial: 'bg-yellow-100 text-yellow-800',
  active: 'bg-green-100 text-green-800',
  suspended: 'bg-orange-100 text-orange-800',
  expired: 'bg-red-100 text-red-800',
  cancelled: 'bg-gray-100 text-gray-600',
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  refunded: 'bg-blue-100 text-blue-800',
};

const fmt = (n: number) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

// ── Local Cache Helpers ───────────────────────────────────────────────────
interface LocalMasterCache {
  shops: ShopTenant[];
  plans: SubscriptionPlan[];
  subs: ShopSubscription[];
  payments: PaymentTransaction[];
}

function readLocalCache(): LocalMasterCache {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        shops: parsed.shops || [],
        plans: parsed.plans?.length ? parsed.plans : DEFAULT_PLANS,
        subs: parsed.subs || [],
        payments: parsed.payments || [],
      };
    }
  } catch { }
  return { shops: [], plans: DEFAULT_PLANS, subs: [], payments: [] };
}

function writeLocalCache(cache: LocalMasterCache) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cache));
  } catch { }
}

// ── Helper Components ─────────────────────────────────────────────────────
const StatCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  sub?: string;
}> = ({ label, value, icon, color, sub }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex items-center gap-4">
    <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${color}`}>{icon}</div>
    <div className="min-w-0">
      <div className="text-xs text-gray-500 font-medium truncate">{label}</div>
      <div className="text-xl font-bold text-gray-900">{value}</div>
      {sub && <div className="text-xs text-gray-400 truncate">{sub}</div>}
    </div>
  </div>
);

const Badge: React.FC<{ label: string; className?: string }> = ({ label, className }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold capitalize border ${className}`}
  >
    {label}
  </span>
);

// ── Main Master Admin Panel ───────────────────────────────────────────────
export const MasterAdminPanel: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab>('overview');
  const [shops, setShops] = useState<ShopTenant[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_PLANS);
  const [subs, setSubs] = useState<ShopSubscription[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingLocalFallback, setUsingLocalFallback] = useState(false);

  const [search, setSearch] = useState('');
  const [showShopModal, setShowShopModal] = useState(false);
  const [editShop, setEditShop] = useState<ShopTenant | null>(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedShopForPay, setSelectedShopForPay] = useState<ShopTenant | null>(null);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [managingSub, setManagingSub] = useState<{ shop: ShopTenant; sub?: ShopSubscription } | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const syncCache = useCallback(
    (nextShops: ShopTenant[], nextPlans: SubscriptionPlan[], nextSubs: ShopSubscription[], nextPayments: PaymentTransaction[]) => {
      writeLocalCache({ shops: nextShops, plans: nextPlans, subs: nextSubs, payments: nextPayments });
    },
    []
  );

  const load = useCallback(async () => {
    setLoading(true);
    if (!isConfigured || !navigator.onLine) {
      const cached = readLocalCache();
      setShops(cached.shops);
      setPlans(cached.plans);
      setSubs(cached.subs);
      setPayments(cached.payments);
      setUsingLocalFallback(true);
      setLoading(false);
      return;
    }

    try {
      const [sh, pl, sb, py] = await Promise.all([
        supabase.from('shop_tenants').select('*').order('created_at', { ascending: false }),
        supabase.from('subscription_plans').select('*').order('monthly_price'),
        supabase.from('shop_subscriptions').select('*').order('created_at', { ascending: false }),
        supabase.from('payment_transactions').select('*').order('created_at', { ascending: false }).limit(100),
      ]);

      // Detect if migration 021 hasn't been executed in Supabase yet
      if (sh.error || pl.error || sb.error || py.error) {
        const errCode = sh.error?.code || pl.error?.code || sb.error?.code || py.error?.code;
        console.warn('Master Admin Supabase notice:', sh.error || pl.error || sb.error || py.error);
        const cached = readLocalCache();
        setShops(cached.shops);
        setPlans(cached.plans);
        setSubs(cached.subs);
        setPayments(cached.payments);
        setUsingLocalFallback(true);
        if (errCode !== '42P01' && errCode !== 'PGRST205') {
          showToast('Cloud read restricted — using local cache', 'err');
        }
      } else {
        const loadedShops = (sh.data || []) as ShopTenant[];
        const loadedPlans = (pl.data?.length ? pl.data : DEFAULT_PLANS) as SubscriptionPlan[];
        const loadedSubs = ((sb.data || []) as ShopSubscription[]).map((s) => ({
          ...s,
          plan: loadedPlans.find((p) => p.id === s.plan_id),
          shop: loadedShops.find((sh) => sh.id === s.shop_id),
        }));
        const loadedPays = ((py.data || []) as PaymentTransaction[]).map((p) => ({
          ...p,
          shop: loadedShops.find((sh) => sh.id === p.shop_id),
        }));
        setShops(loadedShops);
        setPlans(loadedPlans);
        setSubs(loadedSubs);
        setPayments(loadedPays);
        setUsingLocalFallback(false);
        syncCache(loadedShops, loadedPlans, loadedSubs, loadedPays);
      }
    } catch {
      const cached = readLocalCache();
      setShops(cached.shops);
      setPlans(cached.plans);
      setSubs(cached.subs);
      setPayments(cached.payments);
      setUsingLocalFallback(true);
    } finally {
      setLoading(false);
    }
  }, [syncCache]);

  useEffect(() => {
    load();
  }, [load]);

  // ── Derived Stats ──────────────────────────────────────────────────────
  const totalRevenue = payments.filter((p) => p.status === 'confirmed').reduce((s, p) => s + Number(p.amount || 0), 0);
  const activeShops = shops.filter((s) => s.is_active).length;
  const activeSubs = subs.filter((s) => s.status === 'active').length;
  const trialSubs = subs.filter((s) => s.status === 'trial').length;
  const expiringSoon = subs.filter((s) => {
    if (!s.expires_at || s.status !== 'active') return false;
    const diff = new Date(s.expires_at).getTime() - Date.now();
    return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000;
  }).length;

  const q = search.toLowerCase();
  const filteredShops = shops.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      s.owner_name.toLowerCase().includes(q) ||
      s.owner_email.toLowerCase().includes(q) ||
      (s.city || '').toLowerCase().includes(q) ||
      (s.industry || '').toLowerCase().includes(q)
  );

  const getLatestSubForShop = (shopId: string) =>
    subs.find((s) => s.shop_id === shopId && s.status !== 'cancelled') ||
    subs.find((s) => s.shop_id === shopId);

  const navItems: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} /> },
    { id: 'shops', label: 'Shops & Clients', icon: <Building2 size={18} /> },
    { id: 'subscriptions', label: 'Subscriptions & Modules', icon: <Package size={18} /> },
    { id: 'payments', label: 'Payments', icon: <CreditCard size={18} /> },
    { id: 'plans', label: 'Plans & Pricing', icon: <BarChart3 size={18} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={18} /> },
  ];

  // ── Save Plan Pricing & Modules ────────────────────────────────────────
  const handleSavePlan = async (updated: SubscriptionPlan) => {
    const nextPlans = plans.map((p) => (p.id === updated.id ? updated : p));
    setPlans(nextPlans);
    syncCache(shops, nextPlans, subs, payments);

    if (!usingLocalFallback && isConfigured && navigator.onLine) {
      const { id, created_at, ...fields } = updated;
      const { error } = await supabase.from('subscription_plans').update(fields).eq('id', id);
      if (error) {
        showToast('Saved locally; cloud error: ' + error.message, 'err');
        setEditingPlan(null);
        return;
      }
    }
    showToast(`${updated.name} pricing & modules saved ✓`);
    setEditingPlan(null);
    if (!usingLocalFallback) load();
  };

  // ── Save Shop + Optional Initial Subscription ──────────────────────────
  const handleSaveShop = async (
    data: Partial<ShopTenant>,
    planId: string,
    billingType: 'monthly' | 'yearly' | 'onetime',
    duration: number,
    customPrice?: number | null
  ) => {
    const nowIso = new Date().toISOString();
    try {
      let shopId: string;
      let nextShops = [...shops];

      if (editShop) {
        const updatedShop: ShopTenant = { ...editShop, ...data, updated_at: nowIso } as ShopTenant;
        nextShops = shops.map((s) => (s.id === editShop.id ? updatedShop : s));
        shopId = editShop.id;
        if (!usingLocalFallback) {
          const { error } = await supabase.from('shop_tenants').update({ ...data, updated_at: nowIso }).eq('id', editShop.id);
          if (error) throw error;
        }
        showToast('Shop updated ✓');
      } else {
        const newId = generateUUID();
        const newShop: ShopTenant = {
          id: newId,
          name: data.name || '',
          owner_name: data.owner_name || '',
          owner_email: data.owner_email || '',
          owner_phone: data.owner_phone,
          gstin: data.gstin,
          city: data.city,
          state: data.state,
          industry: data.industry || 'General Retail',
          supabase_project_ref: data.supabase_project_ref,
          notes: data.notes,
          is_active: data.is_active ?? true,
          created_at: nowIso,
          updated_at: nowIso,
        };
        if (!usingLocalFallback) {
          const { data: ins, error } = await supabase.from('shop_tenants').insert(data).select().single();
          if (error || !ins) throw error;
          shopId = ins.id;
          nextShops = [ins as ShopTenant, ...shops];
        } else {
          shopId = newId;
          nextShops = [newShop, ...shops];
        }
        showToast('Shop registered ✓');
      }

      let nextSubs = [...subs];
      if (planId) {
        const selectedPlan = plans.find((p) => p.id === planId);
        let expiresAt: string | undefined = undefined;
        if (billingType !== 'onetime') {
          const exp = new Date();
          exp.setDate(exp.getDate() + (billingType === 'yearly' ? 365 : 30) * (duration || 1));
          expiresAt = exp.toISOString();
        }
        const newSubObj: ShopSubscription = {
          id: generateUUID(),
          shop_id: shopId,
          plan_id: planId,
          billing_type: billingType,
          status: 'trial',
          amount_paid: 0,
          custom_price: customPrice ?? null,
          starts_at: nowIso,
          expires_at: expiresAt,
          next_billing_at: expiresAt,
          created_at: nowIso,
          updated_at: nowIso,
          plan: selectedPlan,
          shop: nextShops.find((s) => s.id === shopId),
        };

        if (!usingLocalFallback) {
          await supabase.from('shop_subscriptions').update({ status: 'cancelled' }).eq('shop_id', shopId).neq('status', 'cancelled');
          await supabase.from('shop_subscriptions').insert({
            shop_id: shopId,
            plan_id: planId,
            billing_type: billingType,
            status: 'trial',
            amount_paid: 0,
            custom_price: customPrice ?? null,
            starts_at: nowIso,
            expires_at: expiresAt || null,
            next_billing_at: expiresAt || null,
          });
        } else {
          nextSubs = [
            newSubObj,
            ...nextSubs.map((s) => (s.shop_id === shopId && s.status !== 'cancelled' ? { ...s, status: 'cancelled' as const } : s)),
          ];
        }
        showToast(`${selectedPlan?.name} plan assigned ✓`);
      }

      setShops(nextShops);
      setSubs(nextSubs);
      syncCache(nextShops, plans, nextSubs, payments);
      setShowShopModal(false);
      setEditShop(null);
      if (!usingLocalFallback) load();
    } catch (e: any) {
      showToast('Error: ' + (e?.message || 'Failed to save'), 'err');
    }
  };

  // ── Manage Shop Subscription / Custom Modules / Pricing ────────────────
  const handleSaveShopSub = async (payload: {
    shop: ShopTenant;
    existingSub?: ShopSubscription;
    planId: string;
    billingType: 'monthly' | 'yearly' | 'onetime';
    status: ShopSubscription['status'];
    customPrice: number | null;
    customModules: Record<string, boolean>;
    expiresAt: string | null;
  }) => {
    const nowIso = new Date().toISOString();
    const selectedPlan = plans.find((p) => p.id === payload.planId);
    try {
      let nextSubs = [...subs];
      if (payload.existingSub) {
        if (!usingLocalFallback) {
          const { error } = await supabase
            .from('shop_subscriptions')
            .update({
              plan_id: payload.planId,
              billing_type: payload.billingType,
              status: payload.status,
              custom_price: payload.customPrice,
              custom_modules: payload.customModules,
              expires_at: payload.expiresAt,
              next_billing_at: payload.expiresAt,
              updated_at: nowIso,
            })
            .eq('id', payload.existingSub.id);
          if (error) throw error;
        }
        nextSubs = subs.map((s) =>
          s.id === payload.existingSub!.id
            ? {
              ...s,
              plan_id: payload.planId,
              billing_type: payload.billingType,
              status: payload.status,
              custom_price: payload.customPrice,
              custom_modules: payload.customModules,
              expires_at: payload.expiresAt || undefined,
              updated_at: nowIso,
              plan: selectedPlan,
            }
            : s
        );
      } else {
        const newSub: ShopSubscription = {
          id: generateUUID(),
          shop_id: payload.shop.id,
          plan_id: payload.planId,
          billing_type: payload.billingType,
          status: payload.status,
          amount_paid: 0,
          custom_price: payload.customPrice,
          custom_modules: payload.customModules,
          starts_at: nowIso,
          expires_at: payload.expiresAt || undefined,
          next_billing_at: payload.expiresAt || undefined,
          created_at: nowIso,
          updated_at: nowIso,
          plan: selectedPlan,
          shop: payload.shop,
        };
        if (!usingLocalFallback) {
          const { error } = await supabase.from('shop_subscriptions').insert({
            shop_id: payload.shop.id,
            plan_id: payload.planId,
            billing_type: payload.billingType,
            status: payload.status,
            amount_paid: 0,
            custom_price: payload.customPrice,
            custom_modules: payload.customModules,
            starts_at: nowIso,
            expires_at: payload.expiresAt,
            next_billing_at: payload.expiresAt,
          });
          if (error) throw error;
        }
        nextSubs = [newSub, ...subs];
      }

      setSubs(nextSubs);
      syncCache(shops, plans, nextSubs, payments);
      setManagingSub(null);
      showToast(`Updated plan & modules for ${payload.shop.name} ✓`);
      if (!usingLocalFallback) load();
    } catch (e: any) {
      showToast('Error: ' + (e?.message || 'Failed to update subscription'), 'err');
    }
  };

  // ── Record Payment ─────────────────────────────────────────────────────
  const handleSavePayment = async (data: {
    shop_id: string;
    subscription_id: string | null;
    amount: number;
    currency: string;
    payment_mode: PaymentTransaction['payment_mode'];
    reference_no: string | null;
    status: PaymentTransaction['status'];
    notes: string | null;
    received_at: string | null;
    extendValidity?: boolean;
  }) => {
    const nowIso = new Date().toISOString();
    const { extendValidity, ...txPayload } = data;
    try {
      const targetShop = shops.find((s) => s.id === data.shop_id);
      const targetSub = subs.find((s) => s.id === data.subscription_id);

      let nextPays = [...payments];
      let nextSubs = [...subs];

      if (!usingLocalFallback) {
        const { error } = await supabase.from('payment_transactions').insert(txPayload);
        if (error) throw error;
      } else {
        nextPays = [
          {
            id: generateUUID(),
            ...txPayload,
            subscription_id: txPayload.subscription_id || undefined,
            reference_no: txPayload.reference_no || undefined,
            notes: txPayload.notes || undefined,
            received_at: txPayload.received_at || undefined,
            created_at: nowIso,
            shop: targetShop,
          } as PaymentTransaction,
          ...payments,
        ];
      }

      if (data.status === 'confirmed' && targetSub) {
        let nextExpiry = targetSub.expires_at;
        if (extendValidity) {
          if (targetSub.billing_type === 'onetime') {
            nextExpiry = undefined;
          } else {
            const baseDate =
              targetSub.expires_at && new Date(targetSub.expires_at).getTime() > Date.now()
                ? new Date(targetSub.expires_at)
                : new Date();
            baseDate.setDate(baseDate.getDate() + (targetSub.billing_type === 'yearly' ? 365 : 30));
            nextExpiry = baseDate.toISOString();
          }
        }
        const newPaidTotal = Number(targetSub.amount_paid || 0) + Number(data.amount || 0);
        if (!usingLocalFallback) {
          await supabase
            .from('shop_subscriptions')
            .update({
              status: 'active',
              amount_paid: newPaidTotal,
              expires_at: nextExpiry || null,
              next_billing_at: nextExpiry || null,
              updated_at: nowIso,
            })
            .eq('id', targetSub.id);
        } else {
          nextSubs = subs.map((s) =>
            s.id === targetSub.id
              ? {
                ...s,
                status: 'active',
                amount_paid: newPaidTotal,
                expires_at: nextExpiry,
                next_billing_at: nextExpiry,
                updated_at: nowIso,
              }
              : s
          );
        }
      }

      setPayments(nextPays);
      setSubs(nextSubs);
      syncCache(shops, plans, nextSubs, nextPays);
      showToast('Payment recorded ✓');
      setShowPayModal(false);
      setSelectedShopForPay(null);
      if (!usingLocalFallback) load();
    } catch (e: any) {
      showToast('Error: ' + (e?.message || 'Failed to save payment'), 'err');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* ── Sidebar ────────────────────────────────────────────────── */}
      <aside className="w-full md:w-64 bg-[#1e1b4b] text-white flex flex-col md:min-h-screen shrink-0">
        {/* Logo */}
        <div className="p-5 border-b border-indigo-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-indigo-500 rounded-lg flex items-center justify-center shadow-inner">
              <Shield size={18} className="text-white" />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight">Bills & Stocks</div>
              <div className="text-[11px] text-indigo-300 font-medium">Master Admin Portal</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-1 flex md:block overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${tab === item.id
                ? 'bg-indigo-600 text-white shadow'
                : 'text-indigo-200 hover:bg-indigo-800/80 hover:text-white'
                }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.id === 'shops' && expiringSoon > 0 && (
                <span className="ml-auto bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {expiringSoon}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Quick Terminal Preview & User info */}
        <div className="p-4 border-t border-indigo-800 space-y-2">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full flex items-center justify-center gap-2 bg-indigo-800/70 hover:bg-indigo-700 text-indigo-100 text-xs font-medium py-2 px-3 rounded-lg transition-colors"
          >
            <ExternalLink size={13} /> Open Billing Terminal
          </button>
          <div className="pt-1">
            <div className="text-xs font-semibold text-indigo-200">{user?.full_name || 'Super Admin'}</div>
            <div className="text-[11px] text-indigo-400 truncate">{user?.email}</div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 text-indigo-300 hover:text-white text-xs py-1.5 transition-colors"
          >
            <LogOut size={13} /> Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main Content ───────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-6 py-3.5 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-gray-900 capitalize">
              {navItems.find((n) => n.id === tab)?.label || tab}
            </h1>
            <p className="text-xs text-gray-500">
              Manage shops, fix pricing, enable modules & confirm software payments
            </p>
          </div>
          <div className="flex items-center gap-3">
            {expiringSoon > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-orange-600 bg-orange-50 border border-orange-200 px-2.5 py-1 rounded-lg">
                <Bell size={12} /> {expiringSoon} expiring soon
              </div>
            )}
            <button
              onClick={load}
              className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors"
              title="Refresh"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Setup / Local Cache Banner */}
          {usingLocalFallback && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3 text-xs text-amber-900">
              <Database size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Local Mode Active (Cloud SaaS tables not detected yet)</div>
                <div className="text-amber-800 mt-0.5">
                  All shops, pricing edits, module toggles, and payments are saved locally in your browser right now. To sync them in Supabase cloud, run{' '}
                  <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono">
                    supabase/migrations/021_super_admin_subscriptions.sql
                  </code>{' '}
                  in your Supabase SQL Editor and click Refresh.
                </div>
              </div>
            </div>
          )}

          {/* Toast */}
          {toast && (
            <div
              className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-lg shadow-lg text-sm font-medium ${toast.type === 'ok' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
                }`}
            >
              {toast.type === 'ok' ? <CheckCircle size={15} /> : <XCircle size={15} />}
              {toast.msg}
            </div>
          )}

          {/* ── OVERVIEW ─────────────────────────────────────────── */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  label="Total Shops"
                  value={shops.length}
                  icon={<Building2 size={20} />}
                  color="bg-blue-100 text-blue-600"
                  sub={`${activeShops} active`}
                />
                <StatCard
                  label="Active Subscriptions"
                  value={activeSubs}
                  icon={<Package size={20} />}
                  color="bg-green-100 text-green-600"
                  sub={`${trialSubs} on trial`}
                />
                <StatCard
                  label="Total Revenue"
                  value={fmt(totalRevenue)}
                  icon={<IndianRupee size={20} />}
                  color="bg-purple-100 text-purple-600"
                  sub="confirmed payments"
                />
                <StatCard
                  label="Expiring Soon"
                  value={expiringSoon}
                  icon={<AlertTriangle size={20} />}
                  color="bg-orange-100 text-orange-600"
                  sub="within 7 days"
                />
              </div>

              {/* Quick Action Shortcuts */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => {
                    setEditShop(null);
                    setTab('shops');
                    setShowShopModal(true);
                  }}
                  className="bg-white border border-gray-200 hover:border-indigo-400 rounded-xl p-4 text-left shadow-sm transition-all flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Plus size={18} />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-gray-900">Register New Shop</div>
                    <div className="text-xs text-gray-500">Onboard a shop & assign a plan</div>
                  </div>
                </button>
                <button
                  onClick={() => setTab('plans')}
                  className="bg-white border border-gray-200 hover:border-indigo-400 rounded-xl p-4 text-left shadow-sm transition-all flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Sliders size={18} />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-gray-900">Fix Pricing & Modules</div>
                    <div className="text-xs text-gray-500">Edit Monthly / Yearly / Lifetime prices</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    setSelectedShopForPay(null);
                    setTab('payments');
                    setShowPayModal(true);
                  }}
                  className="bg-white border border-gray-200 hover:border-green-400 rounded-xl p-4 text-left shadow-sm transition-all flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-green-50 text-green-600 flex items-center justify-center">
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-gray-900">Record Software Payment</div>
                    <div className="text-xs text-gray-500">UPI / Bank / Cash & activate plan</div>
                  </div>
                </button>
              </div>

              {/* Plan breakdown */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <h2 className="text-sm font-bold text-gray-800 mb-4">Active Subscriptions by Plan</h2>
                <div className="space-y-3">
                  {plans.map((plan) => {
                    const count = subs.filter((s) => (s.plan?.tier || plans.find((p) => p.id === s.plan_id)?.tier) === plan.tier && s.status === 'active').length;
                    const pct = activeSubs > 0 ? Math.round((count / activeSubs) * 100) : 0;
                    return (
                      <div key={plan.id} className="flex items-center gap-3">
                        <Badge label={plan.name} className={PLAN_COLORS[plan.tier]} />
                        <div className="flex-1 bg-gray-100 rounded-full h-2.5">
                          <div
                            className={`h-2.5 rounded-full ${plan.tier === 'starter'
                              ? 'bg-emerald-500'
                              : plan.tier === 'professional'
                                ? 'bg-blue-500'
                                : 'bg-purple-500'
                              }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-500 w-24 text-right">
                          {count} shop{count !== 1 ? 's' : ''} ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                  {activeSubs === 0 && (
                    <p className="text-xs text-gray-400 text-center py-2">
                      No active subscriptions yet. Register a shop and confirm their payment to activate.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── SHOPS TAB ────────────────────────────────────────── */}
          {tab === 'shops' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search shops, owners, cities..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  onClick={() => {
                    setEditShop(null);
                    setShowShopModal(true);
                  }}
                  className="flex items-center gap-2 bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  <Plus size={15} /> Register Shop
                </button>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Shop & Industry</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Owner</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Plan & Price</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Renewal</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredShops.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-10 text-gray-400">
                          <Building2 size={28} className="mx-auto mb-2 opacity-30" />
                          {search ? 'No shops match your search' : 'No shops registered yet. Click "Register Shop" to add your first client.'}
                        </td>
                      </tr>
                    ) : (
                      filteredShops.map((shop) => {
                        const sub = getLatestSubForShop(shop.id);
                        const planObj = sub ? plans.find((p) => p.id === sub.plan_id) || sub.plan : undefined;
                        const effectivePrice = sub
                          ? sub.custom_price ??
                          (sub.billing_type === 'yearly'
                            ? planObj?.yearly_price
                            : sub.billing_type === 'onetime'
                              ? planObj?.onetime_price
                              : planObj?.monthly_price)
                          : undefined;
                        const expiresAt = sub?.expires_at ? new Date(sub.expires_at) : null;
                        const isNearExpiry = expiresAt && expiresAt.getTime() - Date.now() < 7 * 86400000;
                        return (
                          <tr key={shop.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-900 flex items-center gap-2">
                                {shop.name}
                                {!shop.is_active && (
                                  <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-semibold">
                                    Inactive
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-gray-500">
                                {shop.industry || 'Retail'} {shop.city ? `· ${shop.city}` : ''}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-gray-800">{shop.owner_name}</div>
                              <div className="text-xs text-gray-500">{shop.owner_phone || shop.owner_email}</div>
                            </td>
                            <td className="px-4 py-3">
                              {sub && planObj ? (
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    <Badge label={planObj.name} className={PLAN_COLORS[planObj.tier] || ''} />
                                    <span className="text-xs text-gray-500 capitalize">{sub.billing_type}</span>
                                  </div>
                                  {effectivePrice !== undefined && (
                                    <div className="text-xs font-semibold text-gray-700 mt-0.5">
                                      {fmt(effectivePrice)}
                                      {sub.custom_price != null && (
                                        <span className="ml-1 text-[10px] text-indigo-600">(custom)</span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-gray-400">No plan assigned</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${sub ? STATUS_STYLES[sub.status] : 'bg-gray-100 text-gray-500'
                                  }`}
                              >
                                {sub ? sub.status : '—'}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              {expiresAt ? (
                                <span className={`text-xs ${isNearExpiry ? 'text-orange-600 font-semibold' : 'text-gray-500'}`}>
                                  {isNearExpiry && <AlertTriangle size={11} className="inline mr-1" />}
                                  {expiresAt.toLocaleDateString('en-IN')}
                                </span>
                              ) : (
                                <span className="text-xs text-gray-400">
                                  {sub?.billing_type === 'onetime' ? 'Lifetime' : '—'}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => setManagingSub({ shop, sub })}
                                  className="px-2 py-1 text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded font-medium transition-colors"
                                  title="Configure Plan, Price & Modules"
                                >
                                  Modules & Plan
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedShopForPay(shop);
                                    setShowPayModal(true);
                                  }}
                                  className="p-1.5 text-gray-400 hover:text-green-600 transition-colors"
                                  title="Record Payment"
                                >
                                  <CreditCard size={15} />
                                </button>
                                <button
                                  onClick={() => {
                                    setEditShop(shop);
                                    setShowShopModal(true);
                                  }}
                                  className="p-1.5 text-gray-400 hover:text-indigo-600 transition-colors"
                                  title="Edit Shop"
                                >
                                  <Edit2 size={15} />
                                </button>
                                <button
                                  onClick={async () => {
                                    const nextActive = !shop.is_active;
                                    const nextShops = shops.map((s) =>
                                      s.id === shop.id ? { ...s, is_active: nextActive } : s
                                    );
                                    setShops(nextShops);
                                    syncCache(nextShops, plans, subs, payments);
                                    if (!usingLocalFallback) {
                                      await supabase.from('shop_tenants').update({ is_active: nextActive }).eq('id', shop.id);
                                    }
                                    showToast(nextActive ? 'Shop activated ✓' : 'Shop deactivated');
                                  }}
                                  className={`p-1.5 transition-colors ${shop.is_active ? 'text-gray-400 hover:text-red-600' : 'text-red-500 hover:text-green-600'
                                    }`}
                                  title={shop.is_active ? 'Deactivate Shop' : 'Activate Shop'}
                                >
                                  {shop.is_active ? <XCircle size={15} /> : <CheckCircle size={15} />}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── SUBSCRIPTIONS & MODULES TAB ──────────────────────── */}
          {tab === 'subscriptions' && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Shop</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Plan & Cycle</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Custom Modules</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Paid</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Expires</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-600">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {subs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-10 text-gray-400">
                          No subscriptions yet. Register a shop and assign a plan.
                        </td>
                      </tr>
                    ) : (
                      subs.map((sub) => {
                        const shopObj = shops.find((s) => s.id === sub.shop_id) || sub.shop;
                        const planObj = plans.find((p) => p.id === sub.plan_id) || sub.plan;
                        const customCount = sub.custom_modules
                          ? Object.values(sub.custom_modules).filter(Boolean).length
                          : null;
                        return (
                          <tr key={sub.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium text-gray-900">
                              {shopObj?.name || sub.shop_id}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <Badge
                                  label={planObj?.name || 'Unknown'}
                                  className={PLAN_COLORS[planObj?.tier || 'starter'] || ''}
                                />
                                <span className="capitalize text-xs text-gray-600">{sub.billing_type}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-600">
                              {customCount !== null ? (
                                <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-medium">
                                  {customCount} custom modules
                                </span>
                              ) : (
                                <span className="text-gray-400">Plan default</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                value={sub.status}
                                onChange={async (e) => {
                                  const newStatus = e.target.value as ShopSubscription['status'];
                                  const nextSubs = subs.map((s) =>
                                    s.id === sub.id ? { ...s, status: newStatus, updated_at: new Date().toISOString() } : s
                                  );
                                  setSubs(nextSubs);
                                  syncCache(shops, plans, nextSubs, payments);
                                  if (!usingLocalFallback) {
                                    await supabase
                                      .from('shop_subscriptions')
                                      .update({ status: newStatus, updated_at: new Date().toISOString() })
                                      .eq('id', sub.id);
                                  }
                                  showToast('Subscription status updated ✓');
                                }}
                                className={`text-xs border border-gray-200 rounded-full px-2.5 py-0.5 font-medium capitalize focus:outline-none ${STATUS_STYLES[sub.status]}`}
                              >
                                {['trial', 'active', 'suspended', 'expired', 'cancelled'].map((s) => (
                                  <option key={s} value={s} className="bg-white text-gray-900">
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3 text-gray-700 font-medium">{fmt(sub.amount_paid)}</td>
                            <td className="px-4 py-3 text-xs text-gray-500">
                              {sub.expires_at
                                ? new Date(sub.expires_at).toLocaleDateString('en-IN')
                                : sub.billing_type === 'onetime'
                                  ? '♾ Lifetime'
                                  : '—'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {shopObj && (
                                <button
                                  onClick={() => setManagingSub({ shop: shopObj as ShopTenant, sub })}
                                  className="text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-2.5 py-1 rounded-lg font-medium"
                                >
                                  Edit Modules & Price
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── PAYMENTS TAB ─────────────────────────────────────── */}
          {tab === 'payments' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-500">
                  Total Confirmed: <span className="font-bold text-gray-900">{fmt(totalRevenue)}</span>
                </div>
                <button
                  onClick={() => {
                    setSelectedShopForPay(null);
                    setShowPayModal(true);
                  }}
                  className="flex items-center gap-2 bg-green-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Plus size={15} /> Record Payment
                </button>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Shop</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Amount</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Mode</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Reference / UTR</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600">Date</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-gray-600">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-10 text-gray-400">
                          No payments recorded yet. Click "Record Payment" when a customer pays.
                        </td>
                      </tr>
                    ) : (
                      payments.map((pay) => {
                        const shopName = shops.find((s) => s.id === pay.shop_id)?.name || pay.shop?.name || pay.shop_id;
                        return (
                          <tr key={pay.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium text-gray-900">{shopName}</td>
                            <td className="px-4 py-3 font-bold text-gray-900">{fmt(pay.amount)}</td>
                            <td className="px-4 py-3 capitalize text-gray-600">{pay.payment_mode.replace('_', ' ')}</td>
                            <td className="px-4 py-3 text-xs text-gray-500 font-mono">{pay.reference_no || '—'}</td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${STATUS_STYLES[pay.status]}`}>
                                {pay.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-gray-500">
                              {new Date(pay.created_at || Date.now()).toLocaleDateString('en-IN')}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {pay.status === 'pending' && (
                                <button
                                  onClick={async () => {
                                    const nextPays = payments.map((p) =>
                                      p.id === pay.id
                                        ? { ...p, status: 'confirmed' as const, received_at: new Date().toISOString() }
                                        : p
                                    );
                                    setPayments(nextPays);
                                    syncCache(shops, plans, subs, nextPays);
                                    if (!usingLocalFallback) {
                                      await supabase
                                        .from('payment_transactions')
                                        .update({ status: 'confirmed', received_at: new Date().toISOString() })
                                        .eq('id', pay.id);
                                    }
                                    showToast('Payment confirmed ✓');
                                  }}
                                  className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-lg hover:bg-green-200 transition-colors font-medium"
                                >
                                  Confirm
                                </button>
                              )}
                              {pay.status === 'confirmed' && <CheckCircle size={16} className="ml-auto text-green-500" />}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── PLANS & PRICING TAB ──────────────────────────────── */}
          {tab === 'plans' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-600">
                  Fix your monthly, yearly, and one-time software pricing and configure included modules for each tier.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {plans.map((plan) => (
                  <div
                    key={plan.id}
                    className={`bg-white rounded-xl border-2 shadow-sm p-5 flex flex-col ${plan.tier === 'enterprise'
                      ? 'border-purple-300'
                      : plan.tier === 'professional'
                        ? 'border-blue-300'
                        : 'border-emerald-300'
                      }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded-lg ${PLAN_COLORS[plan.tier]}`}>{PLAN_ICONS[plan.tier]}</div>
                        <h3 className="font-bold text-gray-900">{plan.name}</h3>
                      </div>
                      <button
                        onClick={() => setEditingPlan(plan)}
                        className="flex items-center gap-1 text-xs bg-gray-100 hover:bg-indigo-50 text-gray-700 hover:text-indigo-700 px-2.5 py-1 rounded-lg font-medium transition-colors"
                      >
                        <Edit2 size={12} /> Edit Price & Modules
                      </button>
                    </div>

                    <div className="space-y-1.5 mb-4 bg-gray-50 rounded-lg p-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Monthly</span>
                        <span className="font-bold text-gray-900">{fmt(plan.monthly_price)}/mo</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Yearly</span>
                        <span className="font-bold text-gray-900">{fmt(plan.yearly_price)}/yr</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">One-Time (Lifetime)</span>
                        <span className="font-bold text-indigo-700">{fmt(plan.onetime_price)}</span>
                      </div>
                    </div>

                    <div className="border-t border-gray-100 pt-3 space-y-1.5">
                      <div className="text-xs font-semibold text-gray-600 mb-1">Limits</div>
                      {[
                        ['Users', plan.max_users === -1 ? 'Unlimited' : plan.max_users],
                        ['Products', plan.max_products === -1 ? 'Unlimited' : plan.max_products],
                        ['Terminals', plan.max_terminals === -1 ? 'Unlimited' : plan.max_terminals],
                        ['Companies', plan.max_companies === -1 ? 'Unlimited' : plan.max_companies],
                      ].map(([k, v]) => (
                        <div key={String(k)} className="flex justify-between text-xs text-gray-600">
                          <span>{k}</span>
                          <span className="font-semibold text-gray-800">{String(v)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-gray-100 pt-3 mt-3 space-y-1.5 flex-1">
                      <div className="text-xs font-semibold text-gray-600 mb-1">Enabled Modules</div>
                      {MODULE_DEFINITIONS.map((m) => {
                        const enabled = Boolean(plan[m.key]);
                        return (
                          <div key={String(m.key)} className="flex items-center gap-1.5 text-xs">
                            {enabled ? (
                              <CheckCircle size={13} className="text-green-500 shrink-0" />
                            ) : (
                              <XCircle size={13} className="text-gray-300 shrink-0" />
                            )}
                            <span className={enabled ? 'text-gray-800' : 'text-gray-400 line-through'}>{m.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── SETTINGS TAB ─────────────────────────────────────── */}
          {tab === 'settings' && (
            <div className="max-w-lg space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-3">
                <h3 className="font-bold text-gray-800 text-sm">Master Admin Account</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="text-xs text-gray-500 block mb-0.5">Name</label>
                    <div className="text-gray-800 font-medium">{user?.full_name}</div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-0.5">Email</label>
                    <div className="text-gray-800 font-medium">{user?.email}</div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-0.5">Role</label>
                    <Badge label="Super Admin" className="bg-indigo-100 text-indigo-800 border-indigo-200" />
                  </div>
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
                <div className="font-semibold mb-1 flex items-center gap-1.5">
                  <Shield size={14} /> Super Admin Credentials
                </div>
                <div className="text-xs space-y-0.5">
                  <div>
                    Email: <span className="font-mono font-semibold">superadmin@billsandstocks.com</span>
                  </div>
                  <div>
                    Password: <span className="font-mono font-semibold">SuperAdmin@2025</span>
                  </div>
                  <div className="mt-1.5 text-amber-700">
                    Keep these credentials private — this account controls all client pricing, modules, and billing plans.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── Modals ──────────────────────────────────────────────────── */}
      {showShopModal && (
        <ShopFormModal
          shop={editShop}
          plans={plans}
          onClose={() => {
            setShowShopModal(false);
            setEditShop(null);
          }}
          onSave={handleSaveShop}
        />
      )}

      {showPayModal && (
        <PaymentModal
          shops={shops}
          subs={subs}
          plans={plans}
          selectedShop={selectedShopForPay}
          onClose={() => {
            setShowPayModal(false);
            setSelectedShopForPay(null);
          }}
          onSave={handleSavePayment}
        />
      )}

      {editingPlan && (
        <PlanEditModal
          plan={editingPlan}
          onClose={() => setEditingPlan(null)}
          onSave={handleSavePlan}
        />
      )}

      {managingSub && (
        <ShopModulesModal
          shop={managingSub.shop}
          existingSub={managingSub.sub}
          plans={plans}
          onClose={() => setManagingSub(null)}
          onSave={handleSaveShopSub}
        />
      )}
    </div>
  );
};

// ── Plan Pricing & Modules Edit Modal ─────────────────────────────────────
const PlanEditModal: React.FC<{
  plan: SubscriptionPlan;
  onClose: () => void;
  onSave: (updated: SubscriptionPlan) => void;
}> = ({ plan, onClose, onSave }) => {
  const [form, setForm] = useState<SubscriptionPlan>({ ...plan });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <h2 className="font-bold text-gray-900">Edit Plan: {plan.name}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <XCircle size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          {/* Pricing */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Software Pricing (INR)
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Monthly (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.monthly_price}
                  onChange={(e) => setForm({ ...form, monthly_price: Number(e.target.value) })}
                  className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Yearly (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.yearly_price}
                  onChange={(e) => setForm({ ...form, yearly_price: Number(e.target.value) })}
                  className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">One-Time (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.onetime_price}
                  onChange={(e) => setForm({ ...form, onetime_price: Number(e.target.value) })}
                  className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Limits */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Plan Limits (-1 = Unlimited)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['Max Users', 'max_users'],
                ['Max Products', 'max_products'],
                ['Max Terminals', 'max_terminals'],
                ['Max Companies', 'max_companies'],
              ].map(([label, key]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                  <input
                    type="number"
                    min={-1}
                    value={(form as any)[key]}
                    onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
                    className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Modules */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Included Software Modules
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {MODULE_DEFINITIONS.map((m) => {
                const enabled = Boolean(form[m.key]);
                return (
                  <label
                    key={String(m.key)}
                    className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-colors ${enabled ? 'border-indigo-300 bg-indigo-50/60' : 'border-gray-200 bg-gray-50'
                      }`}
                  >
                    <div>
                      <div className="text-xs font-medium text-gray-800">{m.label}</div>
                      <div className="text-[10px] text-gray-500">{m.group}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => setForm({ ...form, [m.key]: e.target.checked })}
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-5 border-t border-gray-200">
          <button onClick={onClose} className="text-sm text-gray-600 hover:text-gray-900 px-4 py-2">
            Cancel
          </button>
          <button
            onClick={() => onSave(form)}
            className="bg-indigo-600 text-white text-sm px-5 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
          >
            Save Pricing & Modules
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Per-Shop Plan, Custom Pricing & Module Overrides Modal ────────────────
const ShopModulesModal: React.FC<{
  shop: ShopTenant;
  existingSub?: ShopSubscription;
  plans: SubscriptionPlan[];
  onClose: () => void;
  onSave: (payload: {
    shop: ShopTenant;
    existingSub?: ShopSubscription;
    planId: string;
    billingType: 'monthly' | 'yearly' | 'onetime';
    status: ShopSubscription['status'];
    customPrice: number | null;
    customModules: Record<string, boolean>;
    expiresAt: string | null;
  }) => void;
}> = ({ shop, existingSub, plans, onClose, onSave }) => {
  const initialPlanId = existingSub?.plan_id || plans[0]?.id || '';
  const initialPlan = plans.find((p) => p.id === initialPlanId) || plans[0];

  const [planId, setPlanId] = useState(initialPlanId);
  const [billingType, setBillingType] = useState<'monthly' | 'yearly' | 'onetime'>(
    existingSub?.billing_type || 'monthly'
  );
  const [status, setStatus] = useState<ShopSubscription['status']>(existingSub?.status || 'active');
  const [customPrice, setCustomPrice] = useState<string>(
    existingSub?.custom_price != null ? String(existingSub.custom_price) : ''
  );
  const [expiresAt, setExpiresAt] = useState<string>(
    existingSub?.expires_at ? existingSub.expires_at.slice(0, 10) : ''
  );

  const buildModulesFromPlan = (p?: SubscriptionPlan) => {
    const map: Record<string, boolean> = {};
    for (const m of MODULE_DEFINITIONS) {
      map[String(m.key)] = Boolean(p?.[m.key]);
    }
    return map;
  };

  const [modules, setModules] = useState<Record<string, boolean>>(() => {
    if (existingSub?.custom_modules) {
      return { ...buildModulesFromPlan(initialPlan), ...existingSub.custom_modules };
    }
    return buildModulesFromPlan(initialPlan);
  });

  const handlePlanChange = (newId: string) => {
    setPlanId(newId);
    const p = plans.find((pl) => pl.id === newId);
    setModules(buildModulesFromPlan(p));
  };

  const selectedPlan = plans.find((p) => p.id === planId);
  const defaultPrice =
    billingType === 'yearly'
      ? selectedPlan?.yearly_price
      : billingType === 'onetime'
        ? selectedPlan?.onetime_price
        : selectedPlan?.monthly_price;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div>
            <h2 className="font-bold text-gray-900">Configure Shop: {shop.name}</h2>
            <p className="text-xs text-gray-500">Fix custom price, subscription status, and active modules</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <XCircle size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Subscription Plan</label>
              <select
                value={planId}
                onChange={(e) => handlePlanChange(e.target.value)}
                className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Billing Cycle</label>
              <select
                value={billingType}
                onChange={(e) => setBillingType(e.target.value as any)}
                className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="monthly">Monthly ({fmt(selectedPlan?.monthly_price || 0)})</option>
                <option value="yearly">Yearly ({fmt(selectedPlan?.yearly_price || 0)})</option>
                <option value="onetime">One-Time Lifetime ({fmt(selectedPlan?.onetime_price || 0)})</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {['trial', 'active', 'suspended', 'expired', 'cancelled'].map((s) => (
                  <option key={s} value={s} className="capitalize">
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Custom Negotiated Price (₹)
              </label>
              <input
                type="number"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                placeholder={`Default: ${defaultPrice ?? 0}`}
                className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {billingType !== 'onetime' && (
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Expiry Date</label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Modules Allowed for This Shop
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {MODULE_DEFINITIONS.map((m) => {
                const enabled = Boolean(modules[String(m.key)]);
                return (
                  <label
                    key={String(m.key)}
                    className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-colors ${enabled ? 'border-indigo-300 bg-indigo-50/60' : 'border-gray-200 bg-gray-50'
                      }`}
                  >
                    <span className="text-xs font-medium text-gray-800">{m.label}</span>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) =>
                        setModules((prev) => ({ ...prev, [String(m.key)]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-5 border-t border-gray-200">
          <button onClick={onClose} className="text-sm text-gray-600 hover:text-gray-900 px-4 py-2">
            Cancel
          </button>
          <button
            onClick={() =>
              onSave({
                shop,
                existingSub,
                planId,
                billingType,
                status,
                customPrice: customPrice.trim() ? Number(customPrice) : null,
                customModules: modules,
                expiresAt: billingType === 'onetime' || !expiresAt ? null : new Date(expiresAt).toISOString(),
              })
            }
            className="bg-indigo-600 text-white text-sm px-5 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
          >
            Save Shop Configuration
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Shop Form Modal ───────────────────────────────────────────────────────
const ShopFormModal: React.FC<{
  shop: ShopTenant | null;
  plans: SubscriptionPlan[];
  onClose: () => void;
  onSave: (
    data: Partial<ShopTenant>,
    planId: string,
    billingType: 'monthly' | 'yearly' | 'onetime',
    duration: number,
    customPrice?: number | null
  ) => void;
}> = ({ shop, plans, onClose, onSave }) => {
  const [form, setForm] = useState({
    name: shop?.name || '',
    owner_name: shop?.owner_name || '',
    owner_email: shop?.owner_email || '',
    owner_phone: shop?.owner_phone || '',
    gstin: shop?.gstin || '',
    city: shop?.city || '',
    state: shop?.state || 'Karnataka',
    industry: shop?.industry || 'General Retail',
    supabase_project_ref: shop?.supabase_project_ref || '',
    notes: shop?.notes || '',
    is_active: shop?.is_active ?? true,
  });
  const [planId, setPlanId] = useState('');
  const [billingType, setBillingType] = useState<'monthly' | 'yearly' | 'onetime'>('monthly');
  const [duration, setDuration] = useState(1);
  const [customPrice, setCustomPrice] = useState('');

  const f = (k: string, v: any) => setForm((prev) => ({ ...prev, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <h2 className="font-bold text-gray-900">{shop ? 'Edit Shop' : 'Register New Shop'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <XCircle size={20} />
          </button>
        </div>
        <div className="overflow-y-auto p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {[
              ['Shop / Business Name*', 'name', 'text'],
              ['Industry (e.g. Pharmacy, Kirana)', 'industry', 'text'],
              ['Owner Name*', 'owner_name', 'text'],
              ['Owner Email*', 'owner_email', 'email'],
              ['Owner Phone / WhatsApp', 'owner_phone', 'text'],
              ['GSTIN', 'gstin', 'text'],
              ['City', 'city', 'text'],
              ['State', 'state', 'text'],
              ['Supabase Project Ref (optional)', 'supabase_project_ref', 'text'],
            ].map(([label, key, type]) => (
              <div key={String(key)} className={key === 'name' || key === 'supabase_project_ref' ? 'col-span-2' : ''}>
                <label className="block text-xs font-medium text-gray-600 mb-1">{String(label)}</label>
                <input
                  type={String(type)}
                  value={(form as any)[key as string] || ''}
                  onChange={(e) => f(String(key), e.target.value)}
                  className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            ))}
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Notes (internal)</label>
              <textarea
                value={form.notes}
                onChange={(e) => f('notes', e.target.value)}
                rows={2}
                className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            </div>
          </div>

          {!shop && (
            <div className="border-t border-gray-200 pt-3 space-y-3">
              <div className="text-xs font-semibold text-gray-700">Assign Initial Plan (optional)</div>
              <div className="grid grid-cols-3 gap-2">
                {plans.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlanId(planId === p.id ? '' : p.id)}
                    className={`text-xs py-2 px-3 rounded-lg border font-medium transition-all ${planId === p.id
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-gray-300 text-gray-600 hover:border-indigo-300'
                      }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
              {planId && (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Billing Type</label>
                    <select
                      value={billingType}
                      onChange={(e) => setBillingType(e.target.value as any)}
                      className="w-full text-sm border border-gray-300 rounded-lg px-2 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                      <option value="onetime">One-Time</option>
                    </select>
                  </div>
                  {billingType !== 'onetime' && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        {billingType === 'yearly' ? 'Years' : 'Months'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={24}
                        value={duration}
                        onChange={(e) => setDuration(Number(e.target.value))}
                        className="w-full text-sm border border-gray-300 rounded-lg px-2 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Custom ₹</label>
                    <input
                      type="number"
                      value={customPrice}
                      onChange={(e) => setCustomPrice(e.target.value)}
                      placeholder="Auto"
                      className="w-full text-sm border border-gray-300 rounded-lg px-2 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-gray-200">
          <button onClick={onClose} className="text-sm text-gray-600 hover:text-gray-900 px-4 py-2">
            Cancel
          </button>
          <button
            onClick={() => {
              if (!form.name || !form.owner_name || !form.owner_email) {
                alert('Please fill in all required fields (*)');
                return;
              }
              onSave(
                form,
                planId,
                billingType,
                duration,
                customPrice.trim() ? Number(customPrice) : null
              );
            }}
            className="bg-indigo-600 text-white text-sm px-5 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
          >
            {shop ? 'Save Changes' : 'Register Shop'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Payment Modal ─────────────────────────────────────────────────────────
const PaymentModal: React.FC<{
  shops: ShopTenant[];
  subs: ShopSubscription[];
  plans: SubscriptionPlan[];
  selectedShop: ShopTenant | null;
  onClose: () => void;
  onSave: (data: any) => void;
}> = ({ shops, subs, plans, selectedShop, onClose, onSave }) => {
  const initialShopId = selectedShop?.id || '';
  const initialSubs = subs.filter((s) => s.shop_id === initialShopId && s.status !== 'cancelled');
  const [shopId, setShopId] = useState(initialShopId);
  const [subId, setSubId] = useState(initialSubs[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<'upi' | 'bank_transfer' | 'cash' | 'card' | 'razorpay' | 'other'>('upi');
  const [ref, setRef] = useState('');
  const [status, setStatus] = useState<'confirmed' | 'pending'>('confirmed');
  const [extendValidity, setExtendValidity] = useState(true);
  const [notes, setNotes] = useState('');

  const shopSubs = subs.filter((s) => s.shop_id === shopId);

  const autoFillAmount = (targetSubId: string) => {
    const sub = subs.find((s) => s.id === targetSubId);
    if (!sub) return;
    if (sub.custom_price != null) {
      setAmount(String(sub.custom_price));
      return;
    }
    const plan = plans.find((p) => p.id === sub.plan_id) || sub.plan;
    if (!plan) return;
    const price =
      sub.billing_type === 'yearly'
        ? plan.yearly_price
        : sub.billing_type === 'onetime'
          ? plan.onetime_price
          : plan.monthly_price;
    setAmount(String(price));
  };

  useEffect(() => {
    if (subId && !amount) {
      autoFillAmount(subId);
    }
  }, [subId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <h2 className="font-bold text-gray-900">Record Software Payment</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <XCircle size={20} />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Shop *</label>
            <select
              value={shopId}
              onChange={(e) => {
                const nextShopId = e.target.value;
                setShopId(nextShopId);
                const firstSub = subs.find((s) => s.shop_id === nextShopId && s.status !== 'cancelled');
                setSubId(firstSub?.id || '');
                if (firstSub) {
                  autoFillAmount(firstSub.id);
                } else {
                  setAmount('');
                }
              }}
              className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="">Select shop...</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          {shopId && shopSubs.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Subscription</label>
              <select
                value={subId}
                onChange={(e) => {
                  setSubId(e.target.value);
                  autoFillAmount(e.target.value);
                }}
                className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="">Select subscription...</option>
                {shopSubs.map((s) => {
                  const pName = plans.find((p) => p.id === s.plan_id)?.name || s.plan?.name || 'Plan';
                  return (
                    <option key={s.id} value={s.id}>
                      {pName} ({s.billing_type}) — {s.status}
                    </option>
                  );
                })}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Amount (₹) *</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 2499"
              className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Payment Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as any)}
                className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {['upi', 'bank_transfer', 'cash', 'card', 'razorpay', 'other'].map((m) => (
                  <option key={m} value={m} className="capitalize">
                    {m.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
              </select>
            </div>
          </div>
          {subId && status === 'confirmed' && (
            <label className="flex items-center gap-2 text-xs text-gray-700 bg-green-50 border border-green-200 rounded-lg p-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={extendValidity}
                onChange={(e) => setExtendValidity(e.target.checked)}
                className="w-4 h-4 accent-green-600"
              />
              <span>Activate subscription & extend expiry automatically</span>
            </label>
          )}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Reference / UTR No.</label>
            <input
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="UPI / bank transaction ID"
              className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes"
              className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 p-5 border-t border-gray-200">
          <button onClick={onClose} className="text-sm text-gray-600 hover:text-gray-900 px-4 py-2">
            Cancel
          </button>
          <button
            onClick={() => {
              if (!shopId || !amount) {
                alert('Please select shop and enter amount');
                return;
              }
              onSave({
                shop_id: shopId,
                subscription_id: subId || null,
                amount: parseFloat(amount),
                currency: 'INR',
                payment_mode: mode,
                reference_no: ref || null,
                status,
                notes: notes || null,
                received_at: status === 'confirmed' ? new Date().toISOString() : null,
                extendValidity,
              });
            }}
            className="bg-green-600 text-white text-sm px-5 py-2 rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            Save Payment
          </button>
        </div>
      </div>
    </div>
  );
};
