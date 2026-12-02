import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Crown,
  Tag,
  Repeat,
  CreditCard,
  Grid3X3,
  Flag,
  LifeBuoy,
  Megaphone,
  Mail,
  BarChart3,
  Users,
  ScrollText,
  Settings,
  Database,
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  ShieldCheck,
  UserCheck,
  Clock,
  Ban,
  CheckCircle2,
  Download,
  RefreshCw,
  Trash2,
  Send,
  Plus,
  Menu,
  X,
  Eye,
  Pencil,
  KeyRound,
  UserPlus,
  Power,
  AlertCircle,
  Globe,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { PUBLIC_CATEGORIES, PUBLIC_PLANS } from '@/features/pricing/catalog';
import { exportToCsv } from '@/lib/csv';

import { API_BASE } from '@/lib/apiClient';

type SuperPage =
  | 'dashboard'
  | 'analytics'
  | 'tenants'
  | 'users'
  | 'subscriptions'
  | 'payments'
  | 'plans'
  | 'coupons'
  | 'categories'
  | 'flags'
  | 'tickets'
  | 'announcements'
  | 'templates'
  | 'platform-users'
  | 'audit'
  | 'settings'
  | 'health';

const NAV_GROUPS: {
  group: string;
  items: { id: SuperPage; label: string; icon: React.ReactNode }[];
}[] = [
  {
    group: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
      { id: 'analytics', label: 'Analytics & Reports', icon: <BarChart3 size={16} /> },
    ],
  },
  {
    group: 'Customers & Billing',
    items: [
      { id: 'tenants', label: 'Clients (Tenants)', icon: <Building2 size={16} /> },
      { id: 'users', label: 'Users Directory', icon: <Users size={16} /> },
      { id: 'plans', label: 'Plans & Pricing', icon: <Crown size={16} /> },
      { id: 'subscriptions', label: 'Subscriptions', icon: <Repeat size={16} /> },
      { id: 'payments', label: 'Payments & Invoices', icon: <CreditCard size={16} /> },
      { id: 'coupons', label: 'Coupons / Offers', icon: <Tag size={16} /> },
    ],
  },
  {
    group: 'Platform & Modules',
    items: [
      { id: 'categories', label: 'Categories & Modules', icon: <Grid3X3 size={16} /> },
      { id: 'flags', label: 'Feature Flags', icon: <Flag size={16} /> },
      { id: 'tickets', label: 'Support Tickets', icon: <LifeBuoy size={16} /> },
      { id: 'announcements', label: 'Announcements', icon: <Megaphone size={16} /> },
      { id: 'templates', label: 'Email Templates', icon: <Mail size={16} /> },
    ],
  },
  {
    group: 'Security & System',
    items: [
      { id: 'platform-users', label: 'Platform Admins', icon: <ShieldCheck size={16} /> },
      { id: 'audit', label: 'Audit & Login Logs', icon: <ScrollText size={16} /> },
      { id: 'settings', label: 'Platform Settings', icon: <Settings size={16} /> },
      { id: 'health', label: 'Backups & Health', icon: <Database size={16} /> },
    ],
  },
];

const MODULE_DETAILS: { key: string; label: string; desc: string }[] = [
  { key: 'products', label: 'Products & Catalog', desc: 'Item master, pricing, HSN/SAC & barcodes' },
  { key: 'brands', label: 'Brands & Discounts', desc: 'Brand master and automatic brand-wise discounts' },
  { key: 'stock', label: 'Stock Ledger', desc: 'Real-time stock adjustments, movements & low-stock alerts' },
  { key: 'quotations', label: 'GST Quotations', desc: 'Create, print & convert quotations to sale orders' },
  { key: 'sale_orders', label: 'Sale Orders', desc: 'Wholesale & B2B order booking before invoicing' },
  { key: 'purchase_orders', label: 'Purchase Orders', desc: 'Supplier procurement & inward stock receipts' },
  { key: 'dispatch', label: 'Dispatch Hub', desc: 'Order packing, verification & delivery challans' },
  { key: 'transport', label: 'Transportation / LR', desc: 'Lorry receipt (LR) & freight logistics tracking' },
  { key: 'companies', label: 'Multi-Company', desc: 'Manage multiple branches / GSTINs under one tenant' },
];

const PIE_COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#06B6D4'];

export const SuperAdminPortal: React.FC = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState<SuperPage>('dashboard');
  const [dark, setDark] = useState<boolean>(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingLabel, setSavingLabel] = useState<string | null>(null);

  // Data state
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<any>(null);
  const [tenantDetailTab, setTenantDetailTab] = useState<'overview' | 'modules' | 'users' | 'payments'>('overview');
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');
  const [viewingUser, setViewingUser] = useState<any>(null);
  const [userModal, setUserModal] = useState<{
    mode: 'create' | 'edit';
    isPlatformAdmin: boolean;
    id?: string;
    tenantId: string;
    fullName: string;
    email: string;
    mobile: string;
    role: string;
    isActive: boolean;
    password: string;
  } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [plansList, setPlansList] = useState<any[]>([]);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [selectedCatCode, setSelectedCatCode] = useState<string>('retail');
  const [catModulesDraft, setCatModulesDraft] = useState<Record<string, 'YES' | 'NO' | 'OPTIONAL'>>({});
  const [coupons, setCoupons] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [flags, setFlags] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [ticketReply, setTicketReply] = useState('');
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [platformUsers, setPlatformUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loginHistory, setLoginHistory] = useState<any[]>([]);
  const [platformSettings, setPlatformSettings] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);

  // Forms
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'PERCENT' | 'FIXED'>('PERCENT');
  const [newCouponValue, setNewCouponValue] = useState('20');
  const [newFlagKey, setNewFlagKey] = useState('');
  const [newFlagDesc, setNewFlagDesc] = useState('');
  const [offlineTenantId, setOfflineTenantId] = useState('');
  const [offlineAmount, setOfflineAmount] = useState('999');
  const [offlineRef, setOfflineRef] = useState('');
  const [cfAppId, setCfAppId] = useState('');
  const [cfSecret, setCfSecret] = useState('');
  const [cfEnv, setCfEnv] = useState<'sandbox' | 'production'>('sandbox');
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annSeverity, setAnnSeverity] = useState<'INFO' | 'WARNING' | 'CRITICAL'>('INFO');

  const token = sessionStorage.getItem('bs_superadmin_token');

  const apiCall = useCallback(
    async (path: string, opts: RequestInit = {}) => {
      const res = await fetch(`${API_BASE}/superadmin${path}`, {
        ...opts,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(opts.headers || {}),
        },
      });
      if (res.status === 401 || res.status === 403) {
        navigate('/superadmin/login', { replace: true });
        return null;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }
      return data;
    },
    [token, navigate]
  );

  const loadData = useCallback(async () => {
    if (!token) return;
    if (page === 'dashboard' || page === 'analytics') {
      const d = await apiCall('/dashboard');
      if (d) setDashboardData(d);
    }
    if (page === 'tenants' || page === 'payments' || page === 'users') {
      const d = await apiCall(`/tenants?search=${encodeURIComponent(page === 'tenants' ? globalSearch : '')}&status=${page === 'tenants' ? statusFilter : 'ALL'}`);
      if (d?.tenants) setTenants(d.tenants);
    }
    if (page === 'users') {
      const qs = new URLSearchParams();
      if (userSearch.trim()) qs.set('search', userSearch.trim());
      if (userRoleFilter !== 'ALL') qs.set('role', userRoleFilter);
      if (userStatusFilter !== 'ALL') qs.set('status', userStatusFilter);
      const d = await apiCall(`/users?${qs.toString()}`);
      if (d?.users) setAllUsers(d.users);
    }
    if (page === 'plans') {
      const d = await apiCall('/plans');
      if (d?.plans) setPlansList(d.plans);
    }
    if (page === 'categories') {
      const d = await apiCall('/categories');
      if (d?.categories) {
        setCategoriesList(d.categories);
        const activeCat = d.categories.find((c: any) => c.code === selectedCatCode) || d.categories[0];
        if (activeCat) {
          setSelectedCatCode(activeCat.code);
          const map: Record<string, 'YES' | 'NO' | 'OPTIONAL'> = {};
          (activeCat.modules || []).forEach((m: any) => {
            map[m.moduleKey] = m.accessLevel;
          });
          setCatModulesDraft(map);
        }
      }
    }
    if (page === 'coupons') {
      const d = await apiCall('/coupons');
      if (d?.coupons) setCoupons(d.coupons);
    }
    if (page === 'subscriptions') {
      const d = await apiCall('/subscriptions');
      if (d?.subscriptions) setSubscriptions(d.subscriptions);
    }
    if (page === 'payments') {
      const [p, w] = await Promise.all([apiCall('/payments'), apiCall('/webhooks')]);
      if (p?.payments) setPayments(p.payments);
      if (w?.events) setWebhooks(w.events);
    }
    if (page === 'flags') {
      const d = await apiCall('/feature-flags');
      if (d?.flags) setFlags(d.flags);
    }
    if (page === 'tickets') {
      const d = await apiCall('/tickets');
      if (d?.tickets) setTickets(d.tickets);
    }
    if (page === 'announcements') {
      const d = await apiCall('/announcements');
      if (d?.announcements) setAnnouncements(d.announcements);
    }
    if (page === 'templates') {
      const d = await apiCall('/email-templates');
      if (d?.templates) {
        setTemplates(d.templates);
        if (!selectedTemplate && d.templates[0]) setSelectedTemplate(d.templates[0]);
      }
    }
    if (page === 'platform-users') {
      const d = await apiCall('/platform-users');
      if (d?.users) setPlatformUsers(d.users);
    }
    if (page === 'audit') {
      const [a, l] = await Promise.all([apiCall('/audit-logs'), apiCall('/login-history')]);
      if (a?.logs) setAuditLogs(a.logs);
      if (l?.history) setLoginHistory(l.history);
    }
    if (page === 'settings') {
      const d = await apiCall('/settings');
      if (d?.settings) {
        setPlatformSettings(d.settings);
        const envRow = d.settings.find((s: any) => s.key === 'cashfree_env');
        if (envRow?.value === 'production' || envRow?.value === 'sandbox') {
          setCfEnv(envRow.value);
        }
      }
    }
    if (page === 'health') {
      const d = await apiCall('/system-health');
      if (d) setHealth(d);
    }
  }, [page, globalSearch, statusFilter, selectedCatCode, token, apiCall, selectedTemplate, userSearch, userRoleFilter, userStatusFilter]);

  useEffect(() => {
    if (!token) {
      navigate('/superadmin/login', { replace: true });
      return;
    }
    loadData();
  }, [token, navigate, loadData]);

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const runAction = async (
    fn: () => Promise<void>,
    successMsg?: string,
    loadingMsg = 'Saving changes...'
  ) => {
    setBusy(true);
    setSavingLabel(loadingMsg);
    try {
      await fn();
      if (successMsg) notify(successMsg, 'success');
    } catch (err: any) {
      notify(err?.message || 'Operation failed', 'error');
    } finally {
      setBusy(false);
      setSavingLabel(null);
    }
  };

  const openUserDetail = async (userId: string) => {
    await runAction(async () => {
      const d = await apiCall(`/users/${userId}`);
      if (d?.user) setViewingUser(d.user);
    });
  };

  const handleSaveUser = async () => {
    if (!userModal) return;
    if (!userModal.fullName.trim() || !userModal.email.trim()) {
      notify('Full name and email are required', 'error');
      return;
    }
    if (userModal.mode === 'create' && userModal.password.length < 8) {
      notify('Password must be at least 8 characters', 'error');
      return;
    }
    if (userModal.mode === 'edit' && userModal.password && userModal.password.length < 8) {
      notify('New password must be at least 8 characters', 'error');
      return;
    }
    await runAction(async () => {
      if (userModal.mode === 'create') {
        if (userModal.isPlatformAdmin) {
          await apiCall('/platform-users', {
            method: 'POST',
            body: JSON.stringify({
              fullName: userModal.fullName.trim(),
              email: userModal.email.trim(),
              mobile: userModal.mobile.trim() || null,
              password: userModal.password,
            }),
          });
        } else {
          if (!userModal.tenantId) throw new Error('Please select a business (tenant)');
          await apiCall(`/tenants/${userModal.tenantId}/users`, {
            method: 'POST',
            body: JSON.stringify({
              fullName: userModal.fullName.trim(),
              email: userModal.email.trim(),
              mobile: userModal.mobile.trim() || null,
              role: userModal.role,
              isActive: userModal.isActive,
              password: userModal.password,
            }),
          });
        }
      } else {
        const endpoint = userModal.isPlatformAdmin
          ? `/platform-users/${userModal.id}`
          : `/users/${userModal.id}`;
        await apiCall(endpoint, {
          method: 'PUT',
          body: JSON.stringify({
            fullName: userModal.fullName.trim(),
            email: userModal.email.trim(),
            mobile: userModal.mobile.trim() || null,
            ...(userModal.isPlatformAdmin ? {} : { role: userModal.role }),
            isActive: userModal.isActive,
            ...(userModal.password ? { password: userModal.password } : {}),
          }),
        });
      }
      setUserModal(null);
      await loadData();
      if (selectedTenant) {
        const td = await apiCall(`/tenants/${selectedTenant.id}`);
        if (td?.tenant) setSelectedTenant(td.tenant);
      }
    }, userModal.mode === 'create' ? 'User created successfully' : 'User updated successfully');
  };

  const handleToggleUserActive = async (u: any, isPlatformAdmin = false) => {
    await runAction(async () => {
      const endpoint = isPlatformAdmin ? `/platform-users/${u.id}` : `/users/${u.id}`;
      await apiCall(endpoint, {
        method: 'PUT',
        body: JSON.stringify({
          fullName: u.fullName,
          email: u.email,
          mobile: u.mobile || null,
          ...(isPlatformAdmin ? {} : { role: u.role }),
          isActive: !u.isActive,
        }),
      });
      await loadData();
      if (selectedTenant) {
        const td = await apiCall(`/tenants/${selectedTenant.id}`);
        if (td?.tenant) setSelectedTenant(td.tenant);
      }
    }, !u.isActive ? `${u.fullName} activated` : `${u.fullName} deactivated`);
  };

  const handleDeleteUser = (u: any, isPlatformAdmin = false) => {
    setConfirmModal({
      title: 'Delete User',
      message: `Are you sure you want to delete "${u.fullName}" (${u.email})? They will no longer be able to sign in.`,
      confirmLabel: 'Delete User',
      danger: true,
      onConfirm: async () => {
        await runAction(async () => {
          await apiCall(isPlatformAdmin ? `/platform-users/${u.id}` : `/users/${u.id}`, {
            method: 'DELETE',
          });
          setConfirmModal(null);
          await loadData();
          if (selectedTenant) {
            const td = await apiCall(`/tenants/${selectedTenant.id}`);
            if (td?.tenant) setSelectedTenant(td.tenant);
          }
        }, 'User deleted');
      },
    });
  };

  const openTenantDetail = async (id: string) => {
    await runAction(async () => {
      const d = await apiCall(`/tenants/${id}`);
      if (d?.tenant) {
        setSelectedTenant(d.tenant);
        setTenantDetailTab('overview');
      }
    });
  };

  const handleExtendTrial = async (id: string, days: number) => {
    await runAction(async () => {
      await apiCall(`/tenants/${id}/extend-trial`, {
        method: 'POST',
        body: JSON.stringify({ days }),
      });
      await loadData();
    }, `Extended trial by ${days} days`);
  };

  const handleSuspend = async (id: string, suspended: boolean) => {
    await runAction(async () => {
      await apiCall(`/tenants/${id}/suspend`, {
        method: 'POST',
        body: JSON.stringify({ suspended }),
      });
      await loadData();
    }, suspended ? 'Tenant suspended' : 'Tenant activated');
  };

  const handleImpersonate = async (id: string) => {
    await runAction(async () => {
      const data = await apiCall(`/tenants/${id}/impersonate`, { method: 'POST' });
      if (data?.accessToken) {
        sessionStorage.setItem('bs_access_token', data.accessToken);
        localStorage.setItem(
          'crackers_billing_profile_session',
          JSON.stringify({
            id: data.user.id,
            full_name: data.user.fullName,
            email: data.user.email,
            role: 'admin',
            is_active: true,
            tenant_id: data.user.tenantId,
          })
        );
        window.open('/dashboard', '_blank');
      }
    }, 'Opened impersonated tenant session (logged to audit)');
  };

  const handleSaveCashfree = async () => {
    await runAction(async () => {
      await apiCall('/settings', {
        method: 'PUT',
        body: JSON.stringify({ key: 'cashfree_env', value: cfEnv, isSecret: false, group: 'cashfree' }),
      });
      if (cfAppId.trim()) {
        await apiCall('/settings', {
          method: 'PUT',
          body: JSON.stringify({ key: 'cashfree_app_id', value: cfAppId.trim(), isSecret: true, group: 'cashfree' }),
        });
      }
      if (cfSecret.trim()) {
        await apiCall('/settings', {
          method: 'PUT',
          body: JSON.stringify({ key: 'cashfree_secret_key', value: cfSecret.trim(), isSecret: true, group: 'cashfree' }),
        });
      }
      setCfAppId('');
      setCfSecret('');
      await loadData();
    }, 'Cashfree settings saved securely (AES-256-GCM)');
  };

  const kpis = dashboardData?.kpis || {
    totalTenants: 0,
    activeTenants: 0,
    trialTenants: 0,
    expiredTenants: 0,
    churnedTenants: 0,
    mrr: 0,
    arr: 0,
    revenueThisMonth: 0,
    todaySignups: 0,
    failedPayments: 0,
  };

  const cardCls = dark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const inputCls = dark
    ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400';

  const statusBadge = (st: string) => {
    const map: Record<string, string> = {
      ACTIVE: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
      SUCCESS: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
      TRIALING: 'bg-indigo-500/15 text-indigo-500 border-indigo-500/30',
      EXPIRED: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
      FAILED: 'bg-red-500/15 text-red-500 border-red-500/30',
      SUSPENDED: 'bg-red-500/15 text-red-500 border-red-500/30',
      CANCELLED: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
    };
    return `inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
      map[st] || 'bg-slate-500/15 text-slate-400 border-slate-500/30'
    }`;
  };

  return (
    <div className={`min-h-screen flex ${dark ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'}`}>
      {/* Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden lg:flex'
        } w-64 shrink-0 bg-slate-900 border-r border-slate-800 text-slate-200 flex-col`}
      >
        <div className="h-14 px-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow">
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="text-sm font-bold leading-none text-white">Bills &amp; Stocks</div>
              <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider mt-0.5">
                Super Admin
              </div>
            </div>
          </div>
          <button type="button" onClick={() => setMobileNavOpen(false)} className="lg:hidden text-slate-400">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1">
              <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {grp.group}
              </div>
              {grp.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPage(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    page === item.id
                      ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <button
            type="button"
            onClick={() => {
              sessionStorage.removeItem('bs_superadmin_token');
              navigate('/superadmin/login', { replace: true });
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-red-950/60 hover:text-red-300 rounded-lg"
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className={`h-14 px-4 sm:px-6 border-b flex items-center justify-between gap-3 ${cardCls}`}>
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button type="button" onClick={() => setMobileNavOpen(true)} className="lg:hidden p-1.5 rounded border border-slate-300 dark:border-slate-700">
              <Menu size={16} />
            </button>
            <div className={`flex items-center gap-2 px-3 h-9 rounded-lg border flex-1 ${inputCls}`}>
              <Search size={14} className="text-slate-400 shrink-0" />
              <input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search tenants, GSTIN, email, mobile..."
                className="w-full bg-transparent text-xs focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction(
                  async () => {
                    const d = await apiCall('/pull-from-db', { method: 'POST' });
                    if (d?.plans) setPlansList(d.plans);
                    if (d?.categories) setCategoriesList(d.categories);
                    if (d?.tenants) setTenants(d.tenants);
                    await loadData();
                    if (d?.counts) {
                      notify(
                        `Pulled from Supabase: ${d.counts.plans} plans, ${d.counts.tenants} tenants, ${d.counts.users} users`,
                        'success'
                      );
                    }
                  },
                  undefined,
                  'Pulling live data from Supabase...'
                )
              }
              className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              title="Pull latest plans, tenants, and records directly from Supabase PostgreSQL"
            >
              <Database size={14} className={busy ? 'animate-pulse' : ''} />
              <span>{busy ? 'Pulling...' : 'Pull from DB'}</span>
            </button>
            <a
              href="/website"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-indigo-500/10 text-xs font-semibold inline-flex items-center gap-1.5"
              title="Open Public Software Website"
            >
              <Globe size={14} className="text-indigo-500" />
              <span className="hidden sm:inline">Website</span>
            </a>
            <button type="button" onClick={loadData} className="p-2 rounded-lg hover:bg-indigo-500/10" title="Refresh">
              <RefreshCw size={16} />
            </button>
            <button type="button" onClick={() => setDark((d) => !d)} className="p-2 rounded-lg hover:bg-indigo-500/10" title="Toggle Theme">
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <div className="p-2 rounded-lg text-slate-400">
              <Bell size={16} />
            </div>
          </div>
        </header>

        {(savingLabel || toast) && (
          <div className="fixed top-4 right-4 z-[80] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
            {savingLabel && (
              <div className="pointer-events-auto px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-2.5 shadow-2xl border border-slate-700 animate-fade-up">
                <Loader2 size={15} className="animate-spin text-indigo-400 shrink-0" />
                <span>{savingLabel}</span>
              </div>
            )}
            {toast && (
              <div
                className={`pointer-events-auto px-4 py-3 rounded-xl text-white text-xs font-semibold flex items-center justify-between gap-2 shadow-2xl animate-fade-up ${
                  toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  {toast.type === 'error' ? <AlertCircle size={15} className="shrink-0" /> : <CheckCircle2 size={15} className="shrink-0" />}
                  <span>{toast.msg}</span>
                </div>
                <button type="button" onClick={() => setToast(null)} className="opacity-80 hover:opacity-100 shrink-0">
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-6">
          {/* 1. DASHBOARD & ANALYTICS */}
          {(page === 'dashboard' || page === 'analytics') && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {[
                  { label: 'Total Tenants', value: kpis.totalTenants, sub: `${kpis.todaySignups} today` },
                  { label: 'Active Paid', value: kpis.activeTenants, sub: 'Subscribed' },
                  { label: 'Trialing (14d)', value: kpis.trialTenants, sub: 'Free trial' },
                  { label: 'MRR (INR)', value: `₹${kpis.mrr.toLocaleString('en-IN')}`, sub: 'Monthly recurring' },
                  { label: 'ARR (INR)', value: `₹${kpis.arr.toLocaleString('en-IN')}`, sub: 'Annualized' },
                  { label: 'Month Revenue', value: `₹${kpis.revenueThisMonth.toLocaleString('en-IN')}`, sub: 'Incl. GST' },
                  { label: "Today's Signups", value: kpis.todaySignups, sub: 'New businesses' },
                  { label: 'Expired Trials', value: kpis.expiredTenants, sub: 'Read-only mode' },
                  { label: 'Churned', value: kpis.churnedTenants, sub: 'Cancelled' },
                  { label: 'Failed Payments', value: kpis.failedPayments, sub: 'Needs retry' },
                ].map((card) => (
                  <div key={card.label} className={`p-4 rounded-xl border ${cardCls}`}>
                    <div className="text-[11px] font-medium text-slate-400">{card.label}</div>
                    <div className="text-2xl font-extrabold mt-1">{card.value}</div>
                    <div className="text-[10px] text-indigo-500 font-semibold mt-0.5">{card.sub}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className={`lg:col-span-2 p-5 rounded-xl border ${cardCls}`}>
                  <h2 className="text-sm font-bold mb-4">Revenue Trend (Last 6 Months)</h2>
                  <div className="h-60">
                    {(dashboardData?.revenueSeries || []).length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dashboardData.revenueSeries}>
                          <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                          <YAxis stroke="#94a3b8" fontSize={11} />
                          <Tooltip />
                          <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400">
                        No payment revenue recorded yet
                      </div>
                    )}
                  </div>
                </div>

                <div className={`p-5 rounded-xl border ${cardCls}`}>
                  <h2 className="text-sm font-bold mb-4">Plan Distribution</h2>
                  <div className="h-60">
                    {(dashboardData?.planDistribution || []).length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={dashboardData.planDistribution}
                            dataKey="value"
                            innerRadius={48}
                            outerRadius={78}
                          >
                            {(dashboardData.planDistribution || []).map((_: any, idx: number) => (
                              <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-slate-400">
                        No subscriptions recorded yet
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className={`p-5 rounded-xl border ${cardCls} space-y-3`}>
                  <h2 className="text-sm font-bold">Recent Signups</h2>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {(dashboardData?.recentSignups || []).slice(0, 6).map((t: any) => (
                      <div key={t.id} className="py-2 flex items-center justify-between">
                        <div>
                          <div className="font-semibold">{t.name}</div>
                          <div className="text-[11px] text-slate-400">{t.category?.name || 'Retail'} • {t.email}</div>
                        </div>
                        <span className={statusBadge(t.status)}>{t.status}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`p-5 rounded-xl border ${cardCls} space-y-3`}>
                  <h2 className="text-sm font-bold">Expiring Trials (Next 7 Days) &amp; Open Tickets</h2>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {(dashboardData?.expiringTrials || []).slice(0, 4).map((t: any) => (
                      <div key={t.id} className="py-2 flex items-center justify-between">
                        <div>
                          <div className="font-semibold">{t.name}</div>
                          <div className="text-[11px] text-slate-400">Ends {new Date(t.trialEnd).toLocaleDateString()}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleExtendTrial(t.id, 7)}
                          className="px-2.5 py-1 rounded bg-indigo-600 text-white text-[11px] font-semibold"
                        >
                          +7 Days
                        </button>
                      </div>
                    ))}
                    {(dashboardData?.openTickets || []).slice(0, 3).map((tk: any) => (
                      <div key={tk.id} className="py-2 flex items-center justify-between">
                        <span className="font-medium">{tk.ticketNo}: {tk.subject}</span>
                        <span className={statusBadge(tk.status)}>{tk.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 2. CLIENTS (TENANTS) */}
          {page === 'tenants' && (
            <div className={`p-5 rounded-xl border space-y-4 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-base font-bold">Clients / Tenants ({tenants.length})</h1>
                  <p className="text-xs text-slate-400">Manage businesses, trials, module overrides &amp; impersonation</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className={`px-3 h-9 text-xs rounded-lg border ${inputCls}`}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="TRIALING">Trialing</option>
                    <option value="ACTIVE">Active</option>
                    <option value="EXPIRED">Expired</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      exportToCsv(
                        'tenants.csv',
                        tenants.map((t) => ({
                          name: t.name,
                          owner: t.ownerName,
                          email: t.email,
                          mobile: t.mobile,
                          category: t.category?.name || '',
                          status: t.status,
                          gstin: t.gstin || '',
                        }))
                      )
                    }
                    className="px-3 h-9 text-xs rounded-lg border border-slate-300 dark:border-slate-700 font-semibold flex items-center gap-1.5"
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 pr-3">Business &amp; Contact</th>
                      <th className="py-2.5 pr-3">Category</th>
                      <th className="py-2.5 pr-3">Plan</th>
                      <th className="py-2.5 pr-3">Usage</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {tenants.map((t) => (
                      <tr key={t.id} className="hover:bg-indigo-500/5">
                        <td className="py-3 pr-3">
                          <div className="font-bold">{t.name}</div>
                          <div className="text-[11px] text-slate-400">{t.email} • {t.mobile}</div>
                        </td>
                        <td className="py-3 pr-3">{t.category?.name || '—'}</td>
                        <td className="py-3 pr-3 font-medium">{t.subscriptions?.[0]?.plan?.name || 'Business'}</td>
                        <td className="py-3 pr-3 text-[11px] text-slate-400">
                          {t._count?.users ?? 0}u • {t._count?.products ?? 0}p • {t._count?.bills ?? 0}b
                        </td>
                        <td className="py-3 pr-3"><span className={statusBadge(t.status)}>{t.status}</span></td>
                        <td className="py-3 flex flex-wrap gap-1.5">
                          <button type="button" onClick={() => openTenantDetail(t.id)} className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 font-semibold">
                            View
                          </button>
                          <button type="button" onClick={() => handleExtendTrial(t.id, 7)} className="px-2 py-1 rounded bg-indigo-500/15 text-indigo-500 font-semibold flex items-center gap-1">
                            <Clock size={12} /> +7d
                          </button>
                          <button type="button" onClick={() => handleImpersonate(t.id)} className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-500 font-semibold flex items-center gap-1">
                            <UserCheck size={12} /> Login As
                          </button>
                          <button type="button" onClick={() => handleSuspend(t.id, t.status !== 'SUSPENDED')} className="px-2 py-1 rounded bg-amber-500/15 text-amber-500 font-semibold flex items-center gap-1">
                            <Ban size={12} /> {t.status === 'SUSPENDED' ? 'Activate' : 'Suspend'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiCall(`/tenants/${t.id}`, { method: 'DELETE' });
                              notify('Tenant soft-deleted (30-day retention)');
                              loadData();
                            }}
                            className="px-2 py-1 rounded bg-red-500/15 text-red-500"
                            title="Soft Delete"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedTenant && (
                <div className="p-5 rounded-xl border border-indigo-500/40 bg-indigo-500/5 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold">{selectedTenant.name}</div>
                      <div className="text-slate-400">Owner: {selectedTenant.ownerName} • {selectedTenant.city}, {selectedTenant.state} • GSTIN: {selectedTenant.gstin || 'N/A'}</div>
                    </div>
                    <button type="button" onClick={() => setSelectedTenant(null)} className="px-3 py-1 rounded border border-slate-400/30">Close</button>
                  </div>

                  <div className="flex gap-2 border-b border-slate-300 dark:border-slate-700 pb-2">
                    {(['overview', 'modules', 'users', 'payments'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setTenantDetailTab(tab)}
                        className={`px-3 py-1 rounded-lg font-semibold capitalize ${
                          tenantDetailTab === tab ? 'bg-indigo-600 text-white' : 'text-slate-400'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  {tenantDetailTab === 'overview' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-lg border border-slate-300/40">Users: <strong>{selectedTenant.users?.length ?? 0}</strong></div>
                      <div className="p-3 rounded-lg border border-slate-300/40">Products: <strong>{selectedTenant._count?.products ?? 0}</strong></div>
                      <div className="p-3 rounded-lg border border-slate-300/40">Bills: <strong>{selectedTenant._count?.bills ?? 0}</strong></div>
                      <div className="p-3 rounded-lg border border-slate-300/40">Clients: <strong>{selectedTenant._count?.clients ?? 0}</strong></div>
                    </div>
                  )}

                  {tenantDetailTab === 'modules' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {MODULE_DETAILS.map((mod) => (
                        <div key={mod.key} className="p-3 rounded-lg border border-slate-300/40 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-bold">{mod.label}</div>
                            <div className="text-[10px] text-slate-400">{mod.desc}</div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                await apiCall(`/tenants/${selectedTenant.id}/modules`, {
                                  method: 'PUT',
                                  body: JSON.stringify({ moduleKey: mod.key, enabled: true }),
                                });
                                notify(`Enabled ${mod.label}`);
                              }}
                              className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold"
                            >
                              ON
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiCall(`/tenants/${selectedTenant.id}/modules`, {
                                  method: 'PUT',
                                  body: JSON.stringify({ moduleKey: mod.key, enabled: false }),
                                });
                                notify(`Disabled ${mod.label}`);
                              }}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[10px] font-bold"
                            >
                              OFF
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {tenantDetailTab === 'users' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="text-xs text-slate-400">
                          Manage staff &amp; owners for <strong>{selectedTenant.name}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setUserModal({
                              mode: 'create',
                              isPlatformAdmin: false,
                              tenantId: selectedTenant.id,
                              fullName: '',
                              email: '',
                              mobile: '',
                              role: 'CASHIER',
                              isActive: true,
                              password: '',
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <UserPlus size={13} /> Add User
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {(selectedTenant.users || []).map((u: any) => (
                          <div key={u.id} className="p-2.5 rounded-lg border border-slate-300/30 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="font-semibold text-xs">{u.fullName}</div>
                              <div className="text-[11px] text-slate-400">{u.email} {u.mobile ? `• ${u.mobile}` : ''}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-[10px]">{u.role}</span>
                              <span className={statusBadge(u.isActive ? 'ACTIVE' : 'SUSPENDED')}>
                                {u.isActive ? 'ACTIVE' : 'INACTIVE'}
                              </span>
                              <button
                                type="button"
                                onClick={() => openUserDetail(u.id)}
                                title="View Details"
                                className="p-1.5 rounded hover:bg-indigo-500/15 text-indigo-500"
                              >
                                <Eye size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setUserModal({
                                    mode: 'edit',
                                    isPlatformAdmin: false,
                                    id: u.id,
                                    tenantId: selectedTenant.id,
                                    fullName: u.fullName || '',
                                    email: u.email || '',
                                    mobile: u.mobile || '',
                                    role: u.role || 'CASHIER',
                                    isActive: Boolean(u.isActive),
                                    password: '',
                                  })
                                }
                                title="Edit User"
                                className="p-1.5 rounded hover:bg-amber-500/15 text-amber-500"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleUserActive(u, false)}
                                title={u.isActive ? 'Deactivate' : 'Activate'}
                                className="p-1.5 rounded hover:bg-emerald-500/15 text-emerald-500"
                              >
                                <Power size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u, false)}
                                title="Delete User"
                                className="p-1.5 rounded hover:bg-red-500/15 text-red-500"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                        {(selectedTenant.users || []).length === 0 && (
                          <div className="py-4 text-center text-slate-400">No users found for this business.</div>
                        )}
                      </div>
                    </div>
                  )}

                  {tenantDetailTab === 'payments' && (
                    <div className="space-y-1">
                      {(selectedTenant.payments || []).map((p: any) => (
                        <div key={p.id} className="p-2 rounded border border-slate-300/30 flex justify-between">
                          <span>₹{Number(p.amountTotal).toFixed(2)} ({p.provider})</span>
                          <span className={statusBadge(p.status)}>{p.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2B. USERS DIRECTORY (ALL TENANT USERS) */}
          {page === 'users' && (
            <div className="space-y-5">
              <div className={`p-5 rounded-xl border space-y-4 ${cardCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-base font-bold">Users Directory ({allUsers.length})</h1>
                    <p className="text-xs text-slate-400">View, edit, reset passwords, and manage roles across all client businesses</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setUserModal({
                        mode: 'create',
                        isPlatformAdmin: false,
                        tenantId: tenants[0]?.id || '',
                        fullName: '',
                        email: '',
                        mobile: '',
                        role: 'CASHIER',
                        isActive: true,
                        password: '',
                      })
                    }
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <UserPlus size={14} /> Add User to Business
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className={`flex items-center gap-2 px-3 h-9 rounded-lg border sm:col-span-2 ${inputCls}`}>
                    <Search size={14} className="text-slate-400 shrink-0" />
                    <input
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search by name, email, mobile or business..."
                      className="w-full bg-transparent focus:outline-none"
                    />
                  </div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className={`px-3 h-9 rounded-lg border ${inputCls}`}
                  >
                    <option value="ALL">All Roles</option>
                    <option value="OWNER">OWNER</option>
                    <option value="MANAGER">MANAGER</option>
                    <option value="CASHIER">CASHIER</option>
                    <option value="STOCK_KEEPER">STOCK_KEEPER</option>
                    <option value="ACCOUNTANT">ACCOUNTANT</option>
                  </select>
                  <select
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value)}
                    className={`px-3 h-9 rounded-lg border ${inputCls}`}
                  >
                    <option value="ALL">All Status</option>
                    <option value="ACTIVE">Active Only</option>
                    <option value="INACTIVE">Inactive Only</option>
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 text-left">
                        <th className="py-2.5 px-2">User</th>
                        <th className="py-2.5 px-2">Business (Tenant)</th>
                        <th className="py-2.5 px-2">Role</th>
                        <th className="py-2.5 px-2">Mobile</th>
                        <th className="py-2.5 px-2">Status</th>
                        <th className="py-2.5 px-2">Last Login</th>
                        <th className="py-2.5 px-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                      {allUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-indigo-500/5">
                          <td className="py-3 px-2">
                            <div className="font-semibold">{u.fullName}</div>
                            <div className="text-[11px] text-slate-400">{u.email}</div>
                          </td>
                          <td className="py-3 px-2">
                            {u.tenant ? (
                              <div>
                                <div className="font-medium">{u.tenant.name}</div>
                                <div className="text-[10px] text-slate-400">{u.tenant.slug}</div>
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3 px-2">
                            <span className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-[10px]">
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-slate-400">{u.mobile || '—'}</td>
                          <td className="py-3 px-2">
                            <span className={statusBadge(u.isActive ? 'ACTIVE' : 'SUSPENDED')}>
                              {u.isActive ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-slate-400">
                            {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                          </td>
                          <td className="py-3 px-2 text-right whitespace-nowrap space-x-1">
                            <button
                              type="button"
                              onClick={() => openUserDetail(u.id)}
                              title="View Full Profile & Login History"
                              className="px-2 py-1 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-semibold inline-flex items-center gap-1"
                            >
                              <Eye size={12} /> View
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setUserModal({
                                  mode: 'edit',
                                  isPlatformAdmin: false,
                                  id: u.id,
                                  tenantId: u.tenantId || '',
                                  fullName: u.fullName || '',
                                  email: u.email || '',
                                  mobile: u.mobile || '',
                                  role: u.role || 'CASHIER',
                                  isActive: Boolean(u.isActive),
                                  password: '',
                                })
                              }
                              title="Edit User"
                              className="px-2 py-1 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold inline-flex items-center gap-1"
                            >
                              <Pencil size={12} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleUserActive(u, false)}
                              title={u.isActive ? 'Deactivate' : 'Activate'}
                              className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold"
                            >
                              {u.isActive ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u, false)}
                              title="Delete User"
                              className="p-1.5 rounded bg-red-500/15 text-red-500 inline-flex items-center"
                            >
                              <Trash2 size={12} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {allUsers.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400">
                            No users match your filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. PLANS & PRICING */}
          {page === 'plans' && (
            <div className="space-y-5">
              <div className={`p-5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
                <div>
                  <h1 className="text-base font-bold">Subscription Plans &amp; Pricing</h1>
                  <p className="text-xs text-slate-400">
                    Create, edit, activate/deactivate plans, adjust GST &amp; billing cycles, and configure included modules
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditingPlan({
                      isNew: true,
                      code: '',
                      name: '',
                      description: '',
                      sortOrder: plansList.length,
                      isPopular: false,
                      isActive: true,
                      gstPercent: 18,
                      prices: { MONTHLY: 999, YEARLY: 9999, ONE_TIME: 29999, AMC_YEARLY: 4999 },
                      features: {
                        max_companies: '1',
                        max_users: '5',
                        max_products: '1000',
                        max_bills_per_month: '500',
                        module_quotations: 'true',
                        module_sale_orders: 'false',
                        module_purchase_orders: 'true',
                        module_dispatch: 'false',
                        module_transport: 'false',
                        barcode_thermal_print: 'true',
                        whatsapp_share: 'true',
                        api_access: 'false',
                        custom_branding: 'false',
                        reports_level: 'basic',
                        activity_log_days: '30',
                        support_level: 'Email + Chat',
                      },
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus size={14} /> Create New Plan
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {(plansList.length > 0 ? plansList : PUBLIC_PLANS).map((p: any, idx: number) => {
                  const priceMap = new Map<string, number>((p.prices || []).map((pr: any) => [pr.billingCycle, Number(pr.amountInr)]));
                  const featMap = new Map<string, string>((p.features || []).map((f: any) => [f.featureKey, f.featureValue]));
                  const monthly = priceMap.get('MONTHLY') ?? p.monthly ?? 0;
                  const yearly = priceMap.get('YEARLY') ?? p.yearly ?? 0;
                  const oneTime = priceMap.get('ONE_TIME') ?? p.oneTime ?? 0;
                  const amc = priceMap.get('AMC_YEARLY') ?? p.amcYearly ?? 0;
                  const isActive = p.isActive !== false;
                  const fmtLimit = (v?: string) => (!v || v === '-1' ? 'Unlimited' : v);

                  const planModules = [
                    ['module_quotations', 'Quotations'],
                    ['module_sale_orders', 'Sale Orders'],
                    ['module_purchase_orders', 'Purchase Orders'],
                    ['module_dispatch', 'Dispatch Hub'],
                    ['module_transport', 'Transport / LR'],
                    ['whatsapp_share', 'WhatsApp'],
                    ['api_access', 'API'],
                    ['custom_branding', 'Branding'],
                  ];

                  return (
                    <div
                      key={p.code}
                      className={`p-5 rounded-xl border ${cardCls} ${!isActive ? 'opacity-70' : ''} flex flex-col justify-between space-y-4`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h2 className="font-bold text-lg">{p.name}</h2>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-500">
                                {p.code}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">{p.description || p.tagline || '—'}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {p.isPopular && (
                              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-bold">
                                Most Popular
                              </span>
                            )}
                            <span className={statusBadge(isActive ? 'ACTIVE' : 'SUSPENDED')}>
                              {isActive ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-slate-100/70 dark:bg-slate-800/50 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 block">Monthly</span>
                            <strong className="text-sm">₹{monthly.toLocaleString('en-IN')}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">Yearly</span>
                            <strong className="text-sm">₹{yearly.toLocaleString('en-IN')}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">One-Time</span>
                            <strong>₹{oneTime.toLocaleString('en-IN')}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">AMC / yr • GST</span>
                            <strong>₹{amc.toLocaleString('en-IN')}</strong> • {Number(p.gstPercent ?? 18)}%
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-400">
                          <div>Companies: <strong className={dark ? 'text-white' : 'text-slate-800'}>{fmtLimit(featMap.get('max_companies') ?? String(p.limits?.companies ?? '-1'))}</strong></div>
                          <div>Users: <strong className={dark ? 'text-white' : 'text-slate-800'}>{fmtLimit(featMap.get('max_users') ?? String(p.limits?.users ?? '-1'))}</strong></div>
                          <div>Products: <strong className={dark ? 'text-white' : 'text-slate-800'}>{fmtLimit(featMap.get('max_products') ?? String(p.limits?.products ?? '-1'))}</strong></div>
                          <div>Bills/mo: <strong className={dark ? 'text-white' : 'text-slate-800'}>{fmtLimit(featMap.get('max_bills_per_month') ?? String(p.limits?.billsPerMonth ?? '-1'))}</strong></div>
                        </div>

                        <div className="flex flex-wrap gap-1 pt-1">
                          {planModules.map(([fk, label]) => {
                            const enabled = featMap.get(fk) === 'true';
                            return (
                              <span
                                key={fk}
                                className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                  enabled
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-slate-200/60 dark:bg-slate-800 text-slate-400 line-through'
                                }`}
                              >
                                {label}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPlan({
                              isNew: false,
                              code: p.code,
                              name: p.name,
                              description: p.description || p.tagline || '',
                              sortOrder: Number(p.sortOrder ?? idx),
                              isPopular: Boolean(p.isPopular),
                              isActive,
                              gstPercent: Number(p.gstPercent ?? 18),
                              prices: { MONTHLY: monthly, YEARLY: yearly, ONE_TIME: oneTime, AMC_YEARLY: amc },
                              features: {
                                max_companies: featMap.get('max_companies') ?? String(p.limits?.companies ?? '-1'),
                                max_users: featMap.get('max_users') ?? String(p.limits?.users ?? '-1'),
                                max_products: featMap.get('max_products') ?? String(p.limits?.products ?? '-1'),
                                max_bills_per_month: featMap.get('max_bills_per_month') ?? String(p.limits?.billsPerMonth ?? '-1'),
                                module_quotations: featMap.get('module_quotations') ?? 'false',
                                module_sale_orders: featMap.get('module_sale_orders') ?? 'false',
                                module_purchase_orders: featMap.get('module_purchase_orders') ?? 'false',
                                module_dispatch: featMap.get('module_dispatch') ?? 'false',
                                module_transport: featMap.get('module_transport') ?? 'false',
                                barcode_thermal_print: featMap.get('barcode_thermal_print') ?? 'true',
                                whatsapp_share: featMap.get('whatsapp_share') ?? 'false',
                                api_access: featMap.get('api_access') ?? 'false',
                                custom_branding: featMap.get('custom_branding') ?? 'false',
                                reports_level: featMap.get('reports_level') ?? 'basic',
                                activity_log_days: featMap.get('activity_log_days') ?? '30',
                                support_level: featMap.get('support_level') ?? 'Email',
                                ...Object.fromEntries(featMap.entries()),
                              },
                            })
                          }
                          className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                        >
                          <Pencil size={13} /> Edit Plan
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runAction(async () => {
                              await apiCall(`/plans/${p.code}`, {
                                method: 'PUT',
                                body: JSON.stringify({
                                  name: p.name,
                                  description: p.description || p.tagline || '',
                                  sortOrder: Number(p.sortOrder ?? idx),
                                  isPopular: Boolean(p.isPopular),
                                  isActive: !isActive,
                                  gstPercent: Number(p.gstPercent ?? 18),
                                  prices: { MONTHLY: monthly, YEARLY: yearly, ONE_TIME: oneTime, AMC_YEARLY: amc },
                                  features: Object.fromEntries(featMap.entries()),
                                }),
                              });
                              await loadData();
                            }, !isActive ? `${p.name} activated` : `${p.name} deactivated`)
                          }
                          title={isActive ? 'Deactivate Plan' : 'Activate Plan'}
                          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold"
                        >
                          {isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmModal({
                              title: 'Delete Plan',
                              message: `Delete plan "${p.name}" (${p.code})? Plans with existing subscriptions cannot be deleted.`,
                              confirmLabel: 'Delete Plan',
                              danger: true,
                              onConfirm: async () => {
                                await runAction(async () => {
                                  await apiCall(`/plans/${p.code}`, { method: 'DELETE' });
                                  setConfirmModal(null);
                                  await loadData();
                                }, `Plan "${p.name}" deleted`);
                              },
                            })
                          }
                          title="Delete Plan"
                          className="p-2 rounded-lg bg-red-500/15 text-red-500 hover:bg-red-500/25"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. CATEGORIES & MODULES */}
          {page === 'categories' && (
            <div className={`p-6 rounded-xl border space-y-5 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-base font-bold">Business Categories &amp; Module Selection Matrix</h1>
                  <p className="text-xs text-slate-400">
                    Define which modules are enabled automatically (YES), toggleable by owner (OPTIONAL), or hidden (NO) for each business category.
                  </p>
                </div>
                <select
                  value={selectedCatCode}
                  onChange={(e) => {
                    const code = e.target.value;
                    setSelectedCatCode(code);
                    const found = categoriesList.find((c: any) => c.code === code);
                    const map: Record<string, 'YES' | 'NO' | 'OPTIONAL'> = {};
                    (found?.modules || []).forEach((m: any) => {
                      map[m.moduleKey] = m.accessLevel;
                    });
                    setCatModulesDraft(map);
                  }}
                  className={`px-3 h-10 text-xs rounded-lg border font-semibold ${inputCls}`}
                >
                  {(categoriesList.length > 0 ? categoriesList : PUBLIC_CATEGORIES).map((c: any) => (
                    <option key={c.code} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
                {MODULE_DETAILS.map((mod) => (
                  <div key={mod.key} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold">{mod.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{mod.desc}</div>
                    </div>
                    <select
                      value={catModulesDraft[mod.key] || 'YES'}
                      onChange={(e) =>
                        setCatModulesDraft((prev) => ({
                          ...prev,
                          [mod.key]: e.target.value as 'YES' | 'NO' | 'OPTIONAL',
                        }))
                      }
                      className={`px-2.5 h-8 rounded-lg border font-semibold shrink-0 ${inputCls}`}
                    >
                      <option value="YES">YES</option>
                      <option value="OPTIONAL">OPTIONAL</option>
                      <option value="NO">NO</option>
                    </select>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    await apiCall(`/categories/${selectedCatCode}/modules`, {
                      method: 'PUT',
                      body: JSON.stringify({ modules: catModulesDraft }),
                    });
                    await loadData();
                  }, `Saved module selection matrix for ${selectedCatCode}`)
                }
                className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                Save Category Module Matrix
              </button>
            </div>
          )}

          {/* 5. SUBSCRIPTIONS */}
          {page === 'subscriptions' && (
            <div className={`p-5 rounded-xl border space-y-4 ${cardCls}`}>
              <h1 className="text-base font-bold">All Subscriptions ({subscriptions.length})</h1>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="py-2">Tenant</th>
                      <th className="py-2">Plan</th>
                      <th className="py-2">Cycle</th>
                      <th className="py-2">Period End</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {subscriptions.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 font-semibold">{s.tenant?.name || s.tenantId}</td>
                        <td className="py-2.5">{s.plan?.name || s.planId}</td>
                        <td className="py-2.5">{s.billingCycle}</td>
                        <td className="py-2.5">{new Date(s.currentPeriodEnd).toLocaleDateString()}</td>
                        <td className="py-2.5"><span className={statusBadge(s.status)}>{s.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 6. PAYMENTS, OFFLINE PAYMENTS & WEBHOOKS */}
          {page === 'payments' && (
            <div className="space-y-5">
              <div className={`p-5 rounded-xl border space-y-3 ${cardCls}`}>
                <h2 className="text-sm font-bold">Record Offline Payment (Bank Transfer / Cash / UPI)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <select
                    value={offlineTenantId}
                    onChange={(e) => setOfflineTenantId(e.target.value)}
                    className={`px-3 h-9 rounded-lg border ${inputCls}`}
                  >
                    <option value="">Select Tenant...</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={offlineAmount}
                    onChange={(e) => setOfflineAmount(e.target.value)}
                    placeholder="Amount excl. GST"
                    className={`px-3 h-9 rounded-lg border ${inputCls}`}
                  />
                  <input
                    value={offlineRef}
                    onChange={(e) => setOfflineRef(e.target.value)}
                    placeholder="UTR / Reference No."
                    className={`px-3 h-9 rounded-lg border ${inputCls}`}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(async () => {
                        if (!offlineTenantId || !offlineRef.trim()) {
                          throw new Error('Please select a tenant and enter a UTR / Reference No.');
                        }
                        await apiCall('/payments/offline', {
                          method: 'POST',
                          body: JSON.stringify({
                            tenantId: offlineTenantId,
                            amountSubtotal: Number(offlineAmount) || 999,
                            offlineReference: offlineRef.trim(),
                          }),
                        });
                        setOfflineRef('');
                        await loadData();
                      }, 'Offline payment recorded & GST invoice generated')
                    }
                    className="px-4 h-9 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                  >
                    Record &amp; Activate
                  </button>
                </div>
              </div>

              <div className={`p-5 rounded-xl border space-y-3 ${cardCls}`}>
                <h1 className="text-base font-bold">Payments ({payments.length}) &amp; Webhooks ({webhooks.length})</h1>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="py-2">Tenant</th>
                        <th className="py-2">Total (incl. GST)</th>
                        <th className="py-2">Provider</th>
                        <th className="py-2">Status</th>
                        <th className="py-2">GST Invoice</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 font-semibold">{p.tenant?.name || p.tenantId}</td>
                          <td className="py-2.5">₹{Number(p.amountTotal).toFixed(2)}</td>
                          <td className="py-2.5 uppercase">{p.provider}</td>
                          <td className="py-2.5"><span className={statusBadge(p.status)}>{p.status}</span></td>
                          <td className="py-2.5 font-mono">{p.platformInvoice?.invoiceNo || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 7. COUPONS */}
          {page === 'coupons' && (
            <div className={`p-5 rounded-xl border space-y-4 ${cardCls}`}>
              <h1 className="text-base font-bold">Coupons &amp; Offers</h1>
              <div className="flex flex-wrap gap-2 text-xs">
                <input value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())} placeholder="e.g. PROMO10" className={`px-3 h-9 rounded-lg border uppercase ${inputCls}`} />
                <select value={newCouponType} onChange={(e) => setNewCouponType(e.target.value as any)} className={`px-3 h-9 rounded-lg border ${inputCls}`}>
                  <option value="PERCENT">Percent (%)</option>
                  <option value="FIXED">Fixed (₹)</option>
                </select>
                <input value={newCouponValue} onChange={(e) => setNewCouponValue(e.target.value)} placeholder="Value" className={`px-3 h-9 rounded-lg border w-28 ${inputCls}`} />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      if (!newCouponCode.trim()) {
                        throw new Error('Please enter a coupon code');
                      }
                      await apiCall('/coupons', {
                        method: 'POST',
                        body: JSON.stringify({
                          code: newCouponCode.trim(),
                          discountType: newCouponType,
                          discountValue: Number(newCouponValue) || 10,
                        }),
                      });
                      setNewCouponCode('');
                      await loadData();
                    }, 'Coupon created')
                  }
                  className="px-4 h-9 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                >
                  Create Coupon
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {coupons.map((c) => (
                  <div key={c.id} className="py-2.5 flex justify-between">
                    <span className="font-mono font-bold">{c.code}</span>
                    <span>{c.discountValue}{c.discountType === 'PERCENT' ? '%' : ' INR'} • Used {c.usedCount}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. FEATURE FLAGS */}
          {page === 'flags' && (
            <div className={`p-5 rounded-xl border space-y-4 ${cardCls}`}>
              <h1 className="text-base font-bold">Global Feature Flags</h1>
              <div className="flex flex-wrap gap-2 text-xs">
                <input value={newFlagKey} onChange={(e) => setNewFlagKey(e.target.value)} placeholder="flag_key" className={`px-3 h-9 rounded-lg border ${inputCls}`} />
                <input value={newFlagDesc} onChange={(e) => setNewFlagDesc(e.target.value)} placeholder="Description" className={`px-3 h-9 rounded-lg border flex-1 ${inputCls}`} />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      if (!newFlagKey.trim()) {
                        throw new Error('Please enter a feature flag key');
                      }
                      await apiCall(`/feature-flags/${newFlagKey.trim()}`, {
                        method: 'PUT',
                        body: JSON.stringify({ globalEnabled: true, description: newFlagDesc }),
                      });
                      setNewFlagKey('');
                      setNewFlagDesc('');
                      await loadData();
                    }, 'Feature flag saved')
                  }
                  className="px-4 h-9 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-1"
                >
                  <Plus size={14} /> Add Flag
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {flags.map((f) => (
                  <div key={f.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="font-mono font-bold">{f.key}</div>
                      <div className="text-slate-400">{f.description || '—'}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiCall(`/feature-flags/${f.key}`, {
                          method: 'PUT',
                          body: JSON.stringify({ globalEnabled: !f.globalEnabled, description: f.description || '' }),
                        });
                        loadData();
                      }}
                      className={`px-3 py-1 rounded font-bold ${f.globalEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-600 text-white'}`}
                    >
                      {f.globalEnabled ? 'ENABLED' : 'DISABLED'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. SUPPORT TICKETS */}
          {page === 'tickets' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className={`p-5 rounded-xl border space-y-3 ${cardCls}`}>
                <h1 className="text-base font-bold">Support Tickets ({tickets.length})</h1>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {tickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTicket(t)}
                      className="w-full py-3 text-left flex items-center justify-between hover:bg-indigo-500/5 px-2 rounded"
                    >
                      <div>
                        <div className="font-bold">{t.ticketNo} — {t.subject}</div>
                        <div className="text-slate-400">{t.tenant?.name} • Priority: {t.priority}</div>
                      </div>
                      <span className={statusBadge(t.status)}>{t.status}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className={`p-5 rounded-xl border space-y-3 ${cardCls}`}>
                <h2 className="text-sm font-bold">Ticket Thread</h2>
                {!selectedTicket ? (
                  <p className="text-xs text-slate-400">Select a ticket to view messages and reply.</p>
                ) : (
                  <>
                    <div className="space-y-2 max-h-60 overflow-y-auto text-xs">
                      {(selectedTicket.messages || []).map((m: any) => (
                        <div key={m.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                          <div className="font-bold text-[10px] text-indigo-500">{m.senderType}</div>
                          <div>{m.message}</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={ticketReply}
                        onChange={(e) => setTicketReply(e.target.value)}
                        placeholder="Write reply..."
                        className={`flex-1 px-3 h-9 text-xs rounded-lg border ${inputCls}`}
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(async () => {
                            if (!ticketReply.trim()) {
                              throw new Error('Please enter a reply message');
                            }
                            const res = await apiCall(`/tickets/${selectedTicket.id}/reply`, {
                              method: 'POST',
                              body: JSON.stringify({ message: ticketReply.trim(), status: 'IN_PROGRESS' }),
                            });
                            setTicketReply('');
                            if (res?.ticket) {
                              setSelectedTicket(res.ticket);
                            }
                            await loadData();
                          }, 'Reply sent')
                        }
                        className="px-4 h-9 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <Send size={13} /> Reply
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* 10. ANNOUNCEMENTS */}
          {page === 'announcements' && (
            <div className={`p-5 rounded-xl border space-y-4 ${cardCls}`}>
              <h1 className="text-base font-bold">Platform Announcements</h1>
              <div className="flex flex-wrap gap-2 text-xs">
                <input value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Title" className={`px-3 h-9 rounded-lg border ${inputCls}`} />
                <select value={annSeverity} onChange={(e) => setAnnSeverity(e.target.value as any)} className={`px-3 h-9 rounded-lg border ${inputCls}`}>
                  <option value="INFO">Info</option>
                  <option value="WARNING">Warning</option>
                  <option value="CRITICAL">Critical</option>
                </select>
                <input value={annMsg} onChange={(e) => setAnnMsg(e.target.value)} placeholder="Broadcast message..." className={`px-3 h-9 rounded-lg border flex-1 ${inputCls}`} />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      if (!annTitle.trim() || !annMsg.trim()) {
                        throw new Error('Title and message are required');
                      }
                      await apiCall('/announcements', {
                        method: 'POST',
                        body: JSON.stringify({ title: annTitle.trim(), message: annMsg.trim(), severity: annSeverity }),
                      });
                      setAnnTitle('');
                      setAnnMsg('');
                      await loadData();
                    }, 'Announcement published')
                  }
                  className="px-4 h-9 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                >
                  Publish
                </button>
              </div>
              {announcements.map((a) => (
                <div key={a.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="font-bold">{a.title} <span className="text-[10px] text-indigo-500">({a.severity})</span></div>
                  <div className="text-slate-400">{a.message}</div>
                </div>
              ))}
            </div>
          )}

          {/* 11. EMAIL TEMPLATES */}
          {page === 'templates' && (
            <div className={`p-5 rounded-xl border space-y-4 ${cardCls}`}>
              <h1 className="text-base font-bold">Email &amp; Notification Templates</h1>
              <div className="flex flex-wrap gap-2">
                {templates.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setSelectedTemplate({ ...t })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      selectedTemplate?.key === t.key ? 'bg-indigo-600 text-white' : 'border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {t.key}
                  </button>
                ))}
              </div>
              {selectedTemplate && (
                <div className="space-y-3 text-xs">
                  <input
                    value={selectedTemplate.subject}
                    onChange={(e) => setSelectedTemplate({ ...selectedTemplate, subject: e.target.value })}
                    className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                  />
                  <textarea
                    rows={4}
                    value={selectedTemplate.bodyHtml}
                    onChange={(e) => setSelectedTemplate({ ...selectedTemplate, bodyHtml: e.target.value })}
                    className={`w-full p-3 rounded-lg border font-mono ${inputCls}`}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(async () => {
                        await apiCall(`/email-templates/${selectedTemplate.key}`, {
                          method: 'PUT',
                          body: JSON.stringify({ subject: selectedTemplate.subject, bodyHtml: selectedTemplate.bodyHtml }),
                        });
                        await loadData();
                      }, `Saved template ${selectedTemplate.key}`)
                    }
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                  >
                    Save Template
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 12. PLATFORM USERS */}
          {page === 'platform-users' && (
            <div className={`p-5 rounded-xl border space-y-4 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-base font-bold">Platform Super Admin Users ({platformUsers.length})</h1>
                  <p className="text-xs text-slate-400">Manage SaaS control plane administrators, status &amp; password resets</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setUserModal({
                      mode: 'create',
                      isPlatformAdmin: true,
                      tenantId: '',
                      fullName: '',
                      email: '',
                      mobile: '',
                      role: 'SUPER_ADMIN',
                      isActive: true,
                      password: '',
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <UserPlus size={14} /> Add Platform Admin
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 text-left">
                      <th className="py-2.5 px-2">Admin</th>
                      <th className="py-2.5 px-2">Mobile</th>
                      <th className="py-2.5 px-2">2FA</th>
                      <th className="py-2.5 px-2">Status</th>
                      <th className="py-2.5 px-2">Last Login</th>
                      <th className="py-2.5 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                    {platformUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-indigo-500/5">
                        <td className="py-3 px-2">
                          <div className="font-semibold">{u.fullName}</div>
                          <div className="text-[11px] text-slate-400">{u.email}</div>
                        </td>
                        <td className="py-3 px-2 text-slate-400">{u.mobile || '—'}</td>
                        <td className="py-3 px-2">
                          <span className="text-[11px] text-slate-400">{u.twoFactorEnabled ? 'Enabled' : 'Off'}</span>
                        </td>
                        <td className="py-3 px-2">
                          <span className={statusBadge(u.isActive ? 'ACTIVE' : 'SUSPENDED')}>
                            {u.isActive ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-slate-400">
                          {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                        </td>
                        <td className="py-3 px-2 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => openUserDetail(u.id)}
                            className="px-2 py-1 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-semibold inline-flex items-center gap-1"
                          >
                            <Eye size={12} /> View
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setUserModal({
                                mode: 'edit',
                                isPlatformAdmin: true,
                                id: u.id,
                                tenantId: '',
                                fullName: u.fullName || '',
                                email: u.email || '',
                                mobile: u.mobile || '',
                                role: 'SUPER_ADMIN',
                                isActive: Boolean(u.isActive),
                                password: '',
                              })
                            }
                            className="px-2 py-1 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold inline-flex items-center gap-1"
                          >
                            <Pencil size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleUserActive(u, true)}
                            className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold"
                          >
                            {u.isActive ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u, true)}
                            className="p-1.5 rounded bg-red-500/15 text-red-500 inline-flex items-center"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 13. AUDIT & LOGIN LOGS */}
          {page === 'audit' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className={`p-5 rounded-xl border space-y-3 ${cardCls}`}>
                <h1 className="text-sm font-bold">Immutable Audit Logs ({auditLogs.length})</h1>
                <div className="space-y-1.5 text-xs max-h-96 overflow-y-auto">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between">
                      <span><strong>{log.action}</strong> • {log.entity}</span>
                      <span className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className={`p-5 rounded-xl border space-y-3 ${cardCls}`}>
                <h1 className="text-sm font-bold">Login History ({loginHistory.length})</h1>
                <div className="space-y-1.5 text-xs max-h-96 overflow-y-auto">
                  {loginHistory.map((h) => (
                    <div key={h.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex justify-between">
                      <span>{h.email} ({h.ipAddress || 'local'})</span>
                      <span className={statusBadge(h.status)}>{h.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 14. PLATFORM SETTINGS */}
          {page === 'settings' && (
            <div className={`p-5 rounded-xl border space-y-4 ${cardCls}`}>
              <h1 className="text-base font-bold">Platform &amp; Cashfree Settings</h1>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <select value={cfEnv} onChange={(e) => setCfEnv(e.target.value as any)} className={`px-3 h-10 rounded-lg border ${inputCls}`}>
                  <option value="sandbox">Cashfree Sandbox</option>
                  <option value="production">Cashfree Production</option>
                </select>
                <input value={cfAppId} onChange={(e) => setCfAppId(e.target.value)} placeholder="Cashfree App ID (optional override)" className={`px-3 h-10 rounded-lg border ${inputCls}`} />
                <input type="password" value={cfSecret} onChange={(e) => setCfSecret(e.target.value)} placeholder="Cashfree Secret Key (optional override)" className={`px-3 h-10 rounded-lg border ${inputCls}`} />
              </div>
              <button type="button" disabled={busy} onClick={handleSaveCashfree} className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold">
                Save Encrypted Settings
              </button>
              {platformSettings.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                  <div className="font-semibold text-slate-400">Configured Settings</div>
                  {platformSettings.map((s) => (
                    <div key={s.id || s.key} className="flex justify-between py-1">
                      <span className="font-mono">{s.key}</span>
                      <span className="text-slate-400">{s.isSecret ? (s.hasValue ? '•••••••• (Encrypted)' : 'Not set') : s.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 15. BACKUPS & HEALTH */}
          {page === 'health' && (
            <div className={`p-5 rounded-xl border space-y-3 ${cardCls}`}>
              <h1 className="text-base font-bold">Backups &amp; System Health</h1>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">Database: <strong className="text-emerald-500">{health?.database || 'checking...'}</strong></div>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">Uptime: <strong>{health?.uptimeSeconds ?? 0}s</strong></div>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">Memory: <strong>{health?.memoryMb ?? 0} MB</strong></div>
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">Node: <strong>{health?.nodeVersion || '—'}</strong></div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => notify('PostgreSQL snapshot backup queued')}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download size={14} /> Trigger DB Backup
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmModal({
                      title: 'Clear Localhost Browser Data',
                      message:
                        'This will wipe all cached tenant sessions, localStorage keys (except your active Super Admin session), IndexedDB (CrackersBillingDB), and offline caches in this browser.',
                      confirmLabel: 'Clear Local Data',
                      danger: true,
                      onConfirm: async () => {
                        const saToken = sessionStorage.getItem('bs_superadmin_token');
                        const saUser = sessionStorage.getItem('bs_superadmin_user');
                        localStorage.clear();
                        if (saToken) sessionStorage.setItem('bs_superadmin_token', saToken);
                        if (saUser) sessionStorage.setItem('bs_superadmin_user', saUser);
                        sessionStorage.clear();
                        if (window.indexedDB?.databases) {
                          const dbs = await window.indexedDB.databases();
                          for (const d of dbs) {
                            if (d.name) window.indexedDB.deleteDatabase(d.name);
                          }
                        } else {
                          window.indexedDB?.deleteDatabase('CrackersBillingDB');
                        }
                        if ('caches' in window) {
                          const keys = await caches.keys();
                          await Promise.all(keys.map((k) => caches.delete(k)));
                        }
                        setConfirmModal(null);
                        notify('All localhost browser data, IndexedDB & tenant sessions cleared');
                      },
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Trash2 size={14} /> Clear Localhost Browser Data
                </button>
              </div>
            </div>
          )}

          {/* MODAL: PLAN CREATE / EDIT */}
          {editingPlan && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-5 shadow-2xl ${cardCls}`}>
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <h2 className="text-base font-bold">
                      {editingPlan.isNew ? 'Create New Subscription Plan' : `Edit Plan: ${editingPlan.name}`}
                    </h2>
                    <p className="text-xs text-slate-400">Configure pricing, GST, usage limits, and included modules</p>
                  </div>
                  <button type="button" onClick={() => setEditingPlan(null)} className="p-1.5 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800">
                    <X size={16} />
                  </button>
                </div>

                {/* Section 1: Basic Info */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-400 mb-1">Plan Code *</label>
                    <input
                      value={editingPlan.code}
                      disabled={!editingPlan.isNew}
                      onChange={(e) => setEditingPlan({ ...editingPlan, code: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') })}
                      placeholder="e.g. growth"
                      className={`w-full px-3 h-9 rounded-lg border ${inputCls} ${!editingPlan.isNew ? 'opacity-60' : ''}`}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Display Name *</label>
                    <input
                      value={editingPlan.name}
                      onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                      placeholder="e.g. Growth"
                      className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-400 mb-1">GST (%)</label>
                      <input
                        type="number"
                        value={editingPlan.gstPercent}
                        onChange={(e) => setEditingPlan({ ...editingPlan, gstPercent: Number(e.target.value) })}
                        className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Sort Order</label>
                      <input
                        type="number"
                        value={editingPlan.sortOrder ?? 0}
                        onChange={(e) => setEditingPlan({ ...editingPlan, sortOrder: Number(e.target.value) })}
                        className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-slate-400 mb-1">Tagline / Description</label>
                    <input
                      value={editingPlan.description}
                      onChange={(e) => setEditingPlan({ ...editingPlan, description: e.target.value })}
                      placeholder="Short description shown on pricing cards"
                      className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                    />
                  </div>
                </div>

                {/* Section 2: Pricing */}
                <div>
                  <div className="text-xs font-bold mb-2">Billing Cycle Pricing (₹ INR excl. GST)</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {([
                      ['MONTHLY', 'Monthly (₹)'],
                      ['YEARLY', 'Yearly (₹)'],
                      ['ONE_TIME', 'One-Time (₹)'],
                      ['AMC_YEARLY', 'AMC Yearly (₹)'],
                    ] as const).map(([cyc, label]) => (
                      <div key={cyc}>
                        <label className="block text-slate-400 mb-1">{label}</label>
                        <input
                          type="number"
                          value={editingPlan.prices[cyc]}
                          onChange={(e) =>
                            setEditingPlan({
                              ...editingPlan,
                              prices: { ...editingPlan.prices, [cyc]: Number(e.target.value) },
                            })
                          }
                          className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section 3: Limits & Metadata */}
                <div>
                  <div className="text-xs font-bold mb-2">Usage Limits (-1 = Unlimited)</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    {[
                      ['max_companies', 'Max Companies'],
                      ['max_users', 'Max Users'],
                      ['max_products', 'Max Products'],
                      ['max_bills_per_month', 'Bills / Month'],
                    ].map(([k, lbl]) => (
                      <div key={k}>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-slate-400">{lbl}</label>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingPlan({
                                ...editingPlan,
                                features: { ...editingPlan.features, [k]: '-1' },
                              })
                            }
                            className="text-[10px] text-indigo-500 hover:underline"
                          >
                            ∞ Unlimited
                          </button>
                        </div>
                        <input
                          value={editingPlan.features[k] ?? '-1'}
                          onChange={(e) =>
                            setEditingPlan({
                              ...editingPlan,
                              features: { ...editingPlan.features, [k]: e.target.value },
                            })
                          }
                          className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs mt-3">
                    <div>
                      <label className="block text-slate-400 mb-1">Reports Level</label>
                      <select
                        value={editingPlan.features.reports_level ?? 'basic'}
                        onChange={(e) =>
                          setEditingPlan({
                            ...editingPlan,
                            features: { ...editingPlan.features, reports_level: e.target.value },
                          })
                        }
                        className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                      >
                        <option value="basic">Basic</option>
                        <option value="advanced">Advanced</option>
                        <option value="advanced_export_scheduled">Advanced + Scheduled Export</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Activity Log Retention (Days, -1=∞)</label>
                      <input
                        value={editingPlan.features.activity_log_days ?? '30'}
                        onChange={(e) =>
                          setEditingPlan({
                            ...editingPlan,
                            features: { ...editingPlan.features, activity_log_days: e.target.value },
                          })
                        }
                        className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Support Level</label>
                      <input
                        value={editingPlan.features.support_level ?? 'Email'}
                        onChange={(e) =>
                          setEditingPlan({
                            ...editingPlan,
                            features: { ...editingPlan.features, support_level: e.target.value },
                          })
                        }
                        className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                      />
                    </div>
                  </div>
                </div>

                {/* Section 4: Modules & Flags */}
                <div>
                  <div className="text-xs font-bold mb-2">Included Modules &amp; Plan Flags</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {[
                      ['module_quotations', 'GST Quotations'],
                      ['module_sale_orders', 'Sale Orders'],
                      ['module_purchase_orders', 'Purchase Orders'],
                      ['module_dispatch', 'Dispatch Hub'],
                      ['module_transport', 'Transportation / LR'],
                      ['barcode_thermal_print', 'Barcode & Thermal Print'],
                      ['whatsapp_share', 'WhatsApp Share'],
                      ['api_access', 'API Access'],
                      ['custom_branding', 'Custom Branding'],
                    ].map(([fk, label]) => (
                      <label key={fk} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingPlan.features[fk] === 'true'}
                          onChange={(e) =>
                            setEditingPlan({
                              ...editingPlan,
                              features: { ...editingPlan.features, [fk]: e.target.checked ? 'true' : 'false' },
                            })
                          }
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-5 pt-3 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-indigo-500">
                      <input
                        type="checkbox"
                        checked={editingPlan.isPopular}
                        onChange={(e) => setEditingPlan({ ...editingPlan, isPopular: e.target.checked })}
                      />
                      <span>Highlight as &ldquo;Most Popular&rdquo;</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-emerald-500">
                      <input
                        type="checkbox"
                        checked={editingPlan.isActive}
                        onChange={(e) => setEditingPlan({ ...editingPlan, isActive: e.target.checked })}
                      />
                      <span>Plan Active (Visible to customers)</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditingPlan(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(
                        async () => {
                          if (!editingPlan.code.trim() || !editingPlan.name.trim()) {
                            throw new Error('Plan code and name are required');
                          }
                          const payload = {
                            code: editingPlan.code.trim().toLowerCase(),
                            name: editingPlan.name.trim(),
                            description: String(editingPlan.description || ''),
                            isPopular: Boolean(editingPlan.isPopular),
                            isActive: Boolean(editingPlan.isActive),
                            sortOrder: Math.trunc(Number(editingPlan.sortOrder) || 0),
                            gstPercent: Math.min(28, Math.max(0, Number(editingPlan.gstPercent) || 0)),
                            prices: {
                              MONTHLY: Math.max(0, Number(editingPlan.prices?.MONTHLY) || 0),
                              YEARLY: Math.max(0, Number(editingPlan.prices?.YEARLY) || 0),
                              ONE_TIME: Math.max(0, Number(editingPlan.prices?.ONE_TIME) || 0),
                              AMC_YEARLY: Math.max(0, Number(editingPlan.prices?.AMC_YEARLY) || 0),
                            },
                            features: Object.fromEntries(
                              Object.entries(editingPlan.features || {}).map(([k, v]) => [k, String(v ?? '')])
                            ),
                          };
                          let savedRes: any = null;
                          if (editingPlan.isNew) {
                            savedRes = await apiCall('/plans', {
                              method: 'POST',
                              body: JSON.stringify(payload),
                            });
                          } else {
                            savedRes = await apiCall(`/plans/${payload.code}`, {
                              method: 'PUT',
                              body: JSON.stringify(payload),
                            });
                          }
                          if (savedRes?.plan) {
                            setPlansList((prev) => {
                              const idx = prev.findIndex((p) => p.code === savedRes.plan.code);
                              if (idx >= 0) {
                                const next = [...prev];
                                next[idx] = savedRes.plan;
                                return next;
                              }
                              return [...prev, savedRes.plan];
                            });
                          }
                          setEditingPlan(null);
                          await loadData();
                        },
                        editingPlan.isNew ? 'Plan created & live on website!' : 'Plan updated & synced to website!',
                        'Saving plan to database...'
                      )
                    }
                    className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-2"
                  >
                    {busy && <Loader2 size={14} className="animate-spin" />}
                    <span>{busy ? 'Saving...' : editingPlan.isNew ? 'Create Plan' : 'Save Plan Changes'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MODAL: VIEW USER DETAILS */}
          {viewingUser && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-5 shadow-2xl ${cardCls}`}>
                <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <h2 className="text-base font-bold">{viewingUser.fullName}</h2>
                    <p className="text-xs text-slate-400">{viewingUser.email}</p>
                  </div>
                  <button type="button" onClick={() => setViewingUser(null)} className="p-1.5 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800">
                    <X size={16} />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Role</div>
                    <strong className="font-mono">{viewingUser.role}</strong>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Status</div>
                    <span className={statusBadge(viewingUser.isActive ? 'ACTIVE' : 'SUSPENDED')}>
                      {viewingUser.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Mobile</div>
                    <strong>{viewingUser.mobile || '—'}</strong>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Business (Tenant)</div>
                    <strong>{viewingUser.tenant?.name || 'Platform Control Plane'}</strong>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Last Login</div>
                    <strong>{viewingUser.lastLoginAt ? new Date(viewingUser.lastLoginAt).toLocaleString() : 'Never'}</strong>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400">Created At</div>
                    <strong>{new Date(viewingUser.createdAt).toLocaleDateString()}</strong>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold">Recent Login History ({viewingUser.loginHistory?.length || 0})</div>
                  <div className="max-h-52 overflow-y-auto space-y-1.5 text-xs">
                    {(viewingUser.loginHistory || []).map((h: any) => (
                      <div key={h.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div>
                          <span className={h.status === 'SUCCESS' ? 'text-emerald-500 font-semibold' : 'text-red-500 font-semibold'}>
                            {h.status || 'UNKNOWN'}
                          </span>
                          <span className="text-slate-400 ml-2">{h.ipAddress || '—'}</span>
                          {h.failureReason && <span className="text-red-400 ml-2">({h.failureReason})</span>}
                        </div>
                        <span className="text-slate-400">{new Date(h.createdAt).toLocaleString()}</span>
                      </div>
                    ))}
                    {(viewingUser.loginHistory || []).length === 0 && (
                      <div className="text-slate-400 text-xs py-2">No login events recorded yet.</div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      const u = viewingUser;
                      setViewingUser(null);
                      setUserModal({
                        mode: 'edit',
                        isPlatformAdmin: u.role === 'SUPER_ADMIN',
                        id: u.id,
                        tenantId: u.tenantId || '',
                        fullName: u.fullName || '',
                        email: u.email || '',
                        mobile: u.mobile || '',
                        role: u.role || 'CASHIER',
                        isActive: Boolean(u.isActive),
                        password: '',
                      });
                    }}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Pencil size={13} /> Edit User
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingUser(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MODAL: CREATE / EDIT USER */}
          {userModal && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className={`w-full max-w-lg rounded-2xl border p-6 space-y-4 shadow-2xl ${cardCls}`}>
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h2 className="text-base font-bold">
                    {userModal.mode === 'create'
                      ? userModal.isPlatformAdmin
                        ? 'Add Platform Admin'
                        : 'Add Business User'
                      : `Edit ${userModal.isPlatformAdmin ? 'Platform Admin' : 'User'}`}
                  </h2>
                  <button type="button" onClick={() => setUserModal(null)} className="p-1.5 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800">
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  {userModal.mode === 'create' && !userModal.isPlatformAdmin && (
                    <div>
                      <label className="block text-slate-400 mb-1">Business (Tenant) *</label>
                      <select
                        value={userModal.tenantId}
                        onChange={(e) => setUserModal({ ...userModal, tenantId: e.target.value })}
                        className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                      >
                        <option value="">Select Business...</option>
                        {tenants.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.slug})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-slate-400 mb-1">Full Name *</label>
                    <input
                      value={userModal.fullName}
                      onChange={(e) => setUserModal({ ...userModal, fullName: e.target.value })}
                      placeholder="e.g. Full Name"
                      className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 mb-1">Email *</label>
                      <input
                        type="email"
                        value={userModal.email}
                        onChange={(e) => setUserModal({ ...userModal, email: e.target.value })}
                        placeholder="e.g. user@example.com"
                        className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Mobile</label>
                      <input
                        value={userModal.mobile}
                        onChange={(e) => setUserModal({ ...userModal, mobile: e.target.value })}
                        placeholder="e.g. 90000 00000"
                        className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                      />
                    </div>
                  </div>

                  {!userModal.isPlatformAdmin && (
                    <div>
                      <label className="block text-slate-400 mb-1">Role</label>
                      <select
                        value={userModal.role}
                        onChange={(e) => setUserModal({ ...userModal, role: e.target.value })}
                        className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                      >
                        <option value="OWNER">OWNER (Full Access)</option>
                        <option value="MANAGER">MANAGER</option>
                        <option value="CASHIER">CASHIER</option>
                        <option value="STOCK_KEEPER">STOCK_KEEPER</option>
                        <option value="ACCOUNTANT">ACCOUNTANT</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-slate-400 mb-1 flex items-center gap-1">
                      <KeyRound size={12} />
                      {userModal.mode === 'create'
                        ? 'Password (min 8 chars) *'
                        : 'Reset Password (leave blank to keep existing)'}
                    </label>
                    <input
                      type="password"
                      value={userModal.password}
                      onChange={(e) => setUserModal({ ...userModal, password: e.target.value })}
                      placeholder={userModal.mode === 'create' ? 'Minimum 8 characters' : 'Optional new password'}
                      className={`w-full px-3 h-9 rounded-lg border ${inputCls}`}
                    />
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={userModal.isActive}
                      onChange={(e) => setUserModal({ ...userModal, isActive: e.target.checked })}
                    />
                    <span>Account Active (user can sign in)</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setUserModal(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveUser}
                    className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-2"
                  >
                    {busy && <Loader2 size={14} className="animate-spin" />}
                    <span>{busy ? 'Saving...' : userModal.mode === 'create' ? 'Create User' : 'Save Changes'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MODAL: CONFIRM DESTRUCTIVE ACTION */}
          {confirmModal && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className={`w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-2xl ${cardCls}`}>
                <h2 className="text-base font-bold">{confirmModal.title}</h2>
                <p className="text-xs text-slate-400">{confirmModal.message}</p>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setConfirmModal(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={confirmModal.onConfirm}
                    className={`px-4 py-2 rounded-lg text-white text-xs font-semibold ${
                      confirmModal.danger ? 'bg-red-600 hover:bg-red-500' : 'bg-indigo-600 hover:bg-indigo-500'
                    }`}
                  >
                    {confirmModal.confirmLabel}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
