import React, { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useSubscription } from '@/features/subscription/SubscriptionContext';

const MODULE_LABELS: Record<string, string> = {
  products: 'Products & Brands',
  brands: 'Brand Discounts',
  stock: 'Stock Ledger',
  quotations: 'Quotations & Estimations',
  sale_orders: 'Sale Orders',
  purchase_orders: 'Purchase Orders',
  dispatch: 'Dispatch Hub',
  transport: 'Transportation / LR',
  companies: 'Multi-Company Switcher',
};

export const ModulesSettingsCard: React.FC = () => {
  const { categoryCode, planName, optionalModules, isModuleEnabled, toggleOptionalModule } =
    useSubscription();
  const [notice, setNotice] = useState<string>('');

  const handleToggle = async (modKey: string, nextVal: boolean) => {
    setNotice('');
    const res = await toggleOptionalModule(modKey, nextVal);
    if (res.error) setNotice(res.error);
  };

  return (
    <div className="bg-surface border border-border rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-accent" />
          <div>
            <h3 className="text-sm font-bold text-text">Category Modules & Features</h3>
            <p className="text-xs text-text-muted">
              Category: <span className="font-semibold capitalize">{categoryCode}</span> • Plan:{' '}
              <span className="font-semibold">{planName}</span>
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-2.5 text-xs bg-danger-light text-danger rounded-lg">{notice}</div>
      )}

      {optionalModules.length === 0 ? (
        <p className="text-xs text-text-muted">
          All modules for your business category are pre-configured automatically.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {optionalModules.map((modKey) => {
            const enabled = isModuleEnabled(modKey);
            return (
              <label
                key={modKey}
                className="flex items-center justify-between p-3 rounded-lg border border-border bg-background cursor-pointer"
              >
                <span className="text-xs font-semibold text-text">
                  {MODULE_LABELS[modKey] || modKey}
                </span>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => handleToggle(modKey, e.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};
