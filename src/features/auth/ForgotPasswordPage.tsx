import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { VnaLogo } from '@/components/VnaLogo';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Failed to send reset email');
      else setMessage(data.message || 'Check your inbox for the reset link.');
    } catch {
      setError('Network error. Ensure backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 px-4">
      <div className="sm:mx-auto sm:w-full sm:max-w-md flex flex-col items-center mb-6">
        <VnaLogo size="lg" />
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md bg-surface border border-border rounded-xl p-6 space-y-4">
        <h1 className="text-lg font-bold">Reset Password</h1>
        <p className="text-xs text-text-muted">Enter your registered email to receive a reset link.</p>
        {error && <div className="p-3 bg-danger-light text-danger text-xs rounded-lg">{error}</div>}
        {message && <div className="p-3 bg-success-light text-success text-xs rounded-lg">{message}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@yourshop.com"
            className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-lg"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
        <div className="text-center text-xs">
          <Link to="/login" className="text-accent hover:underline">Back to Login</Link>
        </div>
      </div>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Could not reset password');
      else setMessage(data.message || 'Password updated. You can now sign in.');
    } catch {
      setError('Network error. Ensure backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 px-4">
      <div className="sm:mx-auto sm:w-full sm:max-w-md flex flex-col items-center mb-6">
        <VnaLogo size="lg" />
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md bg-surface border border-border rounded-xl p-6 space-y-4">
        <h1 className="text-lg font-bold">Set New Password</h1>
        {error && <div className="p-3 bg-danger-light text-danger text-xs rounded-lg">{error}</div>}
        {message && <div className="p-3 bg-success-light text-success text-xs rounded-lg">{message}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 8 characters)"
            className="w-full px-3 h-10 text-sm border border-border rounded-lg bg-surface"
          />
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-semibold rounded-lg disabled:opacity-60"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
        <div className="text-center text-xs">
          <Link to="/login" className="text-accent hover:underline">Go to Login</Link>
        </div>
      </div>
    </div>
  );
};
