import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus, ArrowRight } from 'lucide-react';
import { VnaLogo } from '@/components/VnaLogo';
import { PUBLIC_PLANS, type BillingMode } from './catalog';

import { API_BASE } from '@/lib/apiClient';

function toPricingPlan(raw: any) {
  const priceMap: Record<string, number> = Array.isArray(raw.prices)
    ? Object.fromEntries(raw.prices.map((pr: any) => [pr.billingCycle, Number(pr.amountInr)]))
    : raw.prices || {};
  const featMap: Record<string, string> = Array.isArray(raw.features)
    ? Object.fromEntries(raw.features.map((f: any) => [f.featureKey, String(f.featureValue)]))
    : raw.features || {};

  const fmtLim = (v?: string) => (!v || v === '-1' ? 'Unlimited' : v);
  const boolFeat = (k: string, def = false) =>
    (featMap[k] !== undefined ? featMap[k] === 'true' : def) ? 'Yes' : 'No';

  return {
    code: raw.code,
    name: raw.name || raw.code,
    tagline: raw.description || raw.tagline || '',
    isPopular: Boolean(raw.isPopular),
    monthly: Number(priceMap.MONTHLY ?? raw.monthly ?? 0),
    yearly: Number(priceMap.YEARLY ?? raw.yearly ?? 0),
    oneTime: Number(priceMap.ONE_TIME ?? raw.oneTime ?? 0),
    amcYearly: Number(priceMap.AMC_YEARLY ?? raw.amcYearly ?? 0),
    limits: raw.limits || {
      companies: fmtLim(featMap.max_companies),
      users: fmtLim(featMap.max_users),
      products: fmtLim(featMap.max_products),
      billsPerMonth: fmtLim(featMap.max_bills_per_month),
      quotationsAndOrders:
        boolFeat('module_quotations') === 'Yes' || boolFeat('module_sale_orders') === 'Yes' ? 'Yes' : 'No',
      purchaseOrders: boolFeat('module_purchase_orders'),
      dispatchHub: boolFeat('module_dispatch'),
      transportation: boolFeat('module_transport'),
      reports: featMap.reports_level || 'Basic',
      activityLogs:
        featMap.activity_log_days === '-1'
          ? 'Unlimited'
          : featMap.activity_log_days && featMap.activity_log_days !== '0'
          ? `${featMap.activity_log_days} days`
          : 'No',
      barcodeThermal: boolFeat('barcode_thermal_print', true),
      whatsappSms: boolFeat('whatsapp_share'),
      apiAndBranding:
        boolFeat('api_access') === 'Yes' || boolFeat('custom_branding') === 'Yes' ? 'Yes' : 'No',
      support: featMap.support_level || 'Email + Chat',
    },
  };
}

const FEATURE_ROWS: { label: string; key: keyof (typeof PUBLIC_PLANS)[0]['limits'] }[] = [
  { label: 'Companies', key: 'companies' },
  { label: 'Users', key: 'users' },
  { label: 'Products', key: 'products' },
  { label: 'Bills / month', key: 'billsPerMonth' },
  { label: 'Quotations & Sale Orders', key: 'quotationsAndOrders' },
  { label: 'Purchase Orders', key: 'purchaseOrders' },
  { label: 'Dispatch Hub', key: 'dispatchHub' },
  { label: 'Transportation', key: 'transportation' },
  { label: 'Reports', key: 'reports' },
  { label: 'Activity Logs', key: 'activityLogs' },
  { label: 'Barcode / Thermal Print', key: 'barcodeThermal' },
  { label: 'WhatsApp / SMS Sharing', key: 'whatsappSms' },
  { label: 'API Access & Custom Branding', key: 'apiAndBranding' },
  { label: 'Support', key: 'support' },
];

export const PricingPage: React.FC = () => {
  const [mode, setMode] = useState<BillingMode>('YEARLY');
  const [plans, setPlans] = useState(() => PUBLIC_PLANS);

  useEffect(() => {
    fetch(`${API_BASE}/public/plans?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.plans?.length) setPlans(d.plans.map(toPricingPlan));
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-background text-text flex flex-col">
      <header className="bg-surface border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/website">
            <VnaLogo size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/website" className="text-sm font-medium text-text-muted hover:text-text">
              Website
            </Link>
            <Link to="/login" className="text-sm font-medium text-text-muted hover:text-text">
              Login
            </Link>
            <Link
              to="/signup"
              className="px-4 py-2 text-sm font-semibold bg-accent hover:bg-accent-hover text-white rounded-lg"
            >
              Start Free Trial
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full px-4 py-12 space-y-12">
        <div className="text-center space-y-4">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-text">
            Plans Built for Every Stage of Growth
          </h1>
          <p className="text-sm text-text-muted max-w-xl mx-auto">
            Start with a 14-day free trial (no card required). All prices are in INR and exclusive
            of 18% GST.
          </p>

          {/* Toggle */}
          <div className="inline-flex p-1 bg-surface border border-border rounded-xl gap-1">
            {(
              [
                { id: 'MONTHLY', label: 'Monthly' },
                { id: 'YEARLY', label: 'Yearly (2 Months Free)' },
                { id: 'ONE_TIME', label: 'One-Time (Lifetime)' },
              ] as { id: BillingMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
                  mode === opt.id
                    ? 'bg-accent text-white shadow-subtle'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const price =
              mode === 'MONTHLY'
                ? plan.monthly
                : mode === 'YEARLY'
                ? plan.yearly
                : plan.oneTime;
            const unit =
              mode === 'MONTHLY'
                ? '/ month'
                : mode === 'YEARLY'
                ? '/ year'
                : 'one-time licence';

            return (
              <div
                key={plan.code}
                className={`rounded-xl p-6 border bg-surface flex flex-col justify-between ${
                  plan.isPopular ? 'border-accent ring-2 ring-accent/20' : 'border-border'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold">{plan.name}</h2>
                    {plan.isPopular && (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-accent text-white">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-text-muted mt-1">{plan.tagline}</p>

                  <div className="mt-5">
                    <span className="text-3xl font-extrabold">
                      ₹{price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-text-muted ml-1">{unit}</span>
                  </div>
                  <p className="text-[11px] text-text-muted mt-1">
                    + 18% GST •{' '}
                    {mode === 'ONE_TIME'
                      ? `Includes 1 yr updates/support; optional AMC ₹${plan.amcYearly.toLocaleString('en-IN')}/yr`
                      : 'Cancel anytime'}
                  </p>
                </div>

                <Link
                  to={`/signup?plan=${plan.code}`}
                  className={`mt-6 w-full py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 ${
                    plan.isPopular
                      ? 'bg-accent hover:bg-accent-hover text-white'
                      : 'bg-background border border-border hover:bg-accent-light/40 text-text'
                  }`}
                >
                  <span>Start 14-Day Free Trial</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            );
          })}
        </div>

        {/* Comparison Table */}
        <div className="bg-surface border border-border rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-background border-b border-border text-xs uppercase text-text-muted">
              <tr>
                <th className="py-3.5 px-4">Feature</th>
                {plans.map((p) => (
                  <th key={p.code} className="py-3.5 px-4 text-center font-bold text-text">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {FEATURE_ROWS.map((row) => (
                <tr key={row.key} className="hover:bg-background/50">
                  <td className="py-3 px-4 font-medium text-text">{row.label}</td>
                  {plans.map((p) => {
                    const val = p.limits[row.key];
                    return (
                      <td key={p.code} className="py-3 px-4 text-center text-xs">
                        {val === 'Yes' ? (
                          <Check size={16} className="inline text-success" />
                        ) : val === 'No' ? (
                          <Minus size={16} className="inline text-text-muted/50" />
                        ) : (
                          <span className="font-semibold text-text">{val}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};
