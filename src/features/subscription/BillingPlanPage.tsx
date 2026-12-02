import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Crown, CheckCircle2, Receipt, CreditCard, AlertCircle } from 'lucide-react';
import { useSubscription } from './SubscriptionContext';
import { PUBLIC_PLANS, type BillingMode } from '@/features/pricing/catalog';
import { apiFetch } from '@/lib/apiClient';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function loadCashfreeSdk(): Promise<any> {
  if ((window as any).Cashfree) return (window as any).Cashfree;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[src*="sdk.cashfree.com/js/v3/cashfree.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Cashfree SDK failed to load')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Cashfree SDK failed to load'));
    document.head.appendChild(script);
  });
  return (window as any).Cashfree;
}

export const BillingPlanPage: React.FC = () => {
  const { planName, status, trialDaysLeft, refreshModules } = useSubscription();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<BillingMode>('YEARLY');
  const [couponCode, setCouponCode] = useState('');
  const [plans, setPlans] = useState(PUBLIC_PLANS);
  const [summary, setSummary] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const loadSummary = async () => {
    try {
      const pRes = await fetch(`${API_BASE}/public/plans`);
      if (pRes.ok) {
        const pData = await pRes.json();
        if (Array.isArray(pData.plans) && pData.plans.length > 0) {
          setPlans(
            pData.plans.map((p: any) => {
              const priceMap = new Map<string, number>(
                (p.prices || []).map((pr: any) => [pr.billingCycle, Number(pr.amountInr)])
              );
              const fallback = PUBLIC_PLANS.find((f) => f.code === p.code) || PUBLIC_PLANS[1];
              return {
                ...fallback,
                name: p.name || fallback.name,
                tagline: p.description || fallback.tagline,
                isPopular: typeof p.isPopular === 'boolean' ? p.isPopular : fallback.isPopular,
                monthly: priceMap.get('MONTHLY') ?? p.prices?.MONTHLY ?? fallback.monthly,
                yearly: priceMap.get('YEARLY') ?? p.prices?.YEARLY ?? fallback.yearly,
                oneTime: priceMap.get('ONE_TIME') ?? p.prices?.ONE_TIME ?? fallback.oneTime,
                amcYearly: priceMap.get('AMC_YEARLY') ?? p.prices?.AMC_YEARLY ?? fallback.amcYearly,
              };
            })
          );
        }
      }
    } catch {
      // keep catalog fallback
    }

    const token = localStorage.getItem('bs_access_token');
    if (!token) return;
    try {
      const res = await apiFetch('/billing/summary');
      if (res.ok) setSummary(await res.json());
    } catch {
      // Offline fallback
    }
  };

  useEffect(() => {
    loadSummary();
    const orderId = searchParams.get('order_id');
    const token = localStorage.getItem('bs_access_token');
    if (orderId && token) {
      apiFetch('/billing/verify-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.activated) {
            setMessage(`Payment confirmed! Invoice ${d.invoice?.invoiceNo || ''} generated.`);
            loadSummary();
            refreshModules();
          }
        })
        .catch(() => {});
    }
  }, [searchParams]);

  const handleCheckout = async (planCode: 'starter' | 'business' | 'enterprise') => {
    setError('');
    setMessage('');
    const token = localStorage.getItem('bs_access_token');
    if (!token) {
      setError('Please sign in with a SaaS tenant account to upgrade online.');
      return;
    }

    setLoadingPlan(planCode);
    try {
      const res = await apiFetch('/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planCode, billingCycle: mode, couponCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Checkout initialization failed');
        return;
      }

      if (data.mode === 'SUBSCRIPTION' && data.authLink) {
        window.location.href = data.authLink;
        return;
      }

      if (data.paymentSessionId) {
        const CashfreeFn = await loadCashfreeSdk();
        const cashfree = CashfreeFn({ mode: data.cashfreeEnv || 'sandbox' });
        const useModal = window.location.protocol === 'http:';
        const result = await cashfree.checkout({
          paymentSessionId: data.paymentSessionId,
          redirectTarget: useModal ? '_modal' : '_self',
        });
        if (result?.error) {
          setError(result.error.message || 'Payment was cancelled or failed');
        } else if (result?.paymentDetails) {
          const verifyRes = await apiFetch('/billing/verify-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: data.paymentId }),
          });
          const verifyData = await verifyRes.json();
          if (verifyData.activated) {
            setMessage(`Payment confirmed! Invoice ${verifyData.invoice?.invoiceNo || ''} generated.`);
            loadSummary();
            refreshModules();
          }
        }
      } else {
        setError('Cashfree payment session was not returned. Check Cashfree credentials in Super Admin.');
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to connect to billing server.');
    } finally {
      setLoadingPlan(null);
    }
  };

  const usage = summary?.usage;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-accent-light text-accent flex items-center justify-center">
            <Crown size={22} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-text">Plans &amp; Billing</h1>
            <p className="text-xs text-text-muted">
              Current Plan: <strong className="text-text">{planName}</strong> • Status:{' '}
              <strong className="text-accent">{summary?.tenant?.status || status}</strong>
              {status === 'TRIALING' && trialDaysLeft !== null && ` (${trialDaysLeft} days left)`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            placeholder="Coupon code (optional)"
            className="px-3 h-9 text-xs border border-border rounded-lg bg-background uppercase"
          />
          <div className="inline-flex p-1 bg-background border border-border rounded-lg text-xs">
            {(['MONTHLY', 'YEARLY', 'ONE_TIME'] as BillingMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded font-semibold ${
                  mode === m ? 'bg-accent text-white' : 'text-text-muted'
                }`}
              >
                {m === 'ONE_TIME' ? 'One-Time' : m === 'YEARLY' ? 'Yearly' : 'Monthly'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-danger-light text-danger text-xs flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div className="p-3 rounded-xl bg-success-light text-success text-xs flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>{message}</span>
        </div>
      )}

      {/* Usage Meters */}
      {usage && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Products', data: usage.products },
            { label: 'Users', data: usage.users },
            { label: 'Companies', data: usage.companies },
            { label: 'Bills / Month', data: usage.billsPerMonth },
          ].map((item) => (
            <div key={item.label} className="bg-surface border border-border rounded-xl p-4">
              <div className="text-xs text-text-muted">{item.label}</div>
              <div className="text-lg font-bold text-text mt-1">
                {item.data.current} / {item.data.limit === -1 ? '∞' : item.data.limit}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upgrade Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const price =
            mode === 'MONTHLY' ? plan.monthly : mode === 'YEARLY' ? plan.yearly : plan.oneTime;
          return (
            <div
              key={plan.code}
              className={`bg-surface border rounded-xl p-5 flex flex-col justify-between ${
                plan.isPopular ? 'border-accent ring-1 ring-accent/20' : 'border-border'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-base">{plan.name}</h2>
                  {plan.isPopular && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent text-white font-semibold">
                      Most Popular
                    </span>
                  )}
                </div>
                <p className="text-xs text-text-muted mt-0.5">{plan.tagline}</p>
                <div className="mt-4 text-2xl font-extrabold">
                  ₹{price.toLocaleString('en-IN')}
                  <span className="text-xs font-normal text-text-muted"> + 18% GST</span>
                </div>
              </div>
              <button
                type="button"
                disabled={loadingPlan === plan.code}
                onClick={() => handleCheckout(plan.code)}
                className="mt-5 w-full py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <CreditCard size={14} />
                <span>
                  {loadingPlan === plan.code ? 'Connecting to Cashfree...' : `Pay & Activate ${plan.name}`}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Payment History & GST Invoices */}
      <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm">
          <Receipt size={16} className="text-accent" />
          <span>Payment History &amp; GST Invoices</span>
        </div>
        {!summary?.payments?.length ? (
          <p className="text-xs text-text-muted">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-border text-text-muted">
                <tr>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Amount (incl. GST)</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Invoice No</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {summary.payments.map((p: any) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-4">{new Date(p.createdAt).toLocaleDateString()}</td>
                    <td className="py-2 pr-4 font-semibold">₹{Number(p.amountTotal).toFixed(2)}</td>
                    <td className="py-2 pr-4">{p.status}</td>
                    <td className="py-2 font-mono">{p.platformInvoice?.invoiceNo || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
