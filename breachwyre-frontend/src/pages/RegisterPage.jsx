import React, { useState, useEffect } from 'react';
import { Mail, Lock, User, Activity, Briefcase } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API } from '../config';
import BrandMark from '../components/BrandMark';

export default function RegisterPage({ setPage, setAuthToken, setCurrentUser }) {
  const [role, setRole] = useState('Victim');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [expertise, setExpertise] = useState('Web & API Penetration Testing');
  const [background, setBackground] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const savedRole = localStorage.getItem('regRole');
    if (savedRole === 'Victim' || savedRole === 'Expert') {
      setRole(savedRole);
    }
    localStorage.removeItem('regRole');
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!agreed) {
      toast.error('Please accept the Terms of Service.');
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('password', password);
      formData.append('role', role);

      if (role === 'Expert') {
        formData.append('expertise', expertise);
        if (background) formData.append('background', background);
      }

      const res = await axios.post(`${API}/auth/register`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (role === 'Victim') {
        localStorage.setItem('ss_token', res.data.token);
        localStorage.setItem('ss_user', JSON.stringify(res.data.user));
        axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
        setAuthToken(res.data.token);
        setCurrentUser(res.data.user);
        toast.success(res.data.message || 'Workspace ready!');
        setPage('dashboard');
      } else {
        toast.success(res.data.message || 'Specialist application submitted for Team Lead approval.');
        setPage('login');
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-4 cursor-pointer" onClick={() => setPage('landing')}>
          <BrandMark className="w-11 h-11" />
        </div>
        <h1 className="text-2xl font-semibold text-zinc-950">Create Your Breachwyre Account</h1>
        <p className="mt-1 text-sm text-zinc-500">Request pentesting, report an incident, or join the team</p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-7 px-6 sm:px-8 rounded-2xl border border-zinc-200 shadow-xs">
          <div className="flex bg-zinc-100 p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => setRole('Victim')}
              className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                role === 'Victim' ? 'bg-white text-emerald-700 shadow-xs' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Client / Organization
            </button>
            <button
              type="button"
              onClick={() => setRole('Expert')}
              className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                role === 'Expert' ? 'bg-white text-emerald-700 shadow-xs' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Join Team (Specialist)
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleRegister}>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Full Name or Organization</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10 w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Ali Khan / Acme Studio"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="you@company.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Password (min. 8 characters)</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Create a strong password"
                />
              </div>
            </div>

            {role === 'Expert' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Primary Specialty</label>
                  <div className="relative">
                    <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <select
                      value={expertise}
                      onChange={(e) => setExpertise(e.target.value)}
                      className="pl-10 w-full px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                    >
                      <option>Web &amp; API Penetration Testing</option>
                      <option>Incident Response &amp; Malware Triage</option>
                      <option>Network &amp; Server Hardening</option>
                      <option>Cyber Awareness &amp; Phishing Defense</option>
                      <option>Cloud &amp; Identity Security</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Short Background</label>
                  <textarea
                    value={background}
                    onChange={(e) => setBackground(e.target.value)}
                    placeholder="Briefly describe your security experience..."
                    className="w-full p-3 border border-zinc-300 rounded-xl text-sm h-20"
                  />
                </div>
              </>
            )}

            <label className="flex items-start gap-2 text-xs text-zinc-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded border-zinc-300 text-emerald-600"
              />
              <span>
                I agree to the{' '}
                <button type="button" onClick={() => setPage('legal')} className="text-emerald-700 underline">
                  Privacy Policy &amp; Terms
                </button>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white font-semibold rounded-xl transition-colors text-sm flex items-center justify-center cursor-pointer"
            >
              {loading ? <Activity className="animate-spin h-4 w-4" /> : role === 'Victim' ? 'Create Workspace' : 'Submit Team Application'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-zinc-500">
            Already have an account?{' '}
            <button onClick={() => setPage('login')} className="text-emerald-700 font-semibold hover:underline cursor-pointer">
              Sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
