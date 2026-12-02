import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Store,
  ShoppingCart,
  Lightbulb,
  Pill,
  Shirt,
  Truck,
  Factory,
  Wrench,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { VnaLogo } from '@/components/VnaLogo';
import { bootstrapTenantWorkspace } from '@/lib/tenantBootstrap';
import { supabase, isConfigured } from '@/lib/supabase';
import {
  CUSTOMIZABLE_MODULES,
  INDIAN_STATES,
  PUBLIC_CATEGORIES,
  PUBLIC_PLANS,
  isValidGstin,
  type PublicCategory,
} from '@/features/pricing/catalog';

const ICON_MAP: Record<string, React.ReactNode> = {
  Store: <Store size={22} />,
  ShoppingCart: <ShoppingCart size={22} />,
  Lightbulb: <Lightbulb size={22} />,
  Pill: <Pill size={22} />,
  Shirt: <Shirt size={22} />,
  Truck: <Truck size={22} />,
  Factory: <Factory size={22} />,
  Wrench: <Wrench size={22} />,
  SlidersHorizontal: <SlidersHorizontal size={22} />,
};

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const SignupWizardPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialPlan = (searchParams.get('plan') as 'starter' | 'business' | 'enterprise') || 'business';

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Account
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');

  // Step 2: Business
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [gstin, setGstin] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Karnataka');
  const [stateCode, setStateCode] = useState('29');
  const [pincode, setPincode] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

  // Step 3: Category
  const [categoryCode, setCategoryCode] = useState<PublicCategory['code']>('retail');
  const [customModules, setCustomModules] = useState<Record<string, boolean>>({
    products: true,
    stock: true,
    quotations: false,
    sale_orders: false,
    purchase_orders: false,
    dispatch: false,
    transport: false,
    companies: false,
  });

  // Step 4: Plan
  const [planCode, setPlanCode] = useState<'starter' | 'business' | 'enterprise'>(
    ['starter', 'business', 'enterprise'].includes(initialPlan) ? initialPlan : 'business'
  );

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 300 * 1024) {
      setError('Logo must be smaller than 300 KB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogoUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const validateAndNext = () => {
    setError('');
    if (step === 1) {
      if (fullName.trim().length < 2) return setError('Enter your full name');
      if (!email.includes('@')) return setError('Enter a valid email address');
      if (!/^[6-9]\d{9}$/.test(mobile.trim()))
        return setError('Enter a valid 10-digit Indian mobile number');
      if (password.length < 8) return setError('Password must be at least 8 characters');
      if (!ownerName) setOwnerName(fullName.trim());
      setStep(2);
    } else if (step === 2) {
      if (businessName.trim().length < 2) return setError('Enter your business name');
      if (ownerName.trim().length < 2) return setError('Enter owner name');
      if (!isValidGstin(gstin))
        return setError('Invalid GSTIN format (e.g. 29ABCDE1234F1Z5)');
      if (city.trim().length < 2) return setError('Enter city');
      if (!/^\d{6}$/.test(pincode.trim())) return setError('Enter a valid 6-digit pincode');
      setStep(3);
    } else if (step === 3) {
      setStep(4);
    }
  };

  const handleSubmit = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/public/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          mobile: mobile.trim(),
          password,
          businessName: businessName.trim(),
          ownerName: ownerName.trim(),
          gstin: gstin.trim().toUpperCase(),
          address: address.trim(),
          city: city.trim(),
          state,
          stateCode,
          pincode: pincode.trim(),
          logoUrl,
          categoryCode,
          customModules: categoryCode === 'other' ? customModules : undefined,
          planCode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not complete signup');
        setSubmitting(false);
        return;
      }

      localStorage.setItem('bs_access_token', data.accessToken);
      localStorage.setItem('bs_guided_tour', '1');
      localStorage.setItem(
        'crackers_billing_profile_session',
        JSON.stringify({
          id: data.user.id,
          full_name: data.user.fullName,
          email: data.user.email,
          role: 'admin',
          is_active: true,
          tenant_id: data.tenant.id,
          category_code: categoryCode,
        })
      );

      if (isConfigured) {
        await supabase.auth.signOut().catch(() => {});
      }
      await bootstrapTenantWorkspace(data.accessToken);
      navigate('/dashboard', { replace: true });
      window.location.reload();
    } catch {
      setError('Unable to reach server. Make sure the API server is running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-text flex flex-col">
      <header className="bg-surface border-b border-border">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/">
            <VnaLogo size="sm" />
          </Link>
          <div className="text-xs text-text-muted">
            Already have an account?{' '}
            <Link to="/login" className="text-accent font-semibold hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl w-full mx-auto px-4 py-8">
        {/* Progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-semibold text-text-muted mb-2">
            <span>Step {step} of 4</span>
            <span>14-Day Free Trial • No Card Required</span>
          </div>
          <div className="h-2 bg-border rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-6 sm:p-8 shadow-subtle space-y-6">
          {error && (
            <div className="p-3 rounded-lg border border-danger bg-danger-light text-danger text-xs font-medium">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold">Create Your Account</h1>
                <p className="text-xs text-text-muted">Start your 14-day free trial in 60 seconds.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Full Name *</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Karthik Raja"
                    className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Mobile Number *</label>
                  <input
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile"
                    maxLength={10}
                    className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Work Email *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@yourshop.com"
                  className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Password (min 8 chars) *</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold">Business Details</h1>
                <p className="text-xs text-text-muted">Used on your GST bills, invoices, and receipts.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Business Name *</label>
                  <input
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Sri Lakshmi Enterprises"
                    className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Owner Name *</label>
                  <input
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">GSTIN (Optional)</label>
                  <input
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    placeholder="29ABCDE1234F1Z5"
                    maxLength={15}
                    className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface uppercase font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Business Logo (Optional)</label>
                  <label className="flex items-center gap-2 px-3 h-10 border border-dashed border-border rounded-lg cursor-pointer text-xs text-text-muted hover:border-accent">
                    <Upload size={15} />
                    <span>{logoUrl ? 'Logo uploaded ✓' : 'Upload PNG/JPG (<300KB)'}</span>
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, Area, Landmark"
                  className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">City *</label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">State *</label>
                  <select
                    value={state}
                    onChange={(e) => {
                      const found = INDIAN_STATES.find((s) => s.name === e.target.value);
                      setState(e.target.value);
                      if (found) setStateCode(found.code);
                    }}
                    className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s.code} value={s.name}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Pincode *</label>
                  <input
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    maxLength={6}
                    placeholder="560001"
                    className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold">Select Business Category</h1>
                <p className="text-xs text-text-muted">
                  We configure your sidebar, product fields, and reports automatically.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PUBLIC_CATEGORIES.map((cat) => {
                  const selected = categoryCode === cat.code;
                  return (
                    <button
                      key={cat.code}
                      type="button"
                      onClick={() => setCategoryCode(cat.code)}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        selected
                          ? 'border-accent bg-accent-light/40 ring-2 ring-accent/20'
                          : 'border-border bg-background hover:border-accent/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-accent">{ICON_MAP[cat.icon]}</span>
                        {selected && <CheckCircle2 size={16} className="text-accent" />}
                      </div>
                      <div className="font-bold text-xs sm:text-sm text-text">{cat.name}</div>
                      <p className="text-[11px] text-text-muted mt-1 line-clamp-2">
                        {cat.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {categoryCode === 'other' && (
                <div className="p-4 rounded-xl border border-border bg-background space-y-2">
                  <div className="text-xs font-bold text-text">Choose Your Modules</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CUSTOMIZABLE_MODULES.map((mod) => (
                      <label key={mod.key} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(customModules[mod.key])}
                          onChange={(e) =>
                            setCustomModules((prev) => ({ ...prev, [mod.key]: e.target.checked }))
                          }
                        />
                        <span>{mod.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold">Choose Your Trial Plan</h1>
                <p className="text-xs text-text-muted">
                  Enjoy 14 days free with no credit card required. You can switch plans anytime.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {PUBLIC_PLANS.map((p) => {
                  const selected = planCode === p.code;
                  return (
                    <button
                      key={p.code}
                      type="button"
                      onClick={() => setPlanCode(p.code)}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        selected
                          ? 'border-accent bg-accent-light/40 ring-2 ring-accent/20'
                          : 'border-border bg-background hover:border-accent/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-base">{p.name}</span>
                        {p.isPopular && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent text-white font-semibold">
                            Recommended
                          </span>
                        )}
                      </div>
                      <div className="text-xl font-extrabold mt-2">
                        ₹{p.monthly}
                        <span className="text-xs font-normal text-text-muted">/mo after trial</span>
                      </div>
                      <p className="text-[11px] text-text-muted mt-1">{p.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as any)}
                className="px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-background flex items-center gap-1.5"
              >
                <ArrowLeft size={15} /> Back
              </button>
            ) : (
              <span />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={validateAndNext}
                className="px-5 py-2.5 text-sm font-semibold bg-accent hover:bg-accent-hover text-white rounded-lg flex items-center gap-1.5"
              >
                <span>Continue</span>
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="px-6 py-2.5 text-sm font-semibold bg-accent hover:bg-accent-hover text-white rounded-lg disabled:opacity-60"
              >
                {submitting ? 'Creating Workspace...' : 'Start 14-Day Free Trial'}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
