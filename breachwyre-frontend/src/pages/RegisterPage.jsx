import React, { useState } from 'react';
import { Mail, Lock, User, Activity, Briefcase } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API } from '../config';
import BrandMark from '../components/BrandMark';

export default function RegisterPage({ setPage, setAuthToken, setCurrentUser }) {
  const [role, setRole] = useState('requester');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [specialty, setSpecialty] = useState('Web & API Penetration Testing');
  const [bio, setBio] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!agreed) {
      toast.error('Please accept the Privacy Policy & Terms.');
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        specialty: role === 'responder' ? specialty : undefined,
        bio: role === 'responder' && bio.trim() ? bio.trim() : undefined,
      };

      const res = await axios.post(`${API}/auth/register`, payload);

      if (role === 'requester' && res.data.token) {
        localStorage.setItem('ss_token', res.data.token);
        localStorage.setItem('ss_user', JSON.stringify(res.data.user));
        axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
        setAuthToken(res.data.token);
        setCurrentUser(res.data.user);
        toast.success(res.data.message || 'Workspace ready!');
        setPage('dashboard');
      } else {
        toast.success(res.data.message || 'Application submitted for Team Lead approval.');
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
          <BrandMark variant="full" className="h-24 w-auto" />
        </div>
        <h1 className="text-2xl font-semibold text-zinc-950">Create Your Account</h1>
        <p className="mt-1 text-sm text-zinc-500">Request pentesting, report an incident, or join the team</p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-7 px-6 sm:px-8 rounded-2xl border border-zinc-200">
          <div className="flex bg-zinc-100 p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => setRole('requester')}
              className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                role === 'requester' ? 'bg-white text-emerald-700 shadow-xs' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Requester / Organization
            </button>
            <button
              type="button"
              onClick={() => setRole('responder')}
              className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                role === 'responder' ? 'bg-white text-emerald-700 shadow-xs' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Team Responder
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
                  placeholder="Your name or organization"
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
                  placeholder="you@example.com"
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

            {role === 'responder' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Primary Specialty</label>
                  <div className="relative">
                    <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <select
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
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
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Short Bio</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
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
              {loading ? <Activity className="animate-spin h-4 w-4" /> : role === 'requester' ? 'Create Account' : 'Submit Team Application'}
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
