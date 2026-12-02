import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  Tag,
  Shield,
  ScrollText,
  Search,
  Plus,
  RefreshCw,
  ExternalLink,
  Sliders,
  CheckCircle,
  UserCheck,
  UserX,
  Copy,
  Receipt,
  Edit2,
  Trash2,
  Printer,
  TrendingUp,
  Store,
  DollarSign,
  Eye,
  Users2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatISTDateOnly } from '@/lib/format';

type SuperAdminTab =
  | 'overview'
  | 'users'
  | 'clients'
  | 'payments'
  | 'tenants'
  | 'plans'
  | 'coupons'
  | 'audit';

export const SuperAdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<SuperAdminTab>('overview');

  // Guard: Super Admin Only
  useEffect(() => {
    if (user && user.role !== 'super_admin') {
      navigate('/403', { replace: true });
    }
  }, [user, navigate]);

  const [metrics, setMetrics] = useState({
    totalTenants: 0,
    activeTenants: 0,
    trialTenants: 0,
    expiredTenants: 0,
    suspendedTenants: 0,
    totalUsers: 0,
    totalClients: 0,
    revenueThisMonth: 0,
    totalRevenue: 0,
    mrr: 0,
    arr: 0,
    failedPaymentsCount: 0,
    expiringSoon: 0,
  });

  const [tenants, setTenants] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [clientsList, setClientsList] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Search & Filter state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  const [clientSearch, setClientSearch] = useState('');
  const [clientTypeFilter, setClientTypeFilter] = useState('all');
  const [clientTierFilter, setClientTierFilter] = useState('all');

  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');

  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // ── MODAL STATES ──────────────────────────────────────────────────────────
  // User Modals
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [userForm, setUserForm] = useState({
    email: '',
    full_name: '',
    phone: '',
    role: 'cashier',
    tenant_id: '',
    password: '',
    is_active: true,
  });

  // Client Modals
  const [showAddClientModal, setShowAddClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState<any | null>(null);
  const [clientForm, setClientForm] = useState({
    name: '',
    company_name: '',
    type: 'customer',
    customer_tier: 'wholesale',
    phone: '',
    email: '',
    gstin: '',
    city: '',
    state_name: 'Tamil Nadu',
    credit_limit: 50000,
    outstanding_balance: 0,
    tenant_id: '',
  });

  // Tenant Modals
  const [showAddTenantModal, setShowAddTenantModal] = useState(false);
  const [editingTenant, setEditingTenant] = useState<any | null>(null);
  const [tenantForm, setTenantForm] = useState({
    business_name: '',
    owner_name: '',
    email: '',
    phone: '',
    gstin: '',
    address: '',
    state: '',
    business_type: 'retail',
    status: 'active',
    plan_code: 'promax',
  });

  // Plan Modals
  const [showAddPlanModal, setShowAddPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any | null>(null);
  const [planForm, setPlanForm] = useState({
    code: '',
    name: '',
    price_monthly: 299,
    price_yearly: 2999,
    price_onetime: 8999,
    amc_yearly: 1200,
    max_users: 3,
    max_companies: 1,
    bills_per_month: 1000,
    is_active: true,
  });

  // Payment Modals
  const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<any | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<any | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    tenant_id: '',
    plan_code: 'promax',
    billing_type: 'yearly',
    amount: 6218,
    payment_method: 'UPI / Bank Transfer',
    status: 'success',
    reference_notes: '',
  });

  // Coupon Modals
  const [showAddCouponModal, setShowAddCouponModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<any | null>(null);
  const [couponForm, setCouponForm] = useState({
    code: '',
    discount_type: 'percent',
    discount_value: 20,
    max_uses: 100,
    is_active: true,
  });

  // ── SEED SAMPLES FOR FALLBACK ─────────────────────────────────────────────
  const sampleClients = [
    {
      id: 'c-001',
      name: 'Karthik Raja',
      company_name: 'Raja Crackers Wholesale',
      type: 'customer',
      customer_tier: 'wholesale',
      phone: '+91 98421 11223',
      email: 'karthik@rajawholesale.in',
      gstin: '33AABCR1234F1Z1',
      city: 'Sivakasi',
      state_name: 'Tamil Nadu',
      credit_limit: 100000,
      outstanding_balance: 15400,
      tenants: { id: '00000000-0000-0000-0000-000000000001', business_name: 'Bills & Stocks Primary Store' },
      created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'c-002',
      name: 'Suresh Kumar',
      company_name: 'Sri Balaji Agencies',
      type: 'customer',
      customer_tier: 'wholesale',
      phone: '+91 94431 55667',
      email: 'suresh@balajiagency.com',
      gstin: '33BBCPS5678G1Z2',
      city: 'Coimbatore',
      state_name: 'Tamil Nadu',
      credit_limit: 50000,
      outstanding_balance: 0,
      tenants: { id: '00000000-0000-0000-0000-000000000002', business_name: 'Shree Krishna Traders' },
      created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'c-003',
      name: 'Meenakshi Retailers',
      company_name: 'Meenakshi Departmental',
      type: 'customer',
      customer_tier: 'retail',
      phone: '+91 97890 88990',
      email: 'orders@meenakshiretail.in',
      gstin: '33CCDFR9012H1Z3',
      city: 'Madurai',
      state_name: 'Tamil Nadu',
      credit_limit: 25000,
      outstanding_balance: 4200,
      tenants: { id: '00000000-0000-0000-0000-000000000003', business_name: 'Apex Mega Mart' },
      created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const samplePayments = [
    {
      id: 'p-001',
      invoice_number: 'INV-2026-00101',
      cashfree_order_id: 'cf_ord_827391',
      cashfree_payment_id: 'cf_pay_992812',
      tenants: { id: '00000000-0000-0000-0000-000000000001', business_name: 'Bills & Stocks Primary Store', email: 'admin@billsandstocks.com' },
      plan_code: 'promax',
      billing_type: 'yearly',
      base_amount: 5270.0,
      gst_amount: 948.6,
      total_amount: 6218.6,
      status: 'success',
      payment_method: 'UPI / GPay',
      created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'p-002',
      invoice_number: 'INV-2026-00102',
      cashfree_order_id: 'cf_ord_441290',
      cashfree_payment_id: 'cf_pay_332110',
      tenants: { id: '00000000-0000-0000-0000-000000000002', business_name: 'Shree Krishna Traders', email: 'shree@krishnatraders.in' },
      plan_code: 'pro',
      billing_type: 'monthly',
      base_amount: 319.0,
      gst_amount: 57.42,
      total_amount: 376.42,
      status: 'success',
      payment_method: 'NetBanking (HDFC)',
      created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const sampleUsers = [
    {
      id: '7ab4638b-5091-4be2-8b6c-060aa01bc361',
      email: 'admin@billsandstocks.com',
      full_name: 'Bills & Stocks Admin',
      phone: '+91 98765 43210',
      role: 'owner',
      is_active: true,
      created_at: '2026-11-27T07:47:27.345Z',
      tenants: { id: '00000000-0000-0000-0000-000000000001', business_name: 'Bills & Stocks Primary Store' },
    },
    {
      id: 'bbf7df43-767b-4c59-b437-78f73e80cd3a',
      email: 'staff@billsandstocks.com',
      full_name: 'Bills & Stocks Staff',
      phone: '+91 98765 43211',
      role: 'cashier',
      is_active: true,
      created_at: '2026-11-27T07:47:27.345Z',
      tenants: { id: '00000000-0000-0000-0000-000000000001', business_name: 'Bills & Stocks Primary Store' },
    },
    {
      id: 'f683235e-1b43-4018-af46-7258912c3e1d',
      email: 'superadmin@billsandstocks.com',
      full_name: 'Platform Super Administrator',
      phone: '+91 99999 00000',
      role: 'super_admin',
      is_active: true,
      created_at: '2026-11-28T07:00:00.000Z',
      tenants: { id: '00000000-0000-0000-0000-000000000001', business_name: 'Bills & Stocks SaaS HQ' },
    },
  ];

  const samplePlans = [
    {
      id: 'plan-1',
      code: 'plus',
      name: 'Plus',
      price_monthly: 199,
      price_yearly: 1910,
      price_onetime: 5999,
      amc_yearly: 900,
      limits: { companies: 1, users: 1, bills_per_month: 300 },
      is_active: true,
      sort_order: 1,
    },
    {
      id: 'plan-2',
      code: 'pro',
      name: 'Pro',
      price_monthly: 319,
      price_yearly: 3062,
      price_onetime: 9999,
      amc_yearly: 1500,
      limits: { companies: 1, users: 3, bills_per_month: 2000 },
      is_active: true,
      sort_order: 2,
    },
    {
      id: 'plan-3',
      code: 'promax',
      name: 'Pro Max',
      price_monthly: 549,
      price_yearly: 5270,
      price_onetime: 16999,
      amc_yearly: 2500,
      limits: { companies: 5, users: 10, bills_per_month: -1 },
      is_active: true,
      sort_order: 3,
    },
  ];

  // ── LOAD ALL DATA ─────────────────────────────────────────────────────────
  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Load Tenants
      let loadedTenants: any[] = [];
      const { data: tenantData } = await supabase
        .from('tenants')
        .select('*, subscriptions(*, plans(*))')
        .order('created_at', { ascending: false });

      if (tenantData && tenantData.length > 0) {
        loadedTenants = tenantData;
      } else {
        loadedTenants = [
          {
            id: '00000000-0000-0000-0000-000000000001',
            business_name: 'Bills & Stocks Primary Store',
            owner_name: 'Primary Administrator',
            email: 'admin@billsandstocks.com',
            phone: '+91 98765 43210',
            business_type: 'general',
            status: 'active',
            trial_ends_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
            created_at: new Date().toISOString(),
          },
        ];
      }
      setTenants(loadedTenants);

      // 2. Load Profiles/Users
      let loadedUsers: any[] = [];
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*, tenants(id, business_name, email)')
        .order('created_at', { ascending: false });

      if (profileData && profileData.length > 0) {
        loadedUsers = profileData;
      } else {
        loadedUsers = sampleUsers;
      }
      setUsersList(loadedUsers);

      // 3. Load Clients across all tenants
      let loadedClients: any[] = [];
      const { data: clData } = await supabase
        .from('clients')
        .select('*, tenants(id, business_name)')
        .order('created_at', { ascending: false });

      if (clData && clData.length > 0) {
        loadedClients = clData;
      } else {
        loadedClients = sampleClients;
      }
      setClientsList(loadedClients);

      // 4. Load Payments
      let loadedPayments: any[] = [];
      const { data: paymentData } = await supabase
        .from('payments')
        .select('*, tenants(id, business_name, email)')
        .order('created_at', { ascending: false });

      if (paymentData && paymentData.length > 0) {
        loadedPayments = paymentData;
      } else {
        loadedPayments = samplePayments;
      }
      setPayments(loadedPayments);

      // 5. Calculate Financial Metrics
      const total = loadedTenants.length;
      const active = loadedTenants.filter((t) => t.status === 'active').length;
      const trial = loadedTenants.filter((t) => t.status === 'trial').length;
      const expired = loadedTenants.filter((t) => t.status === 'expired').length;
      const suspended = loadedTenants.filter((t) => t.status === 'suspended').length;

      let revMonth = 0;
      let totalRev = 0;
      let computedMrr = 0;
      let failedCount = 0;

      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      loadedPayments.forEach((p) => {
        const amt = Number(p.total_amount) || 0;
        if (p.status === 'success') {
          totalRev += amt;
          if (new Date(p.created_at) >= startOfMonth) revMonth += amt;
          if (p.billing_type === 'monthly') computedMrr += amt;
          else if (p.billing_type === 'yearly') computedMrr += amt / 12;
        } else if (p.status === 'failed') {
          failedCount += 1;
        }
      });

      setMetrics({
        totalTenants: total,
        activeTenants: active,
        trialTenants: trial,
        expiredTenants: expired,
        suspendedTenants: suspended,
        totalUsers: loadedUsers.length,
        totalClients: loadedClients.length,
        revenueThisMonth: Math.round(revMonth),
        totalRevenue: Math.round(totalRev),
        mrr: Math.round(computedMrr),
        arr: Math.round(computedMrr * 12),
        failedPaymentsCount: failedCount,
        expiringSoon: loadedTenants.filter((t) => t.status === 'trial').length,
      });

      // 6. Load Plans
      const { data: planData } = await supabase.from('plans').select('*').order('sort_order');
      if (planData && planData.length > 0) {
        setPlans(planData);
      } else {
        setPlans(samplePlans);
      }

      // 7. Load Coupons
      const { data: couponData } = await supabase
        .from('coupons')
        .select('*')
        .order('created_at', { ascending: false });
      if (couponData && couponData.length > 0) {
        setCoupons(couponData);
      } else {
        setCoupons([
          { code: 'WELCOME50', discount_type: 'percent', discount_value: 50, max_uses: 100, used_count: 3, is_active: true },
          { code: 'FLAT500', discount_type: 'flat', discount_value: 500, max_uses: 50, used_count: 1, is_active: true },
        ]);
      }

      // 8. Load Audit Logs
      const { data: logData } = await supabase
        .from('super_admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (logData) setAuditLogs(logData);
    } catch (err) {
      console.error('Error fetching Super Admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ══════════════════════════════════════════════════════════════════════════
  // CRUD 1: USERS
  // ══════════════════════════════════════════════════════════════════════════
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        const updates = {
          full_name: userForm.full_name,
          email: userForm.email.toLowerCase().trim(),
          phone: userForm.phone,
          role: userForm.role,
          tenant_id: userForm.tenant_id || editingUser.tenant_id,
          is_active: userForm.is_active,
        };

        await supabase.from('profiles').update(updates).eq('id', editingUser.id);
        setUsersList((prev) =>
          prev.map((u) => (u.id === editingUser.id ? { ...u, ...updates } : u))
        );
        showToast('User account updated successfully');
      } else {
        const newId = `user-${Date.now()}`;
        const newRecord = {
          id: newId,
          full_name: userForm.full_name,
          email: userForm.email.toLowerCase().trim(),
          phone: userForm.phone,
          role: userForm.role,
          tenant_id: userForm.tenant_id || tenants[0]?.id,
          is_active: true,
          created_at: new Date().toISOString(),
        };

        await supabase.from('profiles').insert(newRecord);
        setUsersList((prev) => [newRecord, ...prev]);
        showToast('New user profile created successfully');
      }

      setShowAddUserModal(false);
      setEditingUser(null);
      loadData();
    } catch (err: any) {
      alert(`Error saving user: ${err.message}`);
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete user account "${name}"?`)) return;
    try {
      await supabase.from('profiles').delete().eq('id', id);
      setUsersList((prev) => prev.filter((u) => u.id !== id));
      showToast('User account deleted');
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const nextStatus = !currentStatus;
      await supabase.from('profiles').update({ is_active: nextStatus }).eq('id', userId);
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_active: nextStatus } : u))
      );
      showToast(nextStatus ? 'User activated' : 'User deactivated');
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    }
  };

  const handleCopyCredentials = (email: string, role: string) => {
    const defaultPw =
      role === 'super_admin'
        ? 'SuperAdmin@Secure2026!'
        : role === 'cashier' || role === 'staff'
          ? 'Staff@12345'
          : 'Admin@12345';
    const textToCopy = `Email: ${email}\nPassword: ${defaultPw}\nURL: ${window.location.origin}/login`;
    navigator.clipboard.writeText(textToCopy);
    showToast(`Copied login credentials for ${email}`);
  };

  // ══════════════════════════════════════════════════════════════════════════
  // CRUD 2: CLIENTS & CUSTOMERS (ACROSS ALL STORES)
  // ══════════════════════════════════════════════════════════════════════════
  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const clientPayload = {
        name: clientForm.name.trim(),
        company_name: clientForm.company_name.trim(),
        type: clientForm.type,
        customer_tier: clientForm.customer_tier,
        phone: clientForm.phone.trim(),
        email: clientForm.email.toLowerCase().trim(),
        gstin: clientForm.gstin.trim().toUpperCase(),
        city: clientForm.city.trim(),
        state_name: clientForm.state_name,
        credit_limit: Number(clientForm.credit_limit) || 0,
        outstanding_balance: Number(clientForm.outstanding_balance) || 0,
        tenant_id: clientForm.tenant_id || tenants[0]?.id,
      };

      if (editingClient) {
        await supabase.from('clients').update(clientPayload).eq('id', editingClient.id);
        setClientsList((prev) =>
          prev.map((c) => (c.id === editingClient.id ? { ...c, ...clientPayload } : c))
        );
        showToast('Client details updated');
      } else {
        const newRecord = {
          id: `client-${Date.now()}`,
          ...clientPayload,
          created_at: new Date().toISOString(),
          tenants: tenants.find((t) => t.id === clientPayload.tenant_id),
        };
        await supabase.from('clients').insert(newRecord);
        setClientsList((prev) => [newRecord, ...prev]);
        showToast('Client registered successfully');
      }

      setShowAddClientModal(false);
      setEditingClient(null);
      loadData();
    } catch (err: any) {
      alert(`Error saving client: ${err.message}`);
    }
  };

  const handleDeleteClient = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete client record "${name}"?`)) return;
    try {
      await supabase.from('clients').delete().eq('id', id);
      setClientsList((prev) => prev.filter((c) => c.id !== id));
      showToast('Client record deleted');
    } catch (err: any) {
      alert(`Delete error: ${err.message}`);
    }
  };

  // ══════════════════════════════════════════════════════════════════════════
  // CRUD 3: PLANS & PRICING
  // ══════════════════════════════════════════════════════════════════════════
  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const planPayload = {
        name: planForm.name,
        price_monthly: Number(planForm.price_monthly),
        price_yearly: Number(planForm.price_yearly),
        price_onetime: Number(planForm.price_onetime),
        amc_yearly: Number(planForm.amc_yearly),
        limits: {
          users: Number(planForm.max_users),
          companies: Number(planForm.max_companies),
          bills_per_month: Number(planForm.bills_per_month),
        },
        is_active: planForm.is_active,
      };

      if (editingPlan) {
        await supabase.from('plans').update(planPayload).eq('id', editingPlan.id);
        setPlans((prev) =>
          prev.map((p) => (p.id === editingPlan.id ? { ...p, ...planPayload } : p))
        );
        showToast(`Plan ${planForm.name} updated`);
      } else {
        const newCode = planForm.code.toLowerCase().trim().replace(/\s+/g, '_');
        const newPlan = {
          id: `plan-${Date.now()}`,
          code: newCode,
          ...planPayload,
          sort_order: plans.length + 1,
        };
        await supabase.from('plans').insert(newPlan);
        setPlans((prev) => [...prev, newPlan]);
        showToast(`Plan ${planForm.name} created`);
      }

      setShowAddPlanModal(false);
      setEditingPlan(null);
      loadData();
    } catch (err: any) {
      alert(`Error saving plan: ${err.message}`);
    }
  };

  const handleDeletePlan = async (planId: string, name: string) => {
    if (!confirm(`Are you sure you want to delete plan "${name}"?`)) return;
    try {
      await supabase.from('plans').delete().eq('id', planId);
      setPlans((prev) => prev.filter((p) => p.id !== planId));
      showToast(`Plan ${name} removed`);
    } catch (err: any) {
      alert(`Delete plan error: ${err.message}`);
    }
  };

  // ══════════════════════════════════════════════════════════════════════════
  // CRUD 4: PAYMENTS
  // ══════════════════════════════════════════════════════════════════════════
  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const base = Math.round((Number(paymentForm.amount) / 1.18) * 100) / 100;
      const gst = Math.round((Number(paymentForm.amount) - base) * 100) / 100;

      if (editingPayment) {
        const updates = {
          status: paymentForm.status,
          payment_method: paymentForm.payment_method,
          total_amount: Number(paymentForm.amount),
          base_amount: base,
          gst_amount: gst,
          cashfree_payment_id: paymentForm.reference_notes,
        };

        await supabase.from('payments').update(updates).eq('id', editingPayment.id);
        setPayments((prev) =>
          prev.map((p) => (p.id === editingPayment.id ? { ...p, ...updates } : p))
        );
        showToast('Payment record updated');
      } else {
        const invNumber = `INV-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
        const newRecord = {
          id: `pay-${Date.now()}`,
          tenant_id: paymentForm.tenant_id || tenants[0]?.id,
          plan_code: paymentForm.plan_code,
          billing_type: paymentForm.billing_type,
          base_amount: base,
          gst_amount: gst,
          total_amount: Number(paymentForm.amount),
          currency: 'INR',
          status: paymentForm.status,
          cashfree_order_id: `CF-MANUAL-${Date.now()}`,
          cashfree_payment_id: paymentForm.reference_notes || 'OFFLINE-CONFIRMED',
          payment_method: paymentForm.payment_method,
          invoice_number: invNumber,
          paid_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
          tenants: tenants.find((t) => t.id === paymentForm.tenant_id),
        };

        await supabase.from('payments').insert(newRecord);

        if (paymentForm.status === 'success' && newRecord.tenant_id) {
          await supabase
            .from('tenants')
            .update({ status: 'active', deleted_at: null })
            .eq('id', newRecord.tenant_id);
        }

        setPayments((prev) => [newRecord, ...prev]);
        showToast('Payment transaction recorded');
      }

      setShowAddPaymentModal(false);
      setEditingPayment(null);
      loadData();
    } catch (err: any) {
      alert(`Error saving payment: ${err.message}`);
    }
  };

  const handleDeletePayment = async (id: string, invoiceNo: string) => {
    if (!confirm(`Void and delete transaction "${invoiceNo}"?`)) return;
    try {
      await supabase.from('payments').delete().eq('id', id);
      setPayments((prev) => prev.filter((p) => p.id !== id));
      showToast('Payment transaction voided');
    } catch (err: any) {
      alert(`Delete error: ${err.message}`);
    }
  };

  // ══════════════════════════════════════════════════════════════════════════
  // CRUD 5: TENANTS & STORES
  // ══════════════════════════════════════════════════════════════════════════
  const handleSaveTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTenant) {
        const updates = {
          business_name: tenantForm.business_name,
          owner_name: tenantForm.owner_name,
          email: tenantForm.email.toLowerCase().trim(),
          phone: tenantForm.phone,
          gstin: tenantForm.gstin,
          address: tenantForm.address,
          state: tenantForm.state,
          business_type: tenantForm.business_type,
          status: tenantForm.status,
        };

        await supabase.from('tenants').update(updates).eq('id', editingTenant.id);
        setTenants((prev) =>
          prev.map((t) => (t.id === editingTenant.id ? { ...t, ...updates } : t))
        );
        showToast('Store details updated');
      } else {
        const newRecord = {
          id: `tenant-${Date.now()}`,
          business_name: tenantForm.business_name,
          owner_name: tenantForm.owner_name,
          email: tenantForm.email.toLowerCase().trim(),
          phone: tenantForm.phone,
          gstin: tenantForm.gstin,
          address: tenantForm.address,
          state: tenantForm.state,
          business_type: tenantForm.business_type,
          status: tenantForm.status || 'active',
          trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          created_at: new Date().toISOString(),
        };

        await supabase.from('tenants').insert(newRecord);
        setTenants((prev) => [newRecord, ...prev]);
        showToast('Store tenant provisioned with 14-day trial');
      }

      setShowAddTenantModal(false);
      setEditingTenant(null);
      loadData();
    } catch (err: any) {
      alert(`Error saving store tenant: ${err.message}`);
    }
  };

  const handleDeleteTenant = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to suspend and delete workspace "${name}"?`)) return;
    try {
      await supabase.from('tenants').delete().eq('id', id);
      setTenants((prev) => prev.filter((t) => t.id !== id));
      showToast('Store tenant removed');
    } catch (err: any) {
      alert(`Delete error: ${err.message}`);
    }
  };

  // ══════════════════════════════════════════════════════════════════════════
  // CRUD 6: PROMO COUPONS
  // ══════════════════════════════════════════════════════════════════════════
  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const code = couponForm.code.trim().toUpperCase();
      const payload = {
        code,
        discount_type: couponForm.discount_type,
        discount_value: Number(couponForm.discount_value),
        max_uses: Number(couponForm.max_uses),
        is_active: couponForm.is_active,
      };

      if (editingCoupon) {
        await supabase.from('coupons').update(payload).eq('code', editingCoupon.code);
        setCoupons((prev) =>
          prev.map((c) => (c.code === editingCoupon.code ? { ...c, ...payload } : c))
        );
        showToast(`Coupon ${code} updated`);
      } else {
        await supabase.from('coupons').insert(payload);
        setCoupons((prev) => [payload, ...prev]);
        showToast(`Coupon ${code} created`);
      }

      setShowAddCouponModal(false);
      setEditingCoupon(null);
      loadData();
    } catch (err: any) {
      alert(`Coupon save error: ${err.message}`);
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    if (!confirm(`Delete coupon code "${code}"?`)) return;
    try {
      await supabase.from('coupons').delete().eq('code', code);
      setCoupons((prev) => prev.filter((c) => c.code !== code));
      showToast(`Coupon ${code} deleted`);
    } catch (err: any) {
      alert(`Delete error: ${err.message}`);
    }
  };

  // ── FILTERED DATA LISTS ───────────────────────────────────────────────────
  const filteredUsers = usersList.filter((u) => {
    const q = userSearch.toLowerCase();
    const matchesSearch =
      u.email?.toLowerCase().includes(q) ||
      u.full_name?.toLowerCase().includes(q) ||
      u.phone?.includes(q) ||
      u.tenants?.business_name?.toLowerCase().includes(q);
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    const matchesStatus =
      userStatusFilter === 'all' ||
      (userStatusFilter === 'active' && u.is_active) ||
      (userStatusFilter === 'inactive' && !u.is_active);
    return matchesSearch && matchesRole && matchesStatus;
  });

  const filteredClients = clientsList.filter((c) => {
    const q = clientSearch.toLowerCase();
    const matchesSearch =
      c.name?.toLowerCase().includes(q) ||
      c.company_name?.toLowerCase().includes(q) ||
      c.phone?.includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.gstin?.toLowerCase().includes(q) ||
      c.tenants?.business_name?.toLowerCase().includes(q);
    const matchesType = clientTypeFilter === 'all' || c.type === clientTypeFilter;
    const matchesTier = clientTierFilter === 'all' || c.customer_tier === clientTierFilter;
    return matchesSearch && matchesType && matchesTier;
  });

  const filteredPayments = payments.filter((p) => {
    const q = paymentSearch.toLowerCase();
    const matchesSearch =
      p.invoice_number?.toLowerCase().includes(q) ||
      p.cashfree_order_id?.toLowerCase().includes(q) ||
      p.tenants?.business_name?.toLowerCase().includes(q) ||
      p.tenants?.email?.toLowerCase().includes(q);
    const matchesStatus = paymentStatusFilter === 'all' || p.status === paymentStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredTenants = tenants.filter((t) => {
    const q = tenantSearch.toLowerCase();
    const matchesSearch =
      t.business_name?.toLowerCase().includes(q) ||
      t.email?.toLowerCase().includes(q) ||
      t.phone?.includes(q);
    const matchesStatus = tenantStatusFilter === 'all' || t.status === tenantStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'super_admin':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'owner':
      case 'admin':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'manager':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'cashier':
      case 'staff':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'storekeeper':
      case 'dispatcher':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'pending':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'failed':
      case 'dropped':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'refunded':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* ── TOAST NOTIFICATION ────────────────────────────────────────────── */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-text text-surface px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-semibold animate-slideUp">
          <CheckCircle size={16} className="text-success" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── TOP HEADER / CONTROL TOWER BAR ─────────────────────────────────── */}
      <div className="bg-surface border-b border-border px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 bg-primary/10 text-primary rounded-xl flex items-center justify-center font-bold shadow-sm">
            <Shield size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black text-text tracking-tight">
                Bills & Stocks • Master Control Tower
              </h1>
              <span className="text-[10px] bg-purple-100 text-purple-800 font-bold px-2 py-0.5 rounded-full border border-purple-200 uppercase tracking-wider">
                Root Admin
              </span>
            </div>
            <p className="text-xs text-text-muted mt-0.5">
              Live SaaS Multi-Tenant Engine • User Credentials • Clients & Customers • Payments & Plans CRUD
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={loadData} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Sync Cloud</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => navigate('/dashboard')}>
            <span>Store Dashboard</span>
            <ExternalLink size={14} />
          </Button>
        </div>
      </div>

      {/* ── NAVIGATION TABS ──────────────────────────────────────────────── */}
      <div className="border-b border-border bg-surface px-6 flex gap-2 sm:gap-6 text-xs font-semibold overflow-x-auto">
        {[
          { id: 'overview', label: 'Platform Overview', icon: LayoutDashboard },
          { id: 'users', label: `User Accounts (${usersList.length})`, icon: Users },
          { id: 'clients', label: `Clients & Customers (${clientsList.length})`, icon: Users2 },
          { id: 'payments', label: `Payments & Revenue (${payments.length})`, icon: CreditCard },
          { id: 'tenants', label: `Tenants & Stores (${tenants.length})`, icon: Building2 },
          { id: 'plans', label: `Subscription Plans (${plans.length})`, icon: Sliders },
          { id: 'coupons', label: `Promo Coupons (${coupons.length})`, icon: Tag },
          { id: 'audit', label: 'Audit Trail', icon: ScrollText },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as SuperAdminTab)}
              className={`py-3.5 px-1 flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${isActive
                ? 'border-primary text-primary font-bold'
                : 'border-transparent text-text-muted hover:text-text'
                }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: OVERVIEW                                                     */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-text-muted font-medium">Workspaces / Stores</span>
                  <Store size={18} className="text-primary" />
                </div>
                <p className="text-3xl font-black text-text mt-2">{metrics.totalTenants}</p>
                <div className="text-[11px] text-text-muted mt-2 flex items-center gap-2">
                  <span className="text-success font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-success" />
                    {metrics.activeTenants} Active
                  </span>
                  <span>•</span>
                  <span className="text-primary font-semibold">{metrics.trialTenants} Trial</span>
                </div>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-text-muted font-medium">Registered Clients</span>
                  <Users2 size={18} className="text-emerald-600" />
                </div>
                <p className="text-3xl font-black text-text mt-2">{metrics.totalClients}</p>
                <span className="text-[11px] text-emerald-600 font-medium mt-2 block">
                  Wholesale & Retail Accounts
                </span>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-text-muted font-medium">Monthly Recurring (MRR)</span>
                  <TrendingUp size={18} className="text-success" />
                </div>
                <p className="text-3xl font-black text-text mt-2">₹{metrics.mrr.toLocaleString('en-IN')}</p>
                <span className="text-[11px] text-success font-medium mt-2 block">
                  ARR: ₹{metrics.arr.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-text-muted font-medium">Total Collections</span>
                  <DollarSign size={18} className="text-primary" />
                </div>
                <p className="text-3xl font-black text-primary mt-2">
                  ₹{metrics.totalRevenue.toLocaleString('en-IN')}
                </p>
                <span className="text-[11px] text-text-muted mt-2 block">
                  This Month: ₹{metrics.revenueThisMonth.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Quick Action Navigation Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3.5 hover:border-primary/40 transition-colors">
                <div className="flex items-center gap-2.5 text-primary font-bold text-sm">
                  <Users size={18} />
                  <span>User Accounts</span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  Manage logins, store owners, cashiers, dispatchers and passwords.
                </p>
                <Button variant="secondary" size="sm" fullWidth onClick={() => setActiveTab('users')}>
                  Manage Users →
                </Button>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3.5 hover:border-emerald-500/40 transition-colors">
                <div className="flex items-center gap-2.5 text-emerald-600 font-bold text-sm">
                  <Users2 size={18} />
                  <span>Clients & Customers</span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  Inspect all customer profiles, credit limits, balances, and GSTINs across stores.
                </p>
                <Button variant="secondary" size="sm" fullWidth onClick={() => setActiveTab('clients')}>
                  View Clients ({clientsList.length}) →
                </Button>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3.5 hover:border-success/40 transition-colors">
                <div className="flex items-center gap-2.5 text-success font-bold text-sm">
                  <CreditCard size={18} />
                  <span>Payment Ledger</span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  Record manual payments, inspect gateway settlements, and generate receipts.
                </p>
                <Button variant="secondary" size="sm" fullWidth onClick={() => setActiveTab('payments')}>
                  Inspect Payments →
                </Button>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3.5 hover:border-purple-400 transition-colors">
                <div className="flex items-center gap-2.5 text-purple-700 font-bold text-sm">
                  <Sliders size={18} />
                  <span>SaaS Plans & Limits</span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">
                  Create and edit subscription plans, billing limits, and module flags.
                </p>
                <Button variant="secondary" size="sm" fullWidth onClick={() => setActiveTab('plans')}>
                  Edit Plans →
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: USER LOGINS & ACCOUNTS (FULL CRUD)                           */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-text">User Credentials & Staff Management</h2>
                <p className="text-xs text-text-muted">
                  Add, edit, change roles, deactivate, or delete user accounts across all tenant shops
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingUser(null);
                  setUserForm({
                    email: '',
                    full_name: '',
                    phone: '',
                    role: 'cashier',
                    tenant_id: tenants[0]?.id || '',
                    password: '',
                    is_active: true,
                  });
                  setShowAddUserModal(true);
                }}
              >
                <Plus size={14} />
                <span>+ Add New User</span>
              </Button>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-surface border border-border rounded-2xl p-4 flex flex-wrap items-center gap-3 shadow-sm">
              <div className="relative flex-1 min-w-[200px]">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  placeholder="Search user by email, full name, phone, or store name..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-background border border-border rounded-xl text-text focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="bg-background border border-border rounded-xl text-xs py-2 px-3 text-text focus:outline-none"
              >
                <option value="all">All Roles</option>
                <option value="super_admin">Super Admin</option>
                <option value="owner">Owner / Store Admin</option>
                <option value="manager">Store Manager</option>
                <option value="cashier">Cashier / Billing Counter</option>
                <option value="storekeeper">Storekeeper / Dispatcher</option>
                <option value="accountant">Accountant</option>
              </select>

              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className="bg-background border border-border rounded-xl text-xs py-2 px-3 text-text focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Deactivated Only</option>
              </select>
            </div>

            {/* Users Table */}
            <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-muted border-b border-border text-text-muted">
                    <tr>
                      <th className="py-3.5 px-4 font-semibold">User / Email</th>
                      <th className="py-3.5 px-4 font-semibold">Role</th>
                      <th className="py-3.5 px-4 font-semibold">Assigned Shop</th>
                      <th className="py-3.5 px-4 font-semibold">Phone</th>
                      <th className="py-3.5 px-4 font-semibold">Status</th>
                      <th className="py-3.5 px-4 font-semibold">Joined Date</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-text-muted">
                          No user accounts found matching your filters.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-surface-muted/50 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-text text-sm">{u.full_name || 'Staff Member'}</div>
                            <div className="text-[11px] font-mono text-text-muted mt-0.5">{u.email}</div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wide ${getRoleBadge(
                                u.role
                              )}`}
                            >
                              {u.role.replace('_', ' ')}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-medium text-text">
                            {u.tenants?.business_name || 'Bills & Stocks HQ'}
                          </td>

                          <td className="py-3.5 px-4 text-text-muted font-mono text-[11px]">
                            {u.phone || '—'}
                          </td>

                          <td className="py-3.5 px-4">
                            {u.is_active ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-success bg-success/10 px-2 py-0.5 rounded-full">
                                <span className="w-1.5 h-1.5 rounded-full bg-success" />
                                <span>Active</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-danger bg-danger/10 px-2 py-0.5 rounded-full">
                                <span className="w-1.5 h-1.5 rounded-full bg-danger" />
                                <span>Deactivated</span>
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-text-muted font-mono text-[11px]">
                            {formatISTDateOnly(u.created_at)}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleCopyCredentials(u.email, u.role)}
                                className="p-1.5 hover:bg-surface-muted rounded-lg text-text-muted hover:text-text border border-transparent hover:border-border transition-colors"
                                title="Copy email & default password"
                              >
                                <Copy size={14} />
                              </button>

                              <button
                                onClick={() => {
                                  setEditingUser(u);
                                  setUserForm({
                                    email: u.email || '',
                                    full_name: u.full_name || '',
                                    phone: u.phone || '',
                                    role: u.role || 'cashier',
                                    tenant_id: u.tenant_id || '',
                                    password: '',
                                    is_active: u.is_active ?? true,
                                  });
                                  setShowAddUserModal(true);
                                }}
                                className="p-1.5 hover:bg-surface-muted rounded-lg text-primary hover:text-primary-dark border border-transparent hover:border-border transition-colors"
                                title="Edit user details"
                              >
                                <Edit2 size={14} />
                              </button>

                              <button
                                onClick={() => handleToggleUserStatus(u.id, u.is_active)}
                                className={`p-1.5 rounded-lg border transition-colors ${u.is_active
                                  ? 'hover:bg-red-50 text-red-600 border-red-200'
                                  : 'hover:bg-green-50 text-green-600 border-green-200'
                                  }`}
                                title={u.is_active ? 'Deactivate user' : 'Activate user'}
                              >
                                {u.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                              </button>

                              <button
                                onClick={() => handleDeleteUser(u.id, u.full_name || u.email)}
                                className="p-1.5 hover:bg-red-50 rounded-lg text-danger border border-transparent hover:border-danger/20 transition-colors"
                                title="Delete user profile"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* TAB 3: CLIENTS & CUSTOMERS (FULL CRUD ACROSS ALL STORES)            */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'clients' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-text">Registered Clients & Customers Directory</h2>
                <p className="text-xs text-text-muted">
                  View and manage all wholesale buyers, retail clients, credit balances, and GSTINs across stores
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingClient(null);
                  setClientForm({
                    name: '',
                    company_name: '',
                    type: 'customer',
                    customer_tier: 'wholesale',
                    phone: '',
                    email: '',
                    gstin: '',
                    city: '',
                    state_name: 'Tamil Nadu',
                    credit_limit: 50000,
                    outstanding_balance: 0,
                    tenant_id: tenants[0]?.id || '',
                  });
                  setShowAddClientModal(true);
                }}
              >
                <Plus size={14} />
                <span>+ Register New Client</span>
              </Button>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-surface border border-border rounded-2xl p-4 flex flex-wrap items-center gap-3 shadow-sm">
              <div className="relative flex-1 min-w-[200px]">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  placeholder="Search client by name, company, phone, email, GSTIN, or store..."
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-background border border-border rounded-xl text-text focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <select
                value={clientTypeFilter}
                onChange={(e) => setClientTypeFilter(e.target.value)}
                className="bg-background border border-border rounded-xl text-xs py-2 px-3 text-text focus:outline-none"
              >
                <option value="all">All Types (Customers & Suppliers)</option>
                <option value="customer">Customers</option>
                <option value="supplier">Suppliers</option>
              </select>

              <select
                value={clientTierFilter}
                onChange={(e) => setClientTierFilter(e.target.value)}
                className="bg-background border border-border rounded-xl text-xs py-2 px-3 text-text focus:outline-none"
              >
                <option value="all">All Tiers</option>
                <option value="wholesale">Wholesale Dealers</option>
                <option value="retail">Retail Buyers</option>
              </select>
            </div>

            {/* Clients Table */}
            <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-muted border-b border-border text-text-muted">
                    <tr>
                      <th className="py-3.5 px-4 font-semibold">Client Name / Company</th>
                      <th className="py-3.5 px-4 font-semibold">Type & Tier</th>
                      <th className="py-3.5 px-4 font-semibold">Store Association</th>
                      <th className="py-3.5 px-4 font-semibold">Phone & Email</th>
                      <th className="py-3.5 px-4 font-semibold">GSTIN & Location</th>
                      <th className="py-3.5 px-4 font-semibold">Outstanding Balance</th>
                      <th className="py-3.5 px-4 font-semibold">Credit Limit</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredClients.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-text-muted">
                          No registered clients found matching your filters.
                        </td>
                      </tr>
                    ) : (
                      filteredClients.map((c) => (
                        <tr key={c.id} className="hover:bg-surface-muted/50 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-text text-sm">{c.name}</div>
                            {c.company_name && (
                              <div className="text-[11px] text-text-muted font-medium mt-0.5">
                                {c.company_name}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 uppercase">
                                {c.type}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-surface-muted text-text-muted border border-border uppercase">
                                {c.customer_tier || 'standard'}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 font-medium text-text">
                            {c.tenants?.business_name || 'Primary Store'}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-mono text-text">{c.phone || '—'}</div>
                            {c.email && <div className="text-[11px] text-text-muted">{c.email}</div>}
                          </td>

                          <td className="py-3.5 px-4 font-mono text-[11px]">
                            <div className="font-bold text-text">{c.gstin || 'Unregistered'}</div>
                            <div className="text-text-muted">{c.city ? `${c.city}, ${c.state_name || ''}` : c.state_name || '—'}</div>
                          </td>

                          <td className="py-3.5 px-4 font-bold text-sm">
                            {Number(c.outstanding_balance) > 0 ? (
                              <span className="text-danger font-black">₹{Number(c.outstanding_balance).toLocaleString('en-IN')}</span>
                            ) : (
                              <span className="text-success">₹0</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-text-muted font-mono">
                            ₹{Number(c.credit_limit || 0).toLocaleString('en-IN')}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingClient(c);
                                  setClientForm({
                                    name: c.name || '',
                                    company_name: c.company_name || '',
                                    type: c.type || 'customer',
                                    customer_tier: c.customer_tier || 'wholesale',
                                    phone: c.phone || '',
                                    email: c.email || '',
                                    gstin: c.gstin || '',
                                    city: c.city || '',
                                    state_name: c.state_name || 'Tamil Nadu',
                                    credit_limit: Number(c.credit_limit) || 0,
                                    outstanding_balance: Number(c.outstanding_balance) || 0,
                                    tenant_id: c.tenant_id || '',
                                  });
                                  setShowAddClientModal(true);
                                }}
                                className="p-1.5 hover:bg-surface-muted rounded-lg text-primary hover:text-primary-dark border border-transparent hover:border-border transition-colors"
                                title="Edit client profile"
                              >
                                <Edit2 size={14} />
                              </button>

                              <button
                                onClick={() => handleDeleteClient(c.id, c.name)}
                                className="p-1.5 hover:bg-red-50 rounded-lg text-danger border border-transparent hover:border-danger/20 transition-colors"
                                title="Delete client record"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* TAB 4: PAYMENTS & INVOICES (FULL CRUD)                              */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'payments' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-text">Subscription Payments & Invoices</h2>
                <p className="text-xs text-text-muted">
                  Record manual wire/cash payments, update statuses, view GST invoices, and void records
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingPayment(null);
                  setPaymentForm({
                    tenant_id: tenants[0]?.id || '',
                    plan_code: 'promax',
                    billing_type: 'yearly',
                    amount: 6218,
                    payment_method: 'UPI / Bank Transfer',
                    status: 'success',
                    reference_notes: '',
                  });
                  setShowAddPaymentModal(true);
                }}
              >
                <Plus size={14} />
                <span>+ Record Payment</span>
              </Button>
            </div>

            {/* Payment Filters & Search */}
            <div className="bg-surface border border-border rounded-2xl p-4 flex flex-wrap items-center gap-3 shadow-sm">
              <div className="relative flex-1 min-w-[200px]">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  placeholder="Search by invoice #, order ID, shop name, or email..."
                  value={paymentSearch}
                  onChange={(e) => setPaymentSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-background border border-border rounded-xl text-text focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                className="bg-background border border-border rounded-xl text-xs py-2 px-3 text-text focus:outline-none"
              >
                <option value="all">All Payment Statuses</option>
                <option value="success">Success / Paid</option>
                <option value="pending">Pending Verification</option>
                <option value="failed">Failed / Dropped</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            {/* Payments Table */}
            <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-muted border-b border-border text-text-muted">
                    <tr>
                      <th className="py-3.5 px-4 font-semibold">Invoice #</th>
                      <th className="py-3.5 px-4 font-semibold">Cashfree Order ID</th>
                      <th className="py-3.5 px-4 font-semibold">Store / Tenant</th>
                      <th className="py-3.5 px-4 font-semibold">Plan & Cycle</th>
                      <th className="py-3.5 px-4 font-semibold">Base / GST</th>
                      <th className="py-3.5 px-4 font-semibold">Total Amount</th>
                      <th className="py-3.5 px-4 font-semibold">Method</th>
                      <th className="py-3.5 px-4 font-semibold">Status</th>
                      <th className="py-3.5 px-4 font-semibold">Date</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredPayments.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-text-muted">
                          No payment transactions recorded. Click "+ Record Payment" to add one.
                        </td>
                      </tr>
                    ) : (
                      filteredPayments.map((p) => (
                        <tr key={p.id} className="hover:bg-surface-muted/50 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-text">
                            {p.invoice_number}
                          </td>

                          <td className="py-3.5 px-4 font-mono text-[11px] text-text-muted">
                            {p.cashfree_order_id || '—'}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-bold text-text">{p.tenants?.business_name || 'Primary Store'}</div>
                            <div className="text-[11px] text-text-muted">{p.tenants?.email}</div>
                          </td>

                          <td className="py-3.5 px-4 uppercase font-mono text-[11px] text-text-muted">
                            {p.plan_code} ({p.billing_type})
                          </td>

                          <td className="py-3.5 px-4 text-text-muted font-mono text-[11px]">
                            ₹{Number(p.base_amount || 0).toLocaleString('en-IN')} + ₹
                            {Number(p.gst_amount || 0).toLocaleString('en-IN')}
                          </td>

                          <td className="py-3.5 px-4 font-black text-text text-sm">
                            ₹{Number(p.total_amount).toLocaleString('en-IN')}
                          </td>

                          <td className="py-3.5 px-4 text-text-muted font-medium">
                            {p.payment_method || 'Online Gateway'}
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wide ${getPaymentStatusBadge(
                                p.status
                              )}`}
                            >
                              {p.status}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-text-muted font-mono text-[11px]">
                            {formatISTDateOnly(p.created_at)}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setViewingReceipt(p)}
                                className="p-1.5 hover:bg-surface-muted rounded-lg text-text-muted hover:text-text border border-transparent hover:border-border transition-colors"
                                title="View printable GST receipt"
                              >
                                <Eye size={14} />
                              </button>

                              <button
                                onClick={() => {
                                  setEditingPayment(p);
                                  setPaymentForm({
                                    tenant_id: p.tenant_id || '',
                                    plan_code: p.plan_code || 'promax',
                                    billing_type: p.billing_type || 'yearly',
                                    amount: Number(p.total_amount) || 0,
                                    payment_method: p.payment_method || 'UPI',
                                    status: p.status || 'success',
                                    reference_notes: p.cashfree_payment_id || '',
                                  });
                                  setShowAddPaymentModal(true);
                                }}
                                className="p-1.5 hover:bg-surface-muted rounded-lg text-primary hover:text-primary-dark border border-transparent hover:border-border transition-colors"
                                title="Edit payment details"
                              >
                                <Edit2 size={14} />
                              </button>

                              <button
                                onClick={() => handleDeletePayment(p.id, p.invoice_number)}
                                className="p-1.5 hover:bg-red-50 rounded-lg text-danger border border-transparent hover:border-danger/20 transition-colors"
                                title="Void transaction"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* TAB 5: TENANTS & STORES (FULL CRUD)                                 */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'tenants' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-text">Registered Stores & Workspaces</h2>
                <p className="text-xs text-text-muted">
                  Add new stores, edit business details, extend trials, suspend, or remove workspaces
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingTenant(null);
                  setTenantForm({
                    business_name: '',
                    owner_name: '',
                    email: '',
                    phone: '',
                    gstin: '',
                    address: '',
                    state: '',
                    business_type: 'retail',
                    status: 'active',
                    plan_code: 'promax',
                  });
                  setShowAddTenantModal(true);
                }}
              >
                <Plus size={14} />
                <span>+ Provision New Store</span>
              </Button>
            </div>

            {/* Tenant Filters */}
            <div className="bg-surface border border-border rounded-2xl p-4 flex flex-wrap items-center gap-3 shadow-sm">
              <div className="relative flex-1 min-w-[200px]">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  placeholder="Search store name, owner, email, or phone..."
                  value={tenantSearch}
                  onChange={(e) => setTenantSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-background border border-border rounded-xl text-text focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <select
                value={tenantStatusFilter}
                onChange={(e) => setTenantStatusFilter(e.target.value)}
                className="bg-background border border-border rounded-xl text-xs py-2 px-3 text-text focus:outline-none"
              >
                <option value="all">All Tenant Statuses</option>
                <option value="active">Active</option>
                <option value="trial">Trial</option>
                <option value="suspended">Suspended</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            {/* Tenants Table */}
            <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-muted border-b border-border text-text-muted">
                    <tr>
                      <th className="py-3.5 px-4 font-semibold">Store / Business Name</th>
                      <th className="py-3.5 px-4 font-semibold">Owner & Contact</th>
                      <th className="py-3.5 px-4 font-semibold">Type</th>
                      <th className="py-3.5 px-4 font-semibold">Status</th>
                      <th className="py-3.5 px-4 font-semibold">Period Expiration</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredTenants.map((t) => (
                      <tr key={t.id} className="hover:bg-surface-muted/50 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-text text-sm">{t.business_name}</div>
                          <div className="text-[11px] text-text-muted font-mono">{t.gstin || 'No GSTIN registered'}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-medium text-text">{t.owner_name || 'Store Owner'}</div>
                          <div className="text-[11px] text-text-muted font-mono">{t.email}</div>
                          <div className="text-[11px] text-text-muted">{t.phone}</div>
                        </td>

                        <td className="py-3.5 px-4 uppercase text-[11px] font-mono text-text-muted">
                          {t.business_type}
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wide ${t.status === 'active'
                              ? 'bg-green-100 text-green-800 border-green-200'
                              : t.status === 'trial'
                                ? 'bg-blue-100 text-blue-800 border-blue-200'
                                : 'bg-red-100 text-red-800 border-red-200'
                              }`}
                          >
                            {t.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-[11px] text-text-muted">
                          {formatISTDateOnly(t.trial_ends_at)}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setEditingTenant(t);
                                setTenantForm({
                                  business_name: t.business_name || '',
                                  owner_name: t.owner_name || '',
                                  email: t.email || '',
                                  phone: t.phone || '',
                                  gstin: t.gstin || '',
                                  address: t.address || '',
                                  state: t.state || '',
                                  business_type: t.business_type || 'retail',
                                  status: t.status || 'active',
                                  plan_code: 'promax',
                                });
                                setShowAddTenantModal(true);
                              }}
                              className="p-1.5 hover:bg-surface-muted rounded-lg text-primary hover:text-primary-dark border border-transparent hover:border-border transition-colors"
                              title="Edit store details"
                            >
                              <Edit2 size={14} />
                            </button>

                            <button
                              onClick={() => handleDeleteTenant(t.id, t.business_name)}
                              className="p-1.5 hover:bg-red-50 rounded-lg text-danger border border-transparent hover:border-danger/20 transition-colors"
                              title="Delete store workspace"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* TAB 6: PLANS & PRICING (FULL CRUD)                                  */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'plans' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-text">SaaS Subscription Plans & Pricing</h2>
                <p className="text-xs text-text-muted">
                  Add new subscription tiers, edit prices, update user limits, and adjust module gating
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingPlan(null);
                  setPlanForm({
                    code: '',
                    name: '',
                    price_monthly: 299,
                    price_yearly: 2999,
                    price_onetime: 8999,
                    amc_yearly: 1200,
                    max_users: 3,
                    max_companies: 1,
                    bills_per_month: 1000,
                    is_active: true,
                  });
                  setShowAddPlanModal(true);
                }}
              >
                <Plus size={14} />
                <span>+ Add New Plan</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {plans.map((p) => (
                <div
                  key={p.code || p.id}
                  className="bg-surface border border-border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow space-y-4 relative"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-black text-lg text-text uppercase tracking-wide">{p.name}</h3>
                      <span className="text-[11px] font-mono text-text-muted uppercase">Code: {p.code}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingPlan(p);
                          setPlanForm({
                            code: p.code || '',
                            name: p.name || '',
                            price_monthly: Number(p.price_monthly) || 0,
                            price_yearly: Number(p.price_yearly) || 0,
                            price_onetime: Number(p.price_onetime) || 0,
                            amc_yearly: Number(p.amc_yearly) || 0,
                            max_users: p.limits?.users ?? 3,
                            max_companies: p.limits?.companies ?? 1,
                            bills_per_month: p.limits?.bills_per_month ?? 1000,
                            is_active: p.is_active ?? true,
                          });
                          setShowAddPlanModal(true);
                        }}
                        className="p-1.5 hover:bg-surface-muted rounded-lg text-primary hover:text-primary-dark transition-colors"
                        title="Edit plan"
                      >
                        <Edit2 size={14} />
                      </button>

                      <button
                        onClick={() => handleDeletePlan(p.id, p.name)}
                        className="p-1.5 hover:bg-red-50 rounded-lg text-danger transition-colors"
                        title="Delete plan"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 py-2 border-y border-border">
                    <div className="text-3xl font-black text-text">
                      ₹{Number(p.price_monthly).toLocaleString('en-IN')}
                      <span className="text-xs text-text-muted font-normal"> / month</span>
                    </div>
                    <div className="text-xs text-text-muted font-medium">
                      ₹{Number(p.price_yearly).toLocaleString('en-IN')} / year • One-time: ₹{Number(p.price_onetime).toLocaleString('en-IN')}
                    </div>
                    {Number(p.amc_yearly) > 0 && (
                      <div className="text-[11px] text-primary font-semibold">
                        Annual Maintenance (AMC): ₹{Number(p.amc_yearly).toLocaleString('en-IN')}/yr
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-text-muted">Staff / Users Limit:</span>
                      <span className="font-bold text-text">
                        {p.limits?.users === -1 ? 'Unlimited' : `${p.limits?.users} Users`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Branches / Companies:</span>
                      <span className="font-bold text-text">{p.limits?.companies}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Bills / Month:</span>
                      <span className="font-bold text-text">
                        {p.limits?.bills_per_month === -1 ? 'Unlimited' : `${p.limits?.bills_per_month} bills`}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* TAB 7: PROMO COUPONS (FULL CRUD)                                    */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'coupons' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-text">Discount & Promo Coupons</h2>
                <p className="text-xs text-text-muted">
                  Create, edit, and manage discount promo codes for checkout
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingCoupon(null);
                  setCouponForm({
                    code: '',
                    discount_type: 'percent',
                    discount_value: 20,
                    max_uses: 100,
                    is_active: true,
                  });
                  setShowAddCouponModal(true);
                }}
              >
                <Plus size={14} />
                <span>+ Create Coupon</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {coupons.map((c) => (
                <div key={c.code} className="bg-surface border border-border rounded-2xl p-5 space-y-3 shadow-sm relative">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-primary text-lg tracking-wider">{c.code}</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingCoupon(c);
                          setCouponForm({
                            code: c.code,
                            discount_type: c.discount_type || 'percent',
                            discount_value: Number(c.discount_value) || 0,
                            max_uses: Number(c.max_uses) || 100,
                            is_active: c.is_active ?? true,
                          });
                          setShowAddCouponModal(true);
                        }}
                        className="p-1 hover:bg-surface-muted rounded text-primary transition-colors"
                        title="Edit coupon"
                      >
                        <Edit2 size={13} />
                      </button>

                      <button
                        onClick={() => handleDeleteCoupon(c.code)}
                        className="p-1 hover:bg-red-50 rounded text-danger transition-colors"
                        title="Delete coupon"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-text font-bold">
                    {c.discount_type === 'percent'
                      ? `${c.discount_value}% Discount`
                      : `Flat ₹${c.discount_value} OFF`}
                  </p>

                  <div className="text-[11px] text-text-muted pt-2 border-t border-border flex justify-between">
                    <span>Used: {c.used_count || 0} times</span>
                    <span>Max: {c.max_uses}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* TAB 8: AUDIT TRAIL                                                  */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-text">Platform Security & Audit Trail</h2>
              <p className="text-xs text-text-muted">
                Immutable chronological log of all administrative actions taken across the platform
              </p>
            </div>

            <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-muted border-b border-border text-text-muted">
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">Timestamp</th>
                    <th className="py-3.5 px-4 font-semibold">Action</th>
                    <th className="py-3.5 px-4 font-semibold">Admin</th>
                    <th className="py-3.5 px-4 font-semibold">Target Tenant</th>
                    <th className="py-3.5 px-4 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-text-muted">
                        No audit events recorded yet.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-surface-muted/40 font-mono text-[11px]">
                        <td className="py-3 px-4 text-text-muted">
                          {new Date(log.created_at).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 font-bold text-primary">{log.action}</td>
                        <td className="py-3 px-4 text-text">{log.admin_id?.substring(0, 8)}...</td>
                        <td className="py-3 px-4 text-text-muted">
                          {log.target_tenant_id ? log.target_tenant_id.substring(0, 8) + '...' : 'System'}
                        </td>
                        <td className="py-3 px-4 text-text truncate max-w-[250px]">
                          {JSON.stringify(log.details)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 1: ADD / EDIT USER                                             */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-bold text-base text-text flex items-center gap-2">
                <Users size={18} className="text-primary" />
                <span>{editingUser ? 'Edit User Profile' : 'Add New Staff / User'}</span>
              </h3>
              <button onClick={() => setShowAddUserModal(false)} className="text-text-muted hover:text-text font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-text-muted mb-1 font-semibold">Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. User Name"
                  value={userForm.full_name}
                  onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                />
              </div>

              <div>
                <label className="block text-text-muted mb-1 font-semibold">Email Address *</label>
                <input
                  type="email"
                  placeholder="e.g. user@example.com"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none focus:ring-1 focus:ring-primary"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Phone Number</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 90000 00000"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Role *</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                  >
                    <option value="owner">👑 Owner / Store Admin</option>
                    <option value="manager">💼 Store Manager</option>
                    <option value="cashier">🛒 Cashier / Counter</option>
                    <option value="storekeeper">📦 Storekeeper / Dispatch</option>
                    <option value="accountant">📊 Accountant</option>
                    <option value="super_admin">⚡ Super Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-text-muted mb-1 font-semibold">Assigned Store / Tenant</label>
                <select
                  value={userForm.tenant_id}
                  onChange={(e) => setUserForm({ ...userForm, tenant_id: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.business_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setShowAddUserModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  {editingUser ? 'Save Changes' : 'Create User'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 2: ADD / EDIT CLIENT                                            */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {showAddClientModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-bold text-base text-text flex items-center gap-2">
                <Users2 size={18} className="text-primary" />
                <span>{editingClient ? `Edit Client: ${editingClient.name}` : 'Register New Client / Customer'}</span>
              </h3>
              <button onClick={() => setShowAddClientModal(false)} className="text-text-muted hover:text-text font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveClient} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Contact / Person Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Contact Name"
                    value={clientForm.name}
                    onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Company / Trading Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Sample Agency"
                    value={clientForm.company_name}
                    onChange={(e) => setClientForm({ ...clientForm, company_name: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Type</label>
                  <select
                    value={clientForm.type}
                    onChange={(e) => setClientForm({ ...clientForm, type: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                  >
                    <option value="customer">Customer (Buyer)</option>
                    <option value="supplier">Supplier (Vendor)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Pricing Tier</label>
                  <select
                    value={clientForm.customer_tier}
                    onChange={(e) => setClientForm({ ...clientForm, customer_tier: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                  >
                    <option value="wholesale">Wholesale Dealer Rate</option>
                    <option value="retail">Retail Consumer Rate</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Phone Number *</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 90000 00000"
                    value={clientForm.phone}
                    onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Email Address</label>
                  <input
                    type="email"
                    placeholder="e.g. buyer@example.com"
                    value={clientForm.email}
                    onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">GSTIN</label>
                  <input
                    type="text"
                    placeholder="e.g. 00XXXXX0000X0X0"
                    value={clientForm.gstin}
                    onChange={(e) => setClientForm({ ...clientForm, gstin: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 font-mono uppercase text-text focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">City</label>
                  <input
                    type="text"
                    placeholder="e.g. City"
                    value={clientForm.city}
                    onChange={(e) => setClientForm({ ...clientForm, city: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Credit Limit (₹)</label>
                  <input
                    type="number"
                    value={clientForm.credit_limit}
                    onChange={(e) => setClientForm({ ...clientForm, credit_limit: Number(e.target.value) })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Outstanding Balance (₹)</label>
                  <input
                    type="number"
                    value={clientForm.outstanding_balance}
                    onChange={(e) => setClientForm({ ...clientForm, outstanding_balance: Number(e.target.value) })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-text-muted mb-1 font-semibold">Assigned Store Workspace *</label>
                <select
                  value={clientForm.tenant_id}
                  onChange={(e) => setClientForm({ ...clientForm, tenant_id: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  required
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.business_name} ({t.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setShowAddClientModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  {editingClient ? 'Save Changes' : 'Register Client'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 3: ADD / EDIT PLAN                                             */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {showAddPlanModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-bold text-base text-text flex items-center gap-2">
                <Sliders size={18} className="text-primary" />
                <span>{editingPlan ? `Edit Plan: ${editingPlan.name}` : 'Create Subscription Plan'}</span>
              </h3>
              <button onClick={() => setShowAddPlanModal(false)} className="text-text-muted hover:text-text font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Plan Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Enterprise Plus"
                    value={planForm.name}
                    onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Plan Code *</label>
                  <input
                    type="text"
                    placeholder="e.g. enterprise_plus"
                    value={planForm.code}
                    disabled={Boolean(editingPlan)}
                    onChange={(e) => setPlanForm({ ...planForm, code: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 font-mono uppercase text-text focus:outline-none disabled:opacity-50"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Monthly Price (₹)</label>
                  <input
                    type="number"
                    value={planForm.price_monthly}
                    onChange={(e) => setPlanForm({ ...planForm, price_monthly: Number(e.target.value) })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Yearly Price (₹)</label>
                  <input
                    type="number"
                    value={planForm.price_yearly}
                    onChange={(e) => setPlanForm({ ...planForm, price_yearly: Number(e.target.value) })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Lifetime Price (₹)</label>
                  <input
                    type="number"
                    value={planForm.price_onetime}
                    onChange={(e) => setPlanForm({ ...planForm, price_onetime: Number(e.target.value) })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">User Limit (-1 = ∞)</label>
                  <input
                    type="number"
                    value={planForm.max_users}
                    onChange={(e) => setPlanForm({ ...planForm, max_users: Number(e.target.value) })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Company Limit</label>
                  <input
                    type="number"
                    value={planForm.max_companies}
                    onChange={(e) => setPlanForm({ ...planForm, max_companies: Number(e.target.value) })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Bills/Mo (-1 = ∞)</label>
                  <input
                    type="number"
                    value={planForm.bills_per_month}
                    onChange={(e) => setPlanForm({ ...planForm, bills_per_month: Number(e.target.value) })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-text-muted mb-1 font-semibold">Annual Maintenance (AMC ₹ / Year)</label>
                <input
                  type="number"
                  value={planForm.amc_yearly}
                  onChange={(e) => setPlanForm({ ...planForm, amc_yearly: Number(e.target.value) })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setShowAddPlanModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  {editingPlan ? 'Save Plan Updates' : 'Create Plan'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 4: ADD / EDIT PAYMENT                                          */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {showAddPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-bold text-base text-text flex items-center gap-2">
                <Receipt size={18} className="text-primary" />
                <span>{editingPayment ? `Edit Payment: ${editingPayment.invoice_number}` : 'Record Manual / Offline Payment'}</span>
              </h3>
              <button onClick={() => setShowAddPaymentModal(false)} className="text-text-muted hover:text-text font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-text-muted mb-1 font-semibold">Target Store / Tenant *</label>
                <select
                  value={paymentForm.tenant_id}
                  onChange={(e) => setPaymentForm({ ...paymentForm, tenant_id: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  required
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.business_name} ({t.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Plan</label>
                  <select
                    value={paymentForm.plan_code}
                    onChange={(e) => setPaymentForm({ ...paymentForm, plan_code: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  >
                    {plans.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Billing Cycle</label>
                  <select
                    value={paymentForm.billing_type}
                    onChange={(e) => setPaymentForm({ ...paymentForm, billing_type: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly (1 Year)</option>
                    <option value="onetime">Lifetime (One-Time)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Total Amount (₹ incl. GST) *</label>
                  <input
                    type="number"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-black text-sm focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Payment Status</label>
                  <select
                    value={paymentForm.status}
                    onChange={(e) => setPaymentForm({ ...paymentForm, status: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                  >
                    <option value="success">Success / Paid</option>
                    <option value="pending">Pending Verification</option>
                    <option value="failed">Failed / Dropped</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-text-muted mb-1 font-semibold">Payment Method</label>
                <select
                  value={paymentForm.payment_method}
                  onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                >
                  <option value="UPI / GPay">UPI / GPay / PhonePe</option>
                  <option value="NetBanking">NetBanking / NEFT / Wire</option>
                  <option value="Cash">Cash in Hand</option>
                  <option value="Credit Card">Credit / Debit Card</option>
                  <option value="Cheque">Bank Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-text-muted mb-1 font-semibold">Reference Notes / UTR</label>
                <input
                  type="text"
                  placeholder="e.g. UTR #0000000000"
                  value={paymentForm.reference_notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, reference_notes: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setShowAddPaymentModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  {editingPayment ? 'Save Updates' : 'Record & Activate'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 5: ADD / EDIT TENANT STORE                                     */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {showAddTenantModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-bold text-base text-text flex items-center gap-2">
                <Building2 size={18} className="text-primary" />
                <span>{editingTenant ? 'Edit Store Details' : 'Provision New Store Tenant'}</span>
              </h3>
              <button onClick={() => setShowAddTenantModal(false)} className="text-text-muted hover:text-text font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveTenant} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-text-muted mb-1 font-semibold">Store / Business Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Sample Store"
                  value={tenantForm.business_name}
                  onChange={(e) => setTenantForm({ ...tenantForm, business_name: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Owner Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Owner Name"
                    value={tenantForm.owner_name}
                    onChange={(e) => setTenantForm({ ...tenantForm, owner_name: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Phone Number</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 90000 00000"
                    value={tenantForm.phone}
                    onChange={(e) => setTenantForm({ ...tenantForm, phone: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-text-muted mb-1 font-semibold">Owner Email * (Login credential)</label>
                <input
                  type="email"
                  placeholder="e.g. owner@example.com"
                  value={tenantForm.email}
                  onChange={(e) => setTenantForm({ ...tenantForm, email: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">GSTIN</label>
                  <input
                    type="text"
                    placeholder="e.g. 00XXXXX0000X0X0"
                    value={tenantForm.gstin}
                    onChange={(e) => setTenantForm({ ...tenantForm, gstin: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 font-mono uppercase text-text focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Store Status</label>
                  <select
                    value={tenantForm.status}
                    onChange={(e) => setTenantForm({ ...tenantForm, status: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-bold focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="trial">Trial (14-Days)</option>
                    <option value="suspended">Suspended</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setShowAddTenantModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  {editingTenant ? 'Save Store Details' : 'Provision Store (14-Day Trial)'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 6: ADD / EDIT COUPON                                           */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {showAddCouponModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-bold text-base text-text flex items-center gap-2">
                <Tag size={18} className="text-primary" />
                <span>{editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create Promo Coupon'}</span>
              </h3>
              <button onClick={() => setShowAddCouponModal(false)} className="text-text-muted hover:text-text font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-text-muted mb-1 font-semibold">Coupon Code *</label>
                <input
                  type="text"
                  placeholder="e.g. PROMO10"
                  value={couponForm.code}
                  disabled={Boolean(editingCoupon)}
                  onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 font-mono uppercase font-black text-text focus:outline-none disabled:opacity-50"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Discount Type</label>
                  <select
                    value={couponForm.discount_type}
                    onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  >
                    <option value="percent">Percent (%)</option>
                    <option value="flat">Flat (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-text-muted mb-1 font-semibold">Discount Value *</label>
                  <input
                    type="number"
                    value={couponForm.discount_value}
                    onChange={(e) => setCouponForm({ ...couponForm, discount_value: Number(e.target.value) })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-text font-black focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-text-muted mb-1 font-semibold">Max Uses</label>
                <input
                  type="number"
                  value={couponForm.max_uses}
                  onChange={(e) => setCouponForm({ ...couponForm, max_uses: Number(e.target.value) })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-text focus:outline-none"
                  required
                />
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button variant="secondary" size="sm" type="button" onClick={() => setShowAddCouponModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  {editingCoupon ? 'Save Coupon' : 'Create Coupon'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* MODAL 7: PRINTABLE GST RECEIPT VIEWER                                */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Printer size={18} className="text-primary" />
                <h3 className="font-bold text-sm text-text">Payment Receipt & Tax Invoice</h3>
              </div>
              <button onClick={() => setViewingReceipt(null)} className="text-text-muted hover:text-text font-bold">
                ✕
              </button>
            </div>

            <div className="bg-background rounded-xl p-4 border border-border text-xs space-y-3 font-mono">
              <div className="flex justify-between items-center border-b border-border pb-2">
                <div>
                  <span className="font-bold text-text">BILLS & STOCKS SAAS</span>
                  <p className="text-[10px] text-text-muted">GST Tax Receipt</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-text">{viewingReceipt.invoice_number}</p>
                  <p className="text-[10px] text-text-muted">{formatISTDateOnly(viewingReceipt.created_at)}</p>
                </div>
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="text-text font-bold">Store: {viewingReceipt.tenants?.business_name || 'Primary Store'}</div>
                <div className="text-text-muted">Email: {viewingReceipt.tenants?.email}</div>
                <div className="text-text-muted">Order ID: {viewingReceipt.cashfree_order_id || 'OFFLINE'}</div>
                <div className="text-text-muted">Method: {viewingReceipt.payment_method || 'Online'}</div>
              </div>

              <div className="border-t border-border pt-2 space-y-1">
                <div className="flex justify-between">
                  <span>Subscription:</span>
                  <span className="uppercase font-bold">{viewingReceipt.plan_code} ({viewingReceipt.billing_type})</span>
                </div>
                <div className="flex justify-between text-text-muted">
                  <span>Base Amount:</span>
                  <span>₹{Number(viewingReceipt.base_amount || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-text-muted">
                  <span>GST (18%):</span>
                  <span>₹{Number(viewingReceipt.gst_amount || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between font-bold text-text text-sm pt-1 border-t border-border">
                  <span>Total Paid:</span>
                  <span className="text-primary">₹{Number(viewingReceipt.total_amount).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setViewingReceipt(null)}>
                Close
              </Button>
              <Button variant="primary" size="sm" onClick={() => window.print()}>
                <Printer size={14} />
                <span>Print Receipt</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
