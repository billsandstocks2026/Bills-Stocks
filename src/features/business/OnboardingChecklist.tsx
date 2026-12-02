import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, X, Sparkles } from 'lucide-react';

const STORAGE_KEY = 'bs_onboarding_checklist_v1';

const STEPS = [
  { id: 'products', label: 'Add your products or import CSV', to: '/products' },
  { id: 'clients', label: 'Add your first customer / supplier', to: '/clients' },
  { id: 'bill', label: 'Create your first GST bill', to: '/billing' },
  { id: 'staff', label: 'Invite staff & set role permissions', to: '/users' },
  { id: 'settings', label: 'Customize invoice & thermal printer', to: '/settings' },
];

export const OnboardingChecklist: React.FC = () => {
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem('bs_onboarding_dismissed') === '1'
  );
  const [doneIds, setDoneIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  if (dismissed) return null;

  const toggle = (id: string) => {
    const next = doneIds.includes(id) ? doneIds.filter((x) => x !== id) : [...doneIds, id];
    setDoneIds(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  return (
    <div className="bg-surface border border-border rounded-xl p-4 sm:p-5 space-y-3 shadow-subtle">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-accent" />
          <h3 className="text-sm font-bold text-text">
            Getting Started ({doneIds.length}/{STEPS.length})
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            localStorage.setItem('bs_onboarding_dismissed', '1');
            setDismissed(true);
          }}
          className="text-text-muted hover:text-text"
          aria-label="Dismiss checklist"
        >
          <X size={16} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {STEPS.map((s) => {
          const isDone = doneIds.includes(s.id);
          return (
            <div
              key={s.id}
              className={`p-3 rounded-lg border text-xs flex flex-col justify-between gap-2 ${
                isDone ? 'border-success/40 bg-success-light/30' : 'border-border bg-background'
              }`}
            >
              <button
                type="button"
                onClick={() => toggle(s.id)}
                className="flex items-start gap-2 text-left"
              >
                {isDone ? (
                  <CheckCircle2 size={15} className="text-success shrink-0 mt-0.5" />
                ) : (
                  <Circle size={15} className="text-text-muted shrink-0 mt-0.5" />
                )}
                <span className={isDone ? 'line-through text-text-muted' : 'font-medium text-text'}>
                  {s.label}
                </span>
              </button>
              <Link to={s.to} className="text-[11px] font-semibold text-accent hover:underline">
                Open →
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
};
