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
      toast.error('Please accept the Scope, Privacy & Terms.');
      return;
    }
    if (name.trim().length < 2) {
      toast.error('Full name must be at least 2 characters.');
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
        email: email.trim().toLowerCase(),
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
        toast.success(res.data.message || 'Workspace ready.');
        setPage('dashboard');
      } else {
        toast.success(res.data.message || 'Application submitted for administrator approval.');
        setPage('login');
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F4] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="mb-5 cursor-pointer w-fit" onClick={() => setPage('landing')}>
          <BrandMark className="w-8 h-8" tone="dark" showWordmark />
        </div>
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">ACCOUNT PROVISIONING</p>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111315]">Create Account</h1>
        <p className="mt-1 text-xs text-[#555B66]">
          Self-registration issues Requester accounts immediately; Responder accounts require administrator approval.
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-6 px-6 sm:px-7 rounded-sm border border-[#DCDCD4]">
          <div className="grid grid-cols-2 border border-[#DCDCD4] bg-[#F6F6F4] p-1 rounded-sm mb-6">
            <button
              type="button"
              onClick={() => setRole('requester')}
              className={`py-2 text-xs font-medium rounded-xs transition-all cursor-pointer ${
                role === 'requester' ? 'bg-[#111315] text-[#F6F6F4]' : 'text-[#555B66] hover:text-[#111315]'
              }`}
            >
              Requester
            </button>
            <button
              type="button"
              onClick={() => setRole('responder')}
              className={`py-2 text-xs font-medium rounded-xs transition-all cursor-pointer ${
                role === 'responder' ? 'bg-[#111315] text-[#F6F6F4]' : 'text-[#555B66] hover:text-[#111315]'
              }`}
            >
              Responder
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleRegister}>
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                Full Name or Organization
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#747A86]" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-9 w-full px-3 py-2 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm text-sm focus:border-[#111315] focus:bg-white outline-none"
                  placeholder="Your name or lab group"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#747A86]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 w-full px-3 py-2 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm text-sm focus:border-[#111315] focus:bg-white outline-none"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                Password (min. 8 characters)
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#747A86]" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 w-full px-3 py-2 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm text-sm focus:border-[#111315] focus:bg-white outline-none"
                  placeholder="At least 8 characters"
                />
              </div>
            </div>

            {role === 'responder' && (
              <>
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                    Primary Focus
                  </label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#747A86]" />
                    <select
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                      className="pl-9 w-full px-3 py-2 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm text-sm focus:border-[#111315] focus:bg-white outline-none"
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
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                    Background Note
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Briefly describe your security focus..."
                    className="w-full p-3 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm text-sm h-20 focus:border-[#111315] focus:bg-white outline-none"
                  />
                </div>
              </>
            )}

            <label className="flex items-start gap-2 text-xs text-[#555B66] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded-xs border-[#DCDCD4] accent-[#111315]"
              />
              <span>
                I acknowledge the Academic / Demo Scope and{' '}
                <button type="button" onClick={() => setPage('legal')} className="text-[#111315] underline cursor-pointer">
                  Scope, Privacy &amp; Terms
                </button>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] font-medium rounded-sm transition-colors text-xs flex items-center justify-center cursor-pointer"
            >
              {loading ? (
                <Activity className="animate-spin h-4 w-4" />
              ) : role === 'requester' ? (
                'Create Requester Account'
              ) : (
                'Submit Responder Application'
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#EFEFE9] flex items-center justify-between text-xs text-[#555B66]">
            <span>Already registered?</span>
            <button onClick={() => setPage('login')} className="text-[#111315] font-semibold hover:underline cursor-pointer">
              Sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
