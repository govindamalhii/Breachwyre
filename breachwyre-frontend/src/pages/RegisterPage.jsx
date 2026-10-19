import React, { useState, useEffect } from 'react';
import { Mail, Lock, User, Briefcase, Activity, Shield, Building, GraduationCap, UploadCloud, Globe } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API } from '../config';

export default function RegisterPage({ setPage, setAuthToken, setCurrentUser }) {
  const [role, setRole] = useState('Victim');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Extra fields
  const [expertise, setExpertise] = useState('');
  const [country, setCountry] = useState('');
  const [background, setBackground] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  // Files
  const [cnicFront, setCnicFront] = useState(null);
  const [cnicBack, setCnicBack] = useState(null);
  const [profilePic, setProfilePic] = useState(null);
  
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [otp, setOtp] = useState('');

  useEffect(() => {
    const savedRole = localStorage.getItem('regRole');
    if (savedRole) {
      setRole(savedRole);
      localStorage.removeItem('regRole');
    }
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!agreed) {
      toast.error('You must agree to the Terms of Service.');
      return;
    }
    setLoading(true);
    try {
      const botTrap = document.getElementById('bot_trap');
      if (botTrap && botTrap.value !== '') {
        toast.error('Spam detected.');
        setLoading(false);
        return;
      }
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('password', password);
      formData.append('role', role);

      if (role !== 'Victim') {
        formData.append('expertise', expertise);
        if (country) formData.append('country', country);
        if (background) formData.append('background', background);
        if (portfolioUrl) formData.append('portfolio_url', portfolioUrl);
        if (cnicFront) formData.append('cnic_front', cnicFront);
        if (cnicBack) formData.append('cnic_back', cnicBack);
        if (profilePic) formData.append('profile_pic', profilePic);
      }

      const res = await axios.post(`${API}/auth/register`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      // Bypass OTP entirely as requested
      localStorage.setItem('ss_token', res.data.token);
      localStorage.setItem('ss_user', JSON.stringify(res.data.user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      setAuthToken(res.data.token);
      setCurrentUser(res.data.user);
      toast.success(res.data.message || 'Registration successful!');
      setPage('dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/verify-email`, { email: registeredEmail, otp });
      localStorage.setItem('ss_token', res.data.token);
      localStorage.setItem('ss_user', JSON.stringify(res.data.user));
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      toast.success('Email verified successfully!');
      setPage('dashboard');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md animate-fade-in-up">
        <div className="flex justify-center mb-6">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg transform rotate-3">
            <Shield className="w-8 h-8 text-white -rotate-3" />
          </div>
        </div>
        <h2 className="text-center text-3xl font-extrabold text-slate-900 tracking-tight">Create Account</h2>
        <p className="mt-2 text-center text-sm text-slate-500 font-medium">Join the Breachwyre Response Network</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md animate-fade-in-up" style={{ animationDelay: '100ms' }}>
        <div className="bg-white py-8 px-4 shadow-xl shadow-slate-200/50 sm:rounded-2xl sm:px-10 border border-slate-100">
          
          {step === 2 ? (
            <div className="text-center animate-fade-in-up">
              <Mail className="w-16 h-16 text-indigo-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Check your inbox</h3>
              <p className="text-sm text-slate-500 mb-8">We've sent a 6-digit secure verification code to <strong>{registeredEmail}</strong>.</p>
              <form onSubmit={handleVerifyEmail} className="space-y-6">
                <div>
                  <input type="text" required maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} className="w-full text-center tracking-[0.5em] text-3xl font-bold px-4 py-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow bg-slate-50" placeholder="••••••" />
                </div>
                <button type="submit" disabled={loading} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-colors flex items-center justify-center">
                  {loading ? <Activity className="animate-spin h-5 w-5" /> : 'Verify & Continue'}
                </button>
              </form>
            </div>
          ) : (
            <>
              <div className="flex bg-slate-100 p-1 rounded-xl mb-8">
            <button onClick={() => setRole('Victim')} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${role === 'Victim' ? 'bg-white text-indigo-700 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}>Organization</button>
            <button onClick={() => setRole('Expert')} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${role === 'Expert' ? 'bg-white text-indigo-700 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}>Professional Expert</button>
            <button onClick={() => setRole('Intern')} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${role === 'Intern' ? 'bg-white text-indigo-700 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}>Student / Intern</button>
          </div>

          <form className="space-y-5" onSubmit={handleRegister}>
              <input type="text" id="bot_trap" style={{ display: 'none' }} tabIndex="-1" autoComplete="off" />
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
                <input type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow text-sm" placeholder="Min 8 characters" />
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
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Student ID / Enrolment</label>
                    <div className="relative border-2 border-dashed border-slate-300 rounded-lg px-3 py-4 hover:bg-slate-50 text-center cursor-pointer transition-colors">
                      <input type="file" required accept=".jpg,.jpeg,.png,.pdf" onChange={e => setCnicFront(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                      <UploadCloud className="h-5 w-5 text-indigo-500 mx-auto mb-1" />
                      <span className="text-xs text-slate-500 font-medium truncate block px-1">
                        {cnicFront ? cnicFront.name : 'Upload ID'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Academic Transcript (Optional)</label>
                    <div className="relative border-2 border-dashed border-slate-300 rounded-lg px-3 py-4 hover:bg-slate-50 text-center cursor-pointer transition-colors">
                      <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={e => setCnicBack(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                      <UploadCloud className="h-5 w-5 text-indigo-500 mx-auto mb-1" />
                      <span className="text-xs text-slate-500 font-medium truncate block px-1">
                        {cnicBack ? cnicBack.name : 'Upload Transcript'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Expert Specific Fields */}
            {role === 'Expert' && (
              <div className="space-y-5 pt-4 border-t border-slate-100">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Country of Residence</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input type="text" required value={country} onChange={e => setCountry(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm" placeholder="e.g., United States, UK, Pakistan" />
                  </div>
                </div>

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
                      <option value="Cryptography">Cryptography</option>
                      <option value="Penetration Testing">Penetration Testing</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Bug Bounty / Portfolio URL (Optional)</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input type="url" value={portfolioUrl} onChange={e => setPortfolioUrl(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm" placeholder="https://hackerone.com/username" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Professional Background</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <select required value={background} onChange={e => setBackground(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm bg-white">
                      <option value="">Select your status...</option>
                      <option value="Corporate Professional">Corporate Professional</option>
                      <option value="Independent Security Researcher">Independent Security Researcher</option>
                      <option value="Security Hobbyist">Security Hobbyist</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Cyber Certification (e.g. CISSP)</label>
                    <div className="relative border-2 border-dashed border-slate-300 rounded-lg px-3 py-4 hover:bg-slate-50 text-center cursor-pointer transition-colors">
                      <input type="file" required accept=".jpg,.jpeg,.png,.pdf" onChange={e => setCnicFront(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                      <UploadCloud className="h-5 w-5 text-indigo-500 mx-auto mb-1" />
                      <span className="text-xs text-slate-500 font-medium truncate block px-1">
                        {cnicFront ? cnicFront.name : 'Upload Cert'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Professional Resume (Optional)</label>
                    <div className="relative border-2 border-dashed border-slate-300 rounded-lg px-3 py-4 hover:bg-slate-50 text-center cursor-pointer transition-colors">
                      <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={e => setCnicBack(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                      <UploadCloud className="h-5 w-5 text-indigo-500 mx-auto mb-1" />
                      <span className="text-xs text-slate-500 font-medium truncate block px-1">
                        {cnicBack ? cnicBack.name : 'Upload Resume'}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Profile Picture / Avatar (Optional)</label>
                  <div className="relative border-2 border-dashed border-slate-300 rounded-lg px-3 py-4 hover:bg-slate-50 text-center cursor-pointer transition-colors">
                    <input type="file" accept=".jpg,.jpeg,.png" onChange={e => setProfilePic(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                    <UploadCloud className="h-5 w-5 text-indigo-500 mx-auto mb-1" />
                    <span className="text-xs text-slate-500 font-medium truncate block px-1">
                      {profilePic ? profilePic.name : 'Upload Profile Picture'}
                    </span>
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
            </>
          )}
        </div>
        <button onClick={() => setPage('landing')} className="mt-6 text-sm text-slate-400 hover:text-slate-600 mx-auto block transition-colors">&larr; Back to home</button>
      </div>
    </div>
  );
}
