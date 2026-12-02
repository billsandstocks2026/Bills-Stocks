import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { useSubscription } from './SubscriptionContext';

export const TrialBanner: React.FC = () => {
  const { status, trialDaysLeft, planName } = useSubscription();

  if (status === 'ACTIVE') return null;

  if (status === 'EXPIRED' || status === 'CANCELLED') {
    return (
      <div className="bg-danger text-white px-4 py-2 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium">
          <AlertTriangle size={16} />
          <span>
            Your trial has expired — workspace is in <strong>read-only mode</strong> (you can view
            and export data). Data is retained for 30 days.
          </span>
        </div>
        <Link
          to="/plan"
          className="px-3 py-1 rounded bg-white text-danger font-semibold text-xs hover:bg-white/90 flex items-center gap-1"
        >
          <span>Upgrade Now</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>
    );
  }

  if (status === 'TRIALING' && trialDaysLeft !== null) {
    return (
      <div className="bg-accent text-white px-4 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock size={14} />
          <span>
            <strong>{trialDaysLeft} days left</strong> in your {planName} free trial
          </span>
        </div>
        <Link
          to="/plan"
          className="px-2.5 py-0.5 rounded bg-white text-accent font-semibold hover:bg-white/90 flex items-center gap-1"
        >
          <span>Upgrade</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>
    );
  }

  return null;
};
