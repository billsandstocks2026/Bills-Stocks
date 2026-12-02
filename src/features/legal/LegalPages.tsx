import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Clock, Globe, CheckCircle2, ArrowRight } from 'lucide-react';
import { VnaLogo } from '@/components/VnaLogo';

export const ZEONY_DETAILS = {
  company: 'Zeony Technologies',
  product: 'Bills & Stocks',
  website: 'https://www.zeonytechnologies.com/',
  email: 'info@zeonytechnologies.com',
  phone: '+91 63826 54365',
  address: 'First Floor, Shanthi Complex, No. 4, Opposite Bus Stand, Hosur, Tamil Nadu 635109, India',
  hours: 'Monday – Saturday, 9:30 AM – 6:30 PM IST',
};

const LegalShell: React.FC<{ title: string; updatedAt: string; children: React.ReactNode }> = ({
  title,
  updatedAt,
  children,
}) => (
  <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/website" className="shrink-0">
          <VnaLogo size="sm" />
        </Link>
        <nav className="hidden sm:flex items-center gap-5 text-xs font-semibold text-slate-600">
          <Link to="/website" className="hover:text-blue-600">Website</Link>
          <Link to="/pricing" className="hover:text-blue-600">Plans (INR)</Link>
          <Link to="/contact" className="hover:text-blue-600">Contact Us</Link>
          <Link to="/terms" className="hover:text-blue-600">Terms</Link>
          <Link to="/refund-policy" className="hover:text-blue-600">Refunds</Link>
        </nav>
        <Link
          to="/signup"
          className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0"
        >
          Start Free Trial
        </Link>
      </div>
    </header>

    <main className="max-w-4xl mx-auto w-full px-4 py-8 sm:py-12 flex-1">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs">
        <div className="border-b border-slate-100 pb-4">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">{title}</h1>
          <p className="text-xs text-slate-500 mt-1">
            Last updated: {updatedAt} • Operated by <strong>{ZEONY_DETAILS.company}</strong>
          </p>
        </div>
        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">{children}</div>
      </div>
    </main>

    <footer className="py-6 px-4 border-t border-slate-200 bg-white text-xs text-slate-500">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        <p>© {new Date().getFullYear()} {ZEONY_DETAILS.company} ({ZEONY_DETAILS.product}). All rights reserved.</p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/website" className="hover:text-slate-900">Home</Link>
          <Link to="/contact" className="hover:text-slate-900">Contact Us</Link>
          <Link to="/terms" className="hover:text-slate-900">Terms &amp; Conditions</Link>
          <Link to="/privacy" className="hover:text-slate-900">Privacy Policy</Link>
          <Link to="/refund-policy" className="hover:text-slate-900">Refunds &amp; Cancellations</Link>
        </div>
      </div>
    </footer>
  </div>
);

export const TermsPage: React.FC = () => (
  <LegalShell title="Terms & Conditions" updatedAt="December 2026">
    <p>
      Welcome to <strong>{ZEONY_DETAILS.product}</strong>, a cloud and offline-first GST billing, inventory,
      and dispatch software platform operated by <strong>{ZEONY_DETAILS.company}</strong> ({ZEONY_DETAILS.address}).
      By creating a workspace or subscribing to a plan, you agree to these Terms &amp; Conditions.
    </p>
    <h2 className="font-bold text-base text-slate-900">1. Products, Services &amp; INR Pricing</h2>
    <p>
      We provide SaaS subscriptions (Starter, Business, Enterprise) and One-Time software licences for retail,
      grocery, pharmacy, electrical, textile, wholesale, manufacturing, and service businesses. All prices are
      listed in <strong>Indian Rupees (INR / ₹)</strong> exclusive of applicable GST (18%).
    </p>
    <h2 className="font-bold text-base text-slate-900">2. 14-Day Free Trial &amp; Subscriptions</h2>
    <p>
      Every eligible business receives one 14-day free trial (verified by email, mobile number, and GSTIN).
      After trial expiry, your workspace enters read-only mode where you can view and export your data for
      30 days or activate any paid plan in INR via Cashfree Payments.
    </p>
    <h2 className="font-bold text-base text-slate-900">3. Data Ownership &amp; Acceptable Use</h2>
    <p>
      You retain full ownership of all invoices, bills, stock records, and client lists entered in your tenant
      workspace. Automated scraping, unauthorized access, or unlawful billing activity is prohibited.
    </p>
    <h2 className="font-bold text-base text-slate-900">4. Governing Law &amp; Support</h2>
    <p>
      These terms are governed by the laws of India, with jurisdiction in Hosur / Krishnagiri, Tamil Nadu.
      For queries, email <a href={`mailto:${ZEONY_DETAILS.email}`} className="text-blue-600 underline">{ZEONY_DETAILS.email}</a> or
      call {ZEONY_DETAILS.phone}.
    </p>
  </LegalShell>
);

export const PrivacyPage: React.FC = () => (
  <LegalShell title="Privacy Policy" updatedAt="December 2026">
    <p>
      <strong>{ZEONY_DETAILS.company}</strong> (&ldquo;{ZEONY_DETAILS.product}&rdquo;) processes business and
      billing data in accordance with India&apos;s Digital Personal Data Protection (DPDP) Act principles.
    </p>
    <h2 className="font-bold text-base text-slate-900">1. Information We Collect</h2>
    <p>
      We collect account details (owner name, email, mobile number, business name, GSTIN, address) and the
      operational billing, stock, and invoice records you choose to store in your workspace.
    </p>
    <h2 className="font-bold text-base text-slate-900">2. Strict Tenant Isolation</h2>
    <p>
      Each business workspace is strictly isolated by tenant ID. We never sell, rent, or share your billing,
      product, or customer records with third-party marketers.
    </p>
    <h2 className="font-bold text-base text-slate-900">3. Payment Security (Cashfree)</h2>
    <p>
      Online payments are processed securely in INR via Cashfree Payments. {ZEONY_DETAILS.product} never stores
      credit/debit card numbers, CVV, or UPI PINs on its servers.
    </p>
    <h2 className="font-bold text-base text-slate-900">4. Contact Privacy Officer</h2>
    <p>
      Reach us at <a href={`mailto:${ZEONY_DETAILS.email}`} className="text-blue-600 underline">{ZEONY_DETAILS.email}</a> or{' '}
      {ZEONY_DETAILS.address}.
    </p>
  </LegalShell>
);

export const RefundPolicyPage: React.FC = () => (
  <LegalShell title="Refunds & Cancellations Policy" updatedAt="December 2026">
    <p>
      This Refunds &amp; Cancellations Policy applies to all subscriptions and software licences purchased for{' '}
      <strong>{ZEONY_DETAILS.product}</strong> from <strong>{ZEONY_DETAILS.company}</strong>.
    </p>
    <h2 className="font-bold text-base text-slate-900">1. Subscription Cancellations</h2>
    <p>
      You may cancel a Monthly or Yearly recurring subscription anytime from the <strong>Plans &amp; Billing</strong>{' '}
      page inside your workspace or by contacting support at{' '}
      <a href={`mailto:${ZEONY_DETAILS.email}`} className="text-blue-600 underline">{ZEONY_DETAILS.email}</a>.
      Cancellation stops all future auto-renewals immediately, and your access remains active until the end of
      the current paid billing period.
    </p>
    <h2 className="font-bold text-base text-slate-900">2. Refund Eligibility &amp; Timeline</h2>
    <p>
      Because a full-featured 14-day free trial (no credit card required) is provided prior to purchase,
      subscription charges are generally non-refundable once a paid cycle has been activated. However:
    </p>
    <ul className="list-disc pl-5 space-y-1.5">
      <li>Duplicate payments or accidental double debits are 100% refunded.</li>
      <li>Verified technical billing errors reported within 7 days of transaction are eligible for a full refund.</li>
      <li>Approved refunds are credited back to the original payment method (UPI / Card / NetBanking) via Cashfree within <strong>5–7 business days</strong>.</li>
    </ul>
    <h2 className="font-bold text-base text-slate-900">3. How to Request a Refund</h2>
    <p>
      Email your invoice number or Cashfree Order ID to{' '}
      <a href={`mailto:${ZEONY_DETAILS.email}`} className="text-blue-600 underline">{ZEONY_DETAILS.email}</a> or call{' '}
      {ZEONY_DETAILS.phone}.
    </p>
  </LegalShell>
);

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
    setName('');
    setEmail('');
    setPhone('');
    setMessage('');
  };

  return (
    <LegalShell title="Contact Us" updatedAt="December 2026">
      <p>
        Have questions about <strong>{ZEONY_DETAILS.product}</strong>, custom enterprise deployments, pricing in INR,
        or billing support? Reach out to <strong>{ZEONY_DETAILS.company}</strong> directly.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <MapPin size={18} className="text-blue-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Registered Office</div>
              <p className="text-sm text-slate-700 mt-1">{ZEONY_DETAILS.company}</p>
              <p className="text-xs text-slate-600 mt-0.5">{ZEONY_DETAILS.address}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <Mail size={18} className="text-blue-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Email Support</div>
              <a href={`mailto:${ZEONY_DETAILS.email}`} className="text-sm font-semibold text-blue-600 hover:underline mt-1 block">
                {ZEONY_DETAILS.email}
              </a>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <Phone size={18} className="text-blue-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Phone &amp; WhatsApp</div>
              <a href="tel:+916382654365" className="text-sm font-semibold text-slate-800 hover:text-blue-600 mt-1 block">
                {ZEONY_DETAILS.phone}
              </a>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <Clock size={18} className="text-blue-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Business Hours</div>
              <p className="text-xs text-slate-600 mt-1">{ZEONY_DETAILS.hours}</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <Globe size={18} className="text-blue-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Parent Company Website</div>
              <a
                href={ZEONY_DETAILS.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-blue-600 hover:underline mt-1 block"
              >
                www.zeonytechnologies.com
              </a>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <h2 className="font-bold text-base text-slate-900">Send Us a Message</h2>
          {submitted && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 size={15} />
              <span>Thank you! Your inquiry has been received. Our team will respond shortly.</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Your Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Full Name"
              className="w-full px-3 h-10 rounded-lg border border-slate-300 bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address *</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. name@example.com"
              className="w-full px-3 h-10 rounded-lg border border-slate-300 bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Phone / WhatsApp</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 90000 00000"
              className="w-full px-3 h-10 rounded-lg border border-slate-300 bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Message *</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us about your business or question..."
              className="w-full p-3 rounded-lg border border-slate-300 bg-white text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
          >
            <span>Send Message</span>
            <ArrowRight size={15} />
          </button>
        </form>
      </div>
    </LegalShell>
  );
};
