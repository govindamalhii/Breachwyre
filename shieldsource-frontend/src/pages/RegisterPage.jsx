import React, { useState } from 'react';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import { Shield, User, Mail, Lock, Activity } from 'lucide-react';
import { API } from '../config';

export default function RegisterPage({ setPage }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API}/auth/register`, { name, email, password });
      toast.success('Account created! Please log in.');
      setPage('login');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <Toaster position="top-right" />
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Shield className="h-12 w-12 text-indigo-600 mx-auto mb-3" />
          <h2 className="text-2xl font-bold text-slate-900">Create Your Account</h2>
          <p className="text-slate-500 text-sm mt-1">Register to report security incidents</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type="text" required value={name} onChange={e => setName(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow text-sm" placeholder="Your full name" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow text-sm" placeholder="you@example.com" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow text-sm" placeholder="Min 6 characters" />
              </div>
            </div>
            <div className="bg-indigo-50 border border-indigo-100 rounded-lg px-4 py-3">
              <p className="text-xs text-indigo-700"><strong>Note:</strong> Public registration creates an <strong>Employee (Victim)</strong> account. Expert and Admin accounts are provisioned by the system administrator.</p>
            </div>
            <button type="submit" disabled={loading} className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors text-sm disabled:opacity-60 flex items-center justify-center">
              {loading ? <Activity className="animate-spin h-4 w-4" /> : 'Create Account'}
            </button>
          </form>
          <div className="mt-6 text-center text-sm text-slate-500">
            Already have an account? <span onClick={() => setPage('login')} className="text-indigo-600 font-semibold cursor-pointer hover:underline">Sign in</span>
          </div>
        </div>
        <button onClick={() => setPage('landing')} className="mt-6 text-sm text-slate-400 hover:text-slate-600 mx-auto block transition-colors">&larr; Back to home</button>
      </div>
    </div>
  );
}
