import React from 'react';
import { Link } from 'react-router-dom';
import { VnaLogo } from '@/components/VnaLogo';

const LegalShell: React.FC<{ title: string; updatedAt: string; children: React.ReactNode }> = ({
  title,
  updatedAt,
  children,
}) => (
  <div className="min-h-screen bg-background text-text">
    <header className="bg-surface border-b border-border">
      <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/">
          <VnaLogo size="sm" />
        </Link>
        <Link to="/signup" className="text-sm font-semibold text-accent hover:underline">
          Start Free Trial
        </Link>
      </div>
    </header>
    <main className="max-w-4xl mx-auto px-4 py-10">
      <div className="bg-surface border border-border rounded-xl p-6 sm:p-8 space-y-4">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-xs text-text-muted">Last updated: {updatedAt}</p>
        <div className="space-y-4 text-sm text-text leading-relaxed">{children}</div>
      </div>
    </main>
  </div>
);

export const TermsPage: React.FC = () => (
  <LegalShell title="Terms of Service" updatedAt="November 2026">
    <p>
      Welcome to Bills & Stocks. By creating a workspace or using our billing and inventory
      platform, you agree to these Terms of Service.
    </p>
    <h2 className="font-bold text-base">1. Free Trial & Subscriptions</h2>
    <p>
      Every eligible business receives one 14-day free trial (verified by email, mobile number, and
      GSTIN). After expiry, your workspace enters read-only mode where you can view and export your
      data for 30 days before scheduled deletion.
    </p>
    <h2 className="font-bold text-base">2. Acceptable Use & Data Ownership</h2>
    <p>
      You retain full ownership of all invoices, bills, stock records, and client lists entered in
      your tenant workspace.
    </p>
  </LegalShell>
);

export const PrivacyPage: React.FC = () => (
  <LegalShell title="Privacy Policy" updatedAt="November 2026">
    <p>
      Bills & Stocks processes business and customer billing data in accordance with India&apos;s
      Digital Personal Data Protection (DPDP) principles.
    </p>
    <h2 className="font-bold text-base">1. Tenant Isolation</h2>
    <p>
      Each business workspace is strictly isolated by tenant ID. We never sell or share your
      billing, product, or customer records with third parties.
    </p>
    <h2 className="font-bold text-base">2. Payment Security</h2>
    <p>
      Online payments are processed via Cashfree Payments. Bills & Stocks never stores card numbers,
      CVV, or UPI PINs on its servers.
    </p>
  </LegalShell>
);

export const RefundPolicyPage: React.FC = () => (
  <LegalShell title="Refund & Cancellation Policy" updatedAt="November 2026">
    <p>
      You may cancel a Monthly or Yearly recurring subscription anytime from the Billing & Plan page
      inside your workspace. Cancellation stops future renewals; access continues until the end of
      the current billing period.
    </p>
    <h2 className="font-bold text-base">One-Time Licence & Refunds</h2>
    <p>
      Because a 14-day full-featured free trial is provided before purchase, subscription fees are
      generally non-refundable once a billing cycle starts. Duplicate charges or verified technical
      billing errors are refunded within 5–7 business days via Cashfree.
    </p>
  </LegalShell>
);
