import React, { useState } from 'react';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import { Shield, User, Mail, Lock, Activity, Briefcase, UploadCloud , Globe } from 'lucide-react';
import { API } from '../config';

export default function RegisterPage({ setPage }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(() => {
    const saved = localStorage.getItem('regRole');
    if (saved) {
      localStorage.removeItem('regRole');
      return saved;
    }
    return 'Victim';
  });
  const [expertise, setExpertise] = useState('');
  const [background, setBackground] = useState('');
  const [profilePic, setProfilePic] = useState(null);
  const [country, setCountry] = useState('');
  const [cnicFront, setCnicFront] = useState(null);
  const [cnicBack, setCnicBack] = useState(null);
  const [loading, setLoading] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('password', password);
      formData.append('role', role);

      if (role === 'Expert') {
        if (!expertise) {
          toast.error("Please specify your domain of expertise.");
          setLoading(false);
          return;
        }
        formData.append('expertise', expertise);
        
        if (!cnicFront) {
          toast.error("Experts must upload a valid Cybersecurity Certification.");
          setLoading(false);
          return;
        }
        formData.append('cnic_front', cnicFront);
        if (background) formData.append('background', background);
        if (profilePic) formData.append('profile_pic', profilePic);
      }

      const res = await axios.post(`${API}/auth/register`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success(res.data.message || 'Account created successfully!');
      setTimeout(() => setPage('login'), 2500);
    } catch (err) {
      toast.error(err.response?.data?.detail || err.response?.data?.error || 'Registration failed.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans py-12">
      <Toaster position="top-right" />
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Shield className="h-12 w-12 text-indigo-600 mx-auto mb-3" />
          <h2 className="text-2xl font-bold text-slate-900">Create Account</h2>
          <p className="text-slate-500 text-sm mt-1">Join the Breachwyre Response Network</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <form onSubmit={onSubmit} className="space-y-5">
            
            {/* Role Selection */}
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mb-6">
              <button type="button" onClick={() => setRole('Victim')} className={`flex-1 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors ${role === 'Victim' ? 'bg-indigo-50 border-indigo-600 text-indigo-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Organization</button>
              <button type="button" onClick={() => setRole('Expert')} className={`flex-1 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors ${role === 'Expert' ? 'bg-indigo-50 border-indigo-600 text-indigo-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Professional Expert</button>
              <button type="button" onClick={() => setRole('Intern')} className={`flex-1 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors ${role === 'Intern' ? 'bg-amber-50 border-amber-500 text-amber-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Student / Intern</button>
            </div>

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

            
            {/* Intern Specific Fields */}
            {role === 'Intern' && (
              <div className="space-y-5 pt-4 border-t border-slate-100">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Country of Residence</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input type="text" required value={country} onChange={e => setCountry(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm" placeholder="e.g., United States, UK, Pakistan" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Target Research Domain</label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <select required value={expertise} onChange={e => setExpertise(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm bg-white">
                      <option value="">Select an Internship Track...</option>
                      <option value="Ransomware Analysis">Ransomware Negotiation & Triage</option>
                      <option value="Cloud Security">Cloud Security Posture</option>
                      <option value="Zero-Day Intelligence">Zero-Day Threat Intelligence</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Expert Specific Fields */}
            {role === 'Expert' && (
              <div className="space-y-5 pt-4 border-t border-slate-100">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Primary Domain Expertise</label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <select required value={expertise} onChange={e => setExpertise(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm bg-white">
                      <option value="">Select Specialization...</option>
                      <option value="Malware Analysis">Malware Analysis</option>
                      <option value="Network Security">Network Security</option>
                      <option value="Digital Forensics">Digital Forensics</option>
                      <option value="Cloud Security">Cloud Security</option>
                      <option value="Incident Response">Incident Response</option>
                      <option value="Phishing">Phishing & Social Eng.</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Student ID / Resume</label>
                    <div className="relative border-2 border-dashed border-slate-300 rounded-lg px-3 py-4 hover:bg-slate-50 text-center cursor-pointer transition-colors">
                      <input type="file" required accept=".jpg,.jpeg,.png,.pdf" onChange={e => setCnicFront(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                      <UploadCloud className="h-5 w-5 text-indigo-500 mx-auto mb-1" />
                      <span className="text-xs text-slate-500 font-medium truncate block px-1">
                        {cnicFront ? cnicFront.name : 'Upload Front'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Supporting Document (Optional)</label>
                    <div className="relative border-2 border-dashed border-slate-300 rounded-lg px-3 py-4 hover:bg-slate-50 text-center cursor-pointer transition-colors">
                      <input type="file" required accept=".jpg,.jpeg,.png,.pdf" onChange={e => setCnicBack(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                      <UploadCloud className="h-5 w-5 text-indigo-500 mx-auto mb-1" />
                      <span className="text-xs text-slate-500 font-medium truncate block px-1">
                        {cnicBack ? cnicBack.name : 'Upload Back'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-start mt-4">
              <div className="flex items-center h-5">
                <input id="terms" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="w-4 h-4 border border-slate-300 rounded bg-slate-50 focus:ring-3 focus:ring-indigo-300" required />
              </div>
              <label htmlFor="terms" className="ml-2 text-xs text-slate-500 font-medium">
                I agree to the <button type="button" onClick={() => setPage('legal')} className="text-indigo-600 hover:underline">Terms of Service</button> and <button type="button" onClick={() => setPage('legal')} className="text-indigo-600 hover:underline">Privacy Policy</button>, and I consent to the secure processing of my data.
              </label>
            </div>

            <button type="submit" disabled={loading} className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors text-sm disabled:opacity-60 flex items-center justify-center mt-2">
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



