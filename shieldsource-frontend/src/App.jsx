import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  Shield, ShieldCheck, ShieldAlert, Activity, Clock, Key, AlertTriangle,
  CheckCircle, UploadCloud, User, Lock, Mail, LogOut, ChevronRight,
  FileText, BarChart3, Users, Eye, Zap, Database, Fingerprint,
  ArrowRight, Check, X, RefreshCw
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

const API = 'http://localhost:3000/api';

// ============================================================
//  MAIN APP
// ============================================================

function App() {
  const [authToken, setAuthToken] = useState(() => {
    const token = localStorage.getItem('ss_token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    return token;
  });
  const [currentUser, setCurrentUser] = useState(JSON.parse(localStorage.getItem('ss_user') || 'null'));
  const [page, setPage] = useState(localStorage.getItem('ss_token') ? 'dashboard' : 'landing');

  useEffect(() => {
    if (authToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [authToken]);

  // Auto-logout if backend rejects the token (skip auth endpoints)
  useEffect(() => {
    let loggedOut = false;
    const interceptor = axios.interceptors.response.use(
      (res) => res,
      (err) => {
        const url = err.config?.url || '';
        const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register');
        if (!isAuthRoute && !loggedOut && err.response && (err.response.status === 401 || err.response.status === 403)) {
          loggedOut = true;
          localStorage.removeItem('ss_token');
          localStorage.removeItem('ss_user');
          setAuthToken(null);
          setCurrentUser(null);
          setPage('login');
          toast.error('Session expired. Please log in again.');
        }
        return Promise.reject(err);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('ss_token');
    localStorage.removeItem('ss_user');
    setAuthToken(null);
    setCurrentUser(null);
    setPage('landing');
    toast.success('Logged out successfully.');
  };

  // Unauthenticated views
  if (!authToken) {
    if (page === 'login') return <LoginPage setAuthToken={setAuthToken} setCurrentUser={setCurrentUser} setPage={setPage} />;
    if (page === 'register') return <RegisterPage setPage={setPage} />;
    return <LandingPage setPage={setPage} />;
  }

  // Authenticated views
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">
      <Toaster position="top-right" toastOptions={{ style: { fontFamily: 'Inter, sans-serif' } }} />
      <Navbar user={currentUser} onLogout={handleLogout} />
      <main className="flex-1 max-w-7xl mx-auto w-full py-8 px-4 sm:px-6 lg:px-8">
        {currentUser?.role === 'Victim' && <VictimDashboard user={currentUser} />}
        {currentUser?.role === 'Expert' && <ExpertDashboard user={currentUser} />}
        {currentUser?.role === 'Admin' && <AdminDashboard user={currentUser} />}
      </main>
    </div>
  );
}

// ============================================================
//  LANDING PAGE
// ============================================================

function LandingPage({ setPage }) {
  return (
    <div className="min-h-screen bg-slate-900 font-sans text-white">
      <Toaster position="top-right" />

      {/* Navbar */}
      <nav className="border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between h-16 items-center">
          <div className="flex items-center">
            <Shield className="h-8 w-8 text-indigo-400 mr-2" />
            <span className="text-xl font-bold tracking-tight">ShieldSource</span>
          </div>
          <div className="flex items-center space-x-3">
            <button onClick={() => setPage('login')} className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors">Log In</button>
            <button onClick={() => setPage('register')} className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors">Report an Incident</button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-6">
          <Zap className="w-3 h-3 mr-1.5" /> AI-Powered Incident Response
        </div>
        <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          Cyber Incident Response<br />
          <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">Made Intelligent</span>
        </h1>
        <p className="mt-6 text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          ShieldSource is an AI-assisted platform that helps resource-constrained organizations detect, classify, and respond to cyber threats — with end-to-end encryption and forensic-grade evidence integrity.
        </p>
        <div className="mt-10 flex justify-center space-x-4">
          <button onClick={() => setPage('register')} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-indigo-500/20 flex items-center">
            Report an Incident <ArrowRight className="w-4 h-4 ml-2" />
          </button>
          <button onClick={() => setPage('login')} className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl border border-slate-700 transition-all flex items-center">
            Staff Login <ChevronRight className="w-4 h-4 ml-2" />
          </button>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: Fingerprint, color: 'text-cyan-400', bg: 'bg-cyan-400/10', title: 'SHA-256 Evidence Hashing', desc: 'Every piece of uploaded evidence is immediately fingerprinted with SHA-256 to guarantee tamper-proof integrity throughout the investigation.' },
            { icon: Database, color: 'text-indigo-400', bg: 'bg-indigo-400/10', title: 'AES-256 Encryption at Rest', desc: 'All evidence is encrypted using AES-256-CBC with a permanent master key before it ever touches the database. Only authorized admins can decrypt.' },
            { icon: Zap, color: 'text-amber-400', bg: 'bg-amber-400/10', title: 'AI Triage Engine', desc: 'Our TF-IDF + LinearSVC classification engine automatically categorizes incidents (Phishing, Malware, Unauthorized Access) and assigns severity scores.' },
          ].map((f, i) => (
            <div key={i} className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-8 hover:border-slate-600 transition-colors">
              <div className={`w-12 h-12 rounded-xl ${f.bg} flex items-center justify-center mb-5`}>
                <f.icon className={`w-6 h-6 ${f.color}`} />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-800 bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <h2 className="text-3xl font-bold text-center mb-4">How It Works</h2>
          <p className="text-slate-400 text-center mb-16 max-w-xl mx-auto">Aligned with NIST SP 800-61 Incident Handling Guide</p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: '01', title: 'Report', desc: 'Victim submits incident description and uploads digital evidence through the secure portal.' },
              { step: '02', title: 'Secure', desc: 'Evidence is SHA-256 hashed for integrity, then AES-256 encrypted before database storage.' },
              { step: '03', title: 'Classify', desc: 'AI Triage Engine categorizes the threat and assigns a severity score (1–10).' },
              { step: '04', title: 'Respond', desc: 'Incident is auto-routed to the least-loaded security expert for investigation.' },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <div className="text-4xl font-black text-indigo-500/20 mb-3">{s.step}</div>
                <h3 className="text-lg font-bold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-slate-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-slate-500">
          <p>ShieldSource — Final Year Project (FYP-1) | Institute of Mathematics & Computer Science</p>
          <p className="mt-1">University of Sindh, Jamshoro | Supervised by Ms. Afia Bhutto</p>
        </div>
      </footer>
    </div>
  );
}

// ============================================================
//  AUTH PAGES
// ============================================================

function LoginPage({ setAuthToken, setCurrentUser, setPage }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API}/auth/login`, { email, password });
      const token = res.data.token;
      const user = res.data.user;
      // Set header IMMEDIATELY so dashboard calls have the token ready
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('ss_token', token);
      localStorage.setItem('ss_user', JSON.stringify(user));
      setAuthToken(token);
      setCurrentUser(user);
      toast.success(`Welcome back, ${user.name}!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <Toaster position="top-right" />
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Shield className="h-12 w-12 text-indigo-600 mx-auto mb-3" />
          <h2 className="text-2xl font-bold text-slate-900">Welcome Back</h2>
          <p className="text-slate-500 text-sm mt-1">Sign in to your ShieldSource account</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <form onSubmit={onSubmit} className="space-y-5">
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
                <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow text-sm" placeholder="••••••••" />
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-colors text-sm disabled:opacity-60 flex items-center justify-center">
              {loading ? <Activity className="animate-spin h-4 w-4" /> : 'Sign In'}
            </button>
          </form>
          <div className="mt-6 text-center text-sm text-slate-500">
            Need to report an incident? <span onClick={() => setPage('register')} className="text-indigo-600 font-semibold cursor-pointer hover:underline">Create an account</span>
          </div>
        </div>
        <button onClick={() => setPage('landing')} className="mt-6 text-sm text-slate-400 hover:text-slate-600 mx-auto block transition-colors">&larr; Back to home</button>
      </div>
    </div>
  );
}

function RegisterPage({ setPage }) {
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

// ============================================================
//  NAVBAR
// ============================================================

function Navbar({ user, onLogout }) {
  const roleColors = {
    Victim: 'bg-indigo-50 text-indigo-700',
    Expert: 'bg-amber-50 text-amber-700',
    Admin: 'bg-red-50 text-red-700',
  };
  const roleLabels = { Victim: 'Employee', Expert: 'Security Expert', Admin: 'System Admin' };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Shield className="h-7 w-7 text-indigo-600 mr-2" />
            <span className="text-lg font-bold tracking-tight text-slate-900">ShieldSource</span>
          </div>
          <div className="flex items-center space-x-3">
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${roleColors[user?.role]}`}>
              {roleLabels[user?.role]}
            </span>
            <span className="text-sm text-slate-600 font-medium hidden sm:block">{user?.name}</span>
            <button onClick={onLogout} className="flex items-center px-3 py-1.5 text-sm text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
              <LogOut className="w-4 h-4 mr-1" /> Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

// ============================================================
//  VICTIM DASHBOARD
// ============================================================

function VictimDashboard({ user }) {
  const [tab, setTab] = useState('report'); // 'report' | 'my-reports'
  const [description, setDescription] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [myIncidents, setMyIncidents] = useState([]);
  const fileRef = useRef(null);

  const fetchMyIncidents = async () => {
    try {
      const res = await axios.get(`${API}/my-incidents`);
      setMyIncidents(res.data);
    } catch { toast.error('Failed to load your reports.'); }
  };

  useEffect(() => { if (tab === 'my-reports') fetchMyIncidents(); }, [tab]);

  const handleFile = (file) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => setEvidenceText(e.target.result);
    reader.readAsDataURL(file);
  };

  const submitIncident = async (e) => {
    e.preventDefault();
    if (!evidenceText) return toast.error('Please upload evidence.');
    setIsLoading(true);
    const t = toast.loading('Securing incident...');
    try {
      const res = await axios.post(`${API}/incident`, { description, fileName: fileName || 'evidence.txt', evidenceContent: evidenceText });
      toast.success(`Incident #${res.data.incident_id} filed! Category: ${res.data.category} | Assigned to: ${res.data.assigned_to}`, { id: t, duration: 5000 });
      setDescription(''); setEvidenceText(''); setFileName('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Submission failed.', { id: t });
    }
    setIsLoading(false);
  };

  const statusBadge = (s) => {
    if (s === 'Resolved') return 'bg-green-100 text-green-700';
    if (s === 'In Progress') return 'bg-yellow-100 text-yellow-700';
    return 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user.name}</h1>
          <p className="text-slate-500 text-sm mt-1">Report incidents or track your submissions</p>
        </div>
        <div className="flex bg-slate-100 rounded-lg p-1">
          <button onClick={() => setTab('report')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${tab === 'report' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>New Report</button>
          <button onClick={() => setTab('my-reports')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${tab === 'my-reports' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>My Reports</button>
        </div>
      </div>

      {tab === 'report' && (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
            <form onSubmit={submitIncident} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">What happened?</label>
                <textarea rows={4} className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none text-sm" placeholder="Describe the security incident in detail..." value={description} onChange={e => setDescription(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Attach Evidence</label>
                <div className={`flex justify-center px-6 py-8 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
                  onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={e => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
                  onClick={() => fileRef.current?.click()}>
                  <div className="text-center">
                    {fileName ? <CheckCircle className="mx-auto h-10 w-10 text-green-500 mb-2" /> : <UploadCloud className="mx-auto h-10 w-10 text-slate-400 mb-2" />}
                    {fileName
                      ? <p className="text-sm font-medium text-indigo-600">{fileName}</p>
                      : <p className="text-sm text-slate-500"><span className="font-medium text-indigo-600">Upload a file</span> or drag and drop</p>}
                    <p className="text-xs text-slate-400 mt-1">Screenshots, emails, logs — up to 10MB</p>
                    <input ref={fileRef} type="file" className="hidden" onChange={e => { if (e.target.files[0]) handleFile(e.target.files[0]); }} />
                  </div>
                </div>
              </div>
              <button type="submit" disabled={isLoading} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center text-sm">
                {isLoading ? <Activity className="animate-spin h-5 w-5 mr-2" /> : <ShieldCheck className="h-5 w-5 mr-2" />} Submit Securely
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'my-reports' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <h2 className="font-semibold text-slate-800 flex items-center"><FileText className="w-5 h-5 mr-2 text-indigo-500" /> My Submitted Reports</h2>
            <button onClick={fetchMyIncidents} className="text-sm text-slate-500 hover:text-indigo-600 flex items-center transition-colors"><RefreshCw className="w-3 h-3 mr-1" /> Refresh</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50 uppercase border-b">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Severity</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Assigned To</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myIncidents.map(inc => (
                  <tr key={inc.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium">#{inc.id}</td>
                    <td className="px-6 py-4 text-slate-600 max-w-xs truncate">{inc.description}</td>
                    <td className="px-6 py-4"><span className="px-2 py-1 rounded text-xs font-medium bg-slate-100">{inc.category}</span></td>
                    <td className="px-6 py-4"><SeverityBadge severity={inc.severity} /></td>
                    <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusBadge(inc.status)}`}>{inc.status}</span></td>
                    <td className="px-6 py-4 text-slate-500">{inc.assignedExpert?.name || 'Pending'}</td>
                  </tr>
                ))}
                {myIncidents.length === 0 && <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400">You haven't submitted any reports yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
//  EXPERT DASHBOARD
// ============================================================

function ExpertDashboard({ user }) {
  const [incidents, setIncidents] = useState([]);

  const fetchQueue = async () => {
    try {
      const res = await axios.get(`${API}/expert/incidents`);
      setIncidents(res.data);
    } catch { toast.error('Failed to load queue.'); }
  };

  useEffect(() => { fetchQueue(); }, []);

  const updateStatus = async (id, newStatus) => {
    try {
      await axios.put(`${API}/incident/${id}/status`, { status: newStatus });
      toast.success(`Incident #${id} marked as "${newStatus}"`);
      fetchQueue();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update.');
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Triage Queue</h1>
          <p className="text-slate-500 text-sm mt-1">Incidents assigned to you, sorted by severity</p>
        </div>
        <button onClick={fetchQueue} className="flex items-center px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm transition-colors">
          <RefreshCw className="w-4 h-4 mr-2" /> Refresh
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {incidents.map(inc => (
          <div key={inc.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col hover:shadow-md hover:border-indigo-200 transition-all">
            <div className="flex justify-between items-start mb-3">
              <SeverityBadge severity={inc.severity} />
              <span className="text-xs text-slate-400 font-mono">#{inc.id}</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">{inc.category}</h3>
            <p className="text-sm text-slate-600 line-clamp-3 mb-2 flex-grow">{inc.description}</p>
            {inc.reporter && <p className="text-xs text-slate-400 mb-2">Reported by: {inc.reporter.name} ({inc.reporter.email})</p>}
            
            {/* Evidence Details */}
            <div className="mb-4">
              <EvidenceViewer evidenceList={inc.evidence} />
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-medium text-slate-500 mb-2">Status: <span className="font-semibold text-slate-700">{inc.status}</span></p>
              <div className="flex space-x-2">
                {inc.status === 'Open' && (
                  <button onClick={() => updateStatus(inc.id, 'In Progress')} className="flex-1 py-1.5 text-xs font-semibold bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg hover:bg-yellow-100 transition-colors">
                    Start Investigation
                  </button>
                )}
                {inc.status === 'In Progress' && (
                  <button onClick={() => updateStatus(inc.id, 'Resolved')} className="flex-1 py-1.5 text-xs font-semibold bg-green-50 text-green-700 border border-green-200 rounded-lg hover:bg-green-100 transition-colors">
                    Mark Resolved
                  </button>
                )}
                {inc.status === 'Resolved' && (
                  <span className="flex-1 py-1.5 text-xs font-semibold text-green-600 text-center flex items-center justify-center"><Check className="w-3 h-3 mr-1" /> Resolved</span>
                )}
              </div>
            </div>
          </div>
        ))}
        {incidents.length === 0 && (
          <div className="col-span-full py-16 text-center bg-white rounded-2xl border border-dashed border-slate-300">
            <CheckCircle className="mx-auto h-12 w-12 text-slate-300 mb-4" />
            <p className="text-lg font-medium text-slate-600">All clear!</p>
            <p className="text-sm text-slate-400 mt-1">No incidents are currently assigned to you.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
//  ADMIN DASHBOARD
// ============================================================

function AdminDashboard({ user }) {
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeView, setActiveView] = useState('overview'); // 'overview' | 'incidents' | 'audit'

  const fetchAll = async () => {
    try { const r = await axios.get(`${API}/admin/stats`); setStats(r.data); } 
    catch (e) { console.error('Stats error:', e); }

    try { const r = await axios.get(`${API}/incidents`); setIncidents(r.data); } 
    catch (e) { console.error('Incidents error:', e); toast.error('Failed to load incidents: ' + (e.response?.data?.error || e.message)); }

    try { const r = await axios.get(`${API}/auditlogs`); setAuditLogs(r.data); } 
    catch (e) { console.error('Audit logs error:', e); }
  };

  useEffect(() => { fetchAll(); }, []);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Control Center</h1>
          <p className="text-slate-500 text-sm mt-1">Full system oversight, cryptographic verification, and audit trail</p>
        </div>
        <button onClick={fetchAll} className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 shadow-sm transition-colors">
          <RefreshCw className="w-4 h-4 mr-2" /> Sync All
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Incidents', value: stats.totalIncidents, icon: ShieldAlert, color: 'text-indigo-600', bg: 'bg-indigo-50' },
            { label: 'Open', value: stats.openIncidents, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Resolved', value: stats.resolvedIncidents, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Registered Users', value: stats.totalUsers, icon: Users, color: 'text-slate-600', bg: 'bg-slate-100' },
          ].map((s, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-slate-500">{s.label}</span>
                <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center`}><s.icon className={`w-4 h-4 ${s.color}`} /></div>
              </div>
              <p className="text-3xl font-bold text-slate-900">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex bg-slate-100 rounded-lg p-1 w-fit">
        <button onClick={() => setActiveView('incidents')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeView === 'incidents' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>All Incidents</button>
        <button onClick={() => setActiveView('audit')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeView === 'audit' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>Audit Logs</button>
      </div>

      {/* Incidents Table */}
      {activeView === 'incidents' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-semibold text-slate-800 flex items-center"><Key className="w-5 h-5 mr-2 text-indigo-500" /> All Incidents — Evidence Vault</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {incidents.map(inc => (
              <div key={inc.id} className="p-6 hover:bg-slate-50/50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-bold text-slate-900">#{inc.id}</span>
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">{inc.category}</span>
                    <SeverityBadge severity={inc.severity} />
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${inc.status === 'Resolved' ? 'bg-green-100 text-green-700' : inc.status === 'In Progress' ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-600'}`}>{inc.status}</span>
                  </div>
                  <span className="text-xs text-slate-400">{new Date(inc.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-slate-600 mb-2">{inc.description}</p>
                <div className="flex items-center space-x-6 text-xs text-slate-500 mb-3">
                  <span><strong>Reporter:</strong> {inc.reporter_name}</span>
                  <span><strong>Assigned To:</strong> {inc.expert_name}</span>
                </div>
                <EvidenceViewer evidenceList={inc.evidence} />
              </div>
            ))}
            {incidents.length === 0 && <div className="px-6 py-12 text-center text-slate-400">No incidents recorded.</div>}
          </div>
        </div>
      )}

      {/* Audit Logs */}
      {activeView === 'audit' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-semibold text-slate-800 flex items-center"><Eye className="w-5 h-5 mr-2 text-amber-500" /> NIST SP 800-61 Audit Trail</h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
            {auditLogs.map(log => (
              <div key={log.id} className="px-6 py-4 flex items-start space-x-4 hover:bg-slate-50 transition-colors">
                <div className="bg-slate-100 p-2 rounded-full mt-0.5 shrink-0"><Activity className="w-3 h-3 text-slate-500" /></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800">{log.user_name || `User #${log.user_id}`}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{log.action}</p>
                  {log.details && <p className="text-xs text-slate-400 mt-1">{log.details}</p>}
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))}
            {auditLogs.length === 0 && <div className="px-6 py-12 text-center text-slate-400">No audit logs recorded yet.</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
//  SHARED COMPONENTS
// ============================================================

function SeverityBadge({ severity }) {
  let color = 'bg-green-100 text-green-700 border-green-200';
  let label = 'Low';
  if (severity >= 8) { color = 'bg-red-100 text-red-700 border-red-200'; label = 'Critical'; }
  else if (severity >= 5) { color = 'bg-yellow-100 text-yellow-700 border-yellow-200'; label = 'Medium'; }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${color}`}>
      {label} ({severity}/10)
    </span>
  );
}

function EvidenceViewer({ evidenceList }) {
  const [viewing, setViewing] = useState(null); // { id, file_name, sha256_hash, decrypted_content }
  const [loading, setLoading] = useState(false);

  if (!evidenceList || evidenceList.length === 0) {
    return <p className="text-xs text-slate-400 italic">No evidence attached</p>;
  }

  const handleDecrypt = async (evId) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/evidence/${evId}/decrypt`);
      setViewing(res.data);
      toast.success('Evidence decrypted successfully');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to decrypt evidence');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-2">
      {evidenceList.map((ev) => (
        <div key={ev.id} className="bg-slate-50 rounded-lg p-3 border border-slate-200">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-semibold text-slate-700 flex items-center">
              <FileText className="w-3 h-3 mr-1 text-indigo-500" /> {ev.file_name}
            </p>
            <button
              onClick={() => handleDecrypt(ev.id)}
              disabled={loading}
              className="text-[10px] font-semibold px-2 py-1 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 transition-colors flex items-center"
            >
              {loading ? <Activity className="w-3 h-3 animate-spin" /> : <><Eye className="w-3 h-3 mr-1" /> Decrypt &amp; View</>}
            </button>
          </div>
          <p className="text-[10px] text-slate-400 font-mono truncate" title={ev.sha256_hash}>
            SHA-256: {ev.sha256_hash}
          </p>
        </div>
      ))}

      {/* Decrypted Evidence Modal */}
      {viewing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setViewing(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center"><Eye className="w-4 h-4 mr-2 text-indigo-500" /> Decrypted Evidence</h3>
                <p className="text-xs text-slate-500 mt-0.5">{viewing.file_name}</p>
              </div>
              <button onClick={() => setViewing(null)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto max-h-[60vh]">
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-xs font-semibold text-green-800 flex items-center"><Fingerprint className="w-3 h-3 mr-1" /> Integrity Verification</p>
                <p className="text-[10px] font-mono text-green-700 mt-1 break-all">SHA-256: {viewing.sha256_hash}</p>
              </div>
              {viewing.decrypted_content?.startsWith('data:image') ? (
                <div className="text-center">
                  <p className="text-xs text-slate-500 mb-2">Decrypted Image Preview:</p>
                  <img src={viewing.decrypted_content} alt="Decrypted evidence" className="max-w-full rounded-lg border border-slate-200 shadow-sm" />
                </div>
              ) : viewing.decrypted_content?.startsWith('data:') ? (
                <div className="text-center bg-slate-50 rounded-lg p-6 border border-slate-200">
                  <FileText className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-700">{viewing.file_name}</p>
                  <p className="text-xs text-slate-500 mt-1">Binary file decrypted successfully</p>
                  <a href={viewing.decrypted_content} download={viewing.file_name} className="mt-3 inline-flex items-center px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors">
                    Download File
                  </a>
                </div>
              ) : (
                <div>
                  <p className="text-xs text-slate-500 mb-2">Decrypted Content:</p>
                  <pre className="bg-slate-900 text-green-400 p-4 rounded-lg text-xs overflow-x-auto whitespace-pre-wrap font-mono max-h-[300px] overflow-y-auto">{viewing.decrypted_content}</pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;