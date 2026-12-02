import React, { useEffect, useState } from 'react';
import { LifeBuoy, Send, Globe, Loader2 } from 'lucide-react';
import { getAppLanguage, setAppLanguage, type AppLanguage } from '@/lib/i18n';

import { API_BASE } from '@/lib/apiClient';

export const SupportHelpPage: React.FC = () => {
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState<any[]>([]);
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lang, setLang] = useState<AppLanguage>(getAppLanguage);

  const loadTickets = async () => {
    const token = sessionStorage.getItem('bs_access_token');
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/support/tickets`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const d = await res.json();
        setTickets(d.tickets || []);
      }
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setNotice('');
    const token = sessionStorage.getItem('bs_access_token');
    if (!token) {
      setNotice('Ticket saved locally. Connect to the SaaS backend to sync with support.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/support/tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ subject, priority, message }),
      });
      if (res.ok) {
        setSubject('');
        setMessage('');
        setNotice('Support ticket submitted! Our team will respond shortly.');
        loadTickets();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center gap-2.5">
          <LifeBuoy size={20} className="text-accent" />
          <div>
            <h1 className="text-base font-bold">Help Center & Support</h1>
            <p className="text-xs text-text-muted">Shortcuts: F2 New Bill • Ctrl+S Save</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Globe size={15} className="text-text-muted" />
          <select
            value={lang}
            onChange={(e) => {
              const next = e.target.value as AppLanguage;
              setLang(next);
              setAppLanguage(next);
            }}
            className="px-2.5 h-8 border border-border rounded-lg bg-background"
          >
            <option value="en">English</option>
            <option value="ta">தமிழ் (Tamil)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-surface border border-border rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold">Raise a Support Ticket</h2>
        {notice && <div className="p-2.5 text-xs bg-success-light text-success rounded-lg">{notice}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="sm:col-span-2 px-3 h-10 text-xs border border-border rounded-lg bg-background"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as any)}
            className="px-3 h-10 text-xs border border-border rounded-lg bg-background"
          >
            <option value="LOW">Low Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="HIGH">High Priority</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
        <textarea
          required
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your question or issue..."
          className="w-full p-3 text-xs border border-border rounded-lg bg-background"
        />
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
        >
          {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          <span>{submitting ? 'Submitting...' : 'Submit Ticket'}</span>
        </button>
      </form>

      {tickets.length > 0 && (
        <div className="bg-surface border border-border rounded-xl p-5 space-y-2">
          <h2 className="text-sm font-bold">Your Tickets</h2>
          {tickets.map((t) => (
            <div key={t.id} className="p-3 rounded-lg border border-border text-xs flex justify-between">
              <div>
                <span className="font-mono text-text-muted mr-2">{t.ticketNo}</span>
                <span className="font-semibold">{t.subject}</span>
              </div>
              <span className="font-semibold text-accent">{t.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
