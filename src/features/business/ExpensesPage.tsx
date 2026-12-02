import React, { useEffect, useState } from 'react';
import { Download, PlusCircle, Wallet, Loader2 } from 'lucide-react';
import { exportToCsv } from '@/lib/csv';

import { API_BASE } from '@/lib/apiClient';

export const ExpensesPage: React.FC = () => {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [pnl, setPnl] = useState({ totalSales: 0, totalExpenses: 0, netProfit: 0 });
  const [category, setCategory] = useState('Rent & Utilities');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    const token = sessionStorage.getItem('bs_access_token');
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/expenses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const d = await res.json();
        setExpenses(d.expenses || []);
        if (d.pnl) setPnl(d.pnl);
      }
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const num = Number(amount);
    if (!title.trim() || !num || num <= 0) {
      setError('Enter expense title and valid amount');
      return;
    }

    const token = sessionStorage.getItem('bs_access_token');
    if (!token) {
      const localItem = {
        id: crypto.randomUUID(),
        category,
        title: title.trim(),
        amount: num,
        expenseDate: new Date().toISOString(),
      };
      const next = [localItem, ...expenses];
      setExpenses(next);
      const totalExp = next.reduce((a, b) => a + Number(b.amount), 0);
      setPnl((p) => ({ ...p, totalExpenses: totalExp, netProfit: p.totalSales - totalExp }));
      setTitle('');
      setAmount('');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ category, title: title.trim(), amount: num }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || 'Could not save expense');
        return;
      }
      setTitle('');
      setAmount('');
      load();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Wallet size={20} className="text-accent" />
          <h1 className="text-lg font-bold">Expenses & Profit / Loss</h1>
        </div>
        <button
          type="button"
          onClick={() => exportToCsv('expenses.csv', expenses)}
          className="px-3.5 py-2 text-xs font-semibold border border-border bg-surface rounded-lg hover:bg-background flex items-center gap-1.5"
        >
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* P&L Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted">Total Sales</div>
          <div className="text-xl font-bold text-text mt-1">₹{pnl.totalSales.toLocaleString('en-IN')}</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted">Total Expenses</div>
          <div className="text-xl font-bold text-danger mt-1">₹{pnl.totalExpenses.toLocaleString('en-IN')}</div>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted">Net Profit / Loss</div>
          <div className={`text-xl font-bold mt-1 ${pnl.netProfit >= 0 ? 'text-success' : 'text-danger'}`}>
            ₹{pnl.netProfit.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Add Expense */}
      <form onSubmit={handleAdd} className="bg-surface border border-border rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-bold">Record Expense</h2>
        {error && <div className="p-2 text-xs bg-danger-light text-danger rounded">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 h-10 text-xs border border-border rounded-lg bg-background"
          >
            <option>Rent & Utilities</option>
            <option>Staff Salary</option>
            <option>Transport & Freight</option>
            <option>Packaging & Supplies</option>
            <option>Other</option>
          </select>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Description (e.g. Shop Electricity)"
            className="sm:col-span-2 px-3 h-10 text-xs border border-border rounded-lg bg-background"
          />
          <div className="flex gap-2">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="w-full px-3 h-10 text-xs border border-border rounded-lg bg-background"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 h-10 bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0"
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <PlusCircle size={14} />}
              <span>{submitting ? 'Saving...' : 'Add'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* List */}
      <div className="bg-surface border border-border rounded-xl p-5">
        <table className="w-full text-xs text-left">
          <thead className="border-b border-border text-text-muted">
            <tr>
              <th className="py-2">Date</th>
              <th className="py-2">Category</th>
              <th className="py-2">Title</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {expenses.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-text-muted">
                  No expenses recorded yet.
                </td>
              </tr>
            ) : (
              expenses.map((ex) => (
                <tr key={ex.id}>
                  <td className="py-2">{new Date(ex.expenseDate).toLocaleDateString()}</td>
                  <td className="py-2">{ex.category}</td>
                  <td className="py-2 font-medium">{ex.title}</td>
                  <td className="py-2 text-right font-semibold">₹{Number(ex.amount).toFixed(2)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
