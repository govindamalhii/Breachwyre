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
      const res = await axios.post(`${API}/auth/login`, { email, password });
      const { token, user } = res.data;

      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('ss_token', token);
      localStorage.setItem('ss_user', JSON.stringify(user));
      setAuthToken(token);
      setCurrentUser(user);
      toast.success(`Welcome back, ${user.name}!`);
      setPage('dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-7">
          <div className="flex justify-center mb-3 cursor-pointer" onClick={() => setPage('landing')}>
            <BrandMark variant="full" className="h-24 w-auto" />
          </div>
          <h1 className="text-2xl font-semibold text-zinc-950">Sign in to Breachwyre</h1>
          <p className="text-zinc-500 text-sm mt-1">Access your workspace or team dashboard</p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-7">
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 w-full px-3.5 py-2.5 bg-white text-zinc-900 border border-zinc-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm outline-none"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 w-full px-3.5 py-2.5 bg-white text-zinc-900 border border-zinc-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white font-semibold rounded-xl transition-colors text-sm disabled:opacity-60 flex items-center justify-center cursor-pointer"
            >
              {loading ? <Activity className="animate-spin h-4 w-4" /> : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-zinc-500">
            New to Breachwyre?{' '}
            <button onClick={() => setPage('register')} className="text-emerald-700 font-semibold hover:underline cursor-pointer">
              Create an account
            </button>
          </div>
        </div>

        <button
          onClick={() => setPage('landing')}
          className="mt-5 text-sm text-zinc-500 hover:text-zinc-800 mx-auto block cursor-pointer"
        >
          &larr; Back to home
        </button>
      </div>
    </div>
  );
}
