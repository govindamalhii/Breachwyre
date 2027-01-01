import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { Mail, Lock, Activity } from 'lucide-react';
import { API } from '../config';
import BrandMark from '../components/BrandMark';

export default function LoginPage({ setAuthToken, setCurrentUser, setPage }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(
        `${API}/auth/login`,
        { email: email.trim().toLowerCase(), password },
        { timeout: 45000 }
      );
      const { token, user } = res.data;

      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('ss_token', token);
      localStorage.setItem('ss_user', JSON.stringify(user));
      setAuthToken(token);
      setCurrentUser(user);
      toast.success(`Signed in as ${user.name}.`);
      setPage('dashboard');
    } catch (err) {
      if (!err.response) {
        toast.error('Backend server unreachable or waking up. Please try again in a few seconds.');
      } else {
        toast.error(err.response?.data?.detail || err.response?.data?.error?.message || 'Invalid email or password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F4] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <div className="mb-5 cursor-pointer w-fit" onClick={() => setPage('landing')}>
            <BrandMark className="h-8 w-8" tone="dark" showWordmark />
          </div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">AUTHENTICATION</p>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111315]">Sign in to BreachWyre</h1>
          <p className="text-[#555B66] text-xs mt-1">Access requester, responder, auditor, or admin workspaces.</p>
        </div>

        <div className="bg-white rounded-sm border border-[#DCDCD4] p-6 sm:p-7">
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block font-mono text-[11px] font-medium uppercase tracking-wider text-[#555B66] mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#747A86]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 w-full px-3 py-2 bg-[#F6F6F4] text-[#111315] border border-[#DCDCD4] rounded-sm focus:border-[#111315] focus:bg-white text-sm outline-none"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] font-medium uppercase tracking-wider text-[#555B66] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#747A86]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 w-full px-3 py-2 bg-[#F6F6F4] text-[#111315] border border-[#DCDCD4] rounded-sm focus:border-[#111315] focus:bg-white text-sm outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] font-medium rounded-sm transition-colors text-xs disabled:opacity-60 flex items-center justify-center cursor-pointer"
            >
              {loading ? <Activity className="animate-spin h-4 w-4" /> : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#EFEFE9] flex items-center justify-between text-xs text-[#555B66]">
            <span>No account yet?</span>
            <button onClick={() => setPage('register')} className="text-[#111315] font-semibold hover:underline cursor-pointer">
              Register account
            </button>
          </div>
        </div>

        <button
          onClick={() => setPage('landing')}
          className="mt-5 font-mono text-xs text-[#555B66] hover:text-[#111315] block cursor-pointer"
        >
          &larr; Return to overview
        </button>
      </div>
    </div>
  );
}
