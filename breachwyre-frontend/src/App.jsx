import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';

// Import Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VictimDashboard from './pages/VictimDashboard';
import ExpertDashboard from './pages/ExpertDashboard';
import AdminDashboard from './pages/AdminDashboard';
import InternDashboard from './pages/InternDashboard';

import LegalPage from './pages/LegalPage';
import GuidePage from './pages/GuidePage';
import ExpertsPage from './pages/ExpertsPage';
import ContentPage from './pages/ContentPage';
import ContactPage from './pages/ContactPage';
import LeaderboardPage from './pages/LeaderboardPage';

// Import Shared Components
import Navbar from './components/Navbar';

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [authToken, setAuthToken] = useState(() => {
    const token = localStorage.getItem('ss_token');
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    return token;
  });
  
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('ss_user');
      if (stored === "undefined") {
        localStorage.removeItem('ss_user');
        localStorage.removeItem('ss_token');
        return null;
      }
      return JSON.parse(stored || 'null');
    } catch (e) {
      localStorage.removeItem('ss_user');
      localStorage.removeItem('ss_token');
      return null;
    }
  });

  // Backward-compatible navigation helper for all child components calling setPage
  const setPage = (target) => {
    if (!target || target === 'landing' || target === '/') {
      navigate('/');
    } else {
      const cleanPath = target.startsWith('/') ? target : `/${target}`;
      navigate(cleanPath);
    }
  };

  useEffect(() => {
    if (authToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [authToken]);

  // Per-Route SEO Metadata & Robots Synchronization
  useEffect(() => {
    const path = location.pathname.replace(/\/$/, '') || '/';
    
    const metaMap = {
      '/': {
        title: 'Breachwyre | Decentralized Incident Response & Cyber Defense',
        canonical: 'https://breachwyre.com/',
        description: 'Connect with vetted cybersecurity experts in real time during an active cyberattack. Zero-trust incident response with escrow-backed security.',
        robots: 'index, follow'
      },
      '/legal': {
        title: 'Security & Legal Framework | Breachwyre',
        canonical: 'https://breachwyre.com/legal',
        description: 'Review the zero-trust legal framework, arbitration protocols, and escrow agreements governing Breachwyre incident response operations.',
        robots: 'index, follow'
      },
      '/guide': {
        title: 'Platform Architecture & SOAR Engine | Breachwyre',
        canonical: 'https://breachwyre.com/guide',
        description: 'Technical architecture guide of Breachwyre: WebSocket war rooms, SecBERT AI triage, ephemeral sandboxing, and Merkle audit chains.',
        robots: 'index, follow'
      },
      '/experts': {
        title: 'Verified Incident Response Specialists | Breachwyre',
        canonical: 'https://breachwyre.com/experts',
        description: 'On-demand access to NIST-verified DFIR specialists, ransomware negotiators, and kernel reverse engineers. Escrow-backed remediation deployed in under 15 minutes.',
        robots: 'index, follow'
      },
      '/leaderboard': {
        title: 'Verified Incident Responders | Breachwyre Leaderboard',
        canonical: 'https://breachwyre.com/leaderboard',
        description: 'Top-ranked verified cybersecurity researchers, ethical hackers, and incident remediators across the Breachwyre network.',
        robots: 'index, follow'
      },
      '/contact': {
        title: 'Emergency Contact & Incident Dispatch | Breachwyre',
        canonical: 'https://breachwyre.com/contact',
        description: 'Contact the Breachwyre 24/7 emergency dispatch team or submit private zero-day vulnerability disclosures.',
        robots: 'index, follow'
      },
      '/login': {
        title: 'Sign In | Breachwyre Incident Command Center',
        canonical: 'https://breachwyre.com/login',
        description: 'Secure sign in for victim organizations, certified cyber experts, and SOC administrators.',
        robots: 'noindex, nofollow'
      },
      '/register': {
        title: 'Create Account | Breachwyre Cyber Defense',
        canonical: 'https://breachwyre.com/register',
        description: 'Register your organization for emergency cyber defense or apply to become a vetted incident response specialist.',
        robots: 'noindex, nofollow'
      },
      '/dashboard': {
        title: 'Incident Command Center | Breachwyre Dashboard',
        canonical: 'https://breachwyre.com/dashboard',
        description: 'Real-time incident response war room, digital evidence vault, and containment telemetry.',
        robots: 'noindex, nofollow'
      }
    };

    const currentMeta = metaMap[path] || {
      title: `${path.replace(/^\//, '').replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} | Breachwyre`,
      canonical: `https://breachwyre.com${path}`,
      description: 'Connect with vetted cybersecurity experts in real time during an active cyberattack. Zero-trust incident response with escrow-backed security.',
      robots: ['/login', '/register', '/dashboard'].includes(path) ? 'noindex, nofollow' : 'index, follow'
    };

    document.title = currentMeta.title;

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.setAttribute('href', currentMeta.canonical);
    }

    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', currentMeta.robots);

    let descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', currentMeta.description);
    }

    let ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) {
      ogDesc.setAttribute('content', currentMeta.description);
    }

    let twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc) {
      twDesc.setAttribute('content', currentMeta.description);
    }

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) {
      ogUrl.setAttribute('content', currentMeta.canonical);
    }

    let twUrl = document.querySelector('meta[name="twitter:url"]');
    if (twUrl) {
      twUrl.setAttribute('content', currentMeta.canonical);
    }

    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', currentMeta.title);
    }

    let twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle) {
      twTitle.setAttribute('content', currentMeta.title);
    }
  }, [location.pathname]);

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
          navigate('/login');
          toast.error('Session expired. Please log in again.');
        }
        return Promise.reject(err);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('ss_token');
    localStorage.removeItem('ss_user');
    setAuthToken(null);
    setCurrentUser(null);
    navigate('/');
    toast.success('Logged out successfully.');
  };

  const renderDashboard = () => {
    if (!authToken) return <Navigate to="/login" replace />;
    return (
      <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">
        <Navbar user={currentUser} onLogout={handleLogout} setPage={setPage} />
        
        <main className="flex-1 max-w-7xl mx-auto w-full py-8 px-4 sm:px-6 lg:px-8">
          {currentUser?.role === 'Victim' && <VictimDashboard user={currentUser} />}
          {currentUser?.role === 'Expert' && <ExpertDashboard user={currentUser} />}
          {currentUser?.role === 'Admin' && <AdminDashboard user={currentUser} />}
          {currentUser?.role === 'Intern' && <InternDashboard user={currentUser} />}
        </main>
      </div>
    );
  };

  const contentPages = [
    'privacy', 'about', 'careers', 'press-release', 'lifecycle',
    'ai-command', 'threat-intel', 'bounties', 'ciso-liability',
    'response-management', 'customer-support'
  ];

  return (
    <>
      <Toaster position="top-right" toastOptions={{ style: { fontFamily: 'Inter, sans-serif' } }} />
      <Routes>
        {/* Core Public SEO Routes */}
        <Route path="/" element={<LandingPage setPage={setPage} />} />
        <Route path="/experts" element={<ExpertsPage setPage={setPage} />} />
        <Route path="/guide" element={<GuidePage setPage={setPage} />} />
        <Route path="/legal" element={<LegalPage setPage={setPage} />} />
        <Route path="/leaderboard" element={<LeaderboardPage setPage={setPage} />} />
        <Route path="/contact" element={<ContactPage setPage={setPage} />} />

        {/* Content Subpages */}
        {contentPages.map((cp) => (
          <Route key={cp} path={`/${cp}`} element={<ContentPage pageName={cp} setPage={setPage} />} />
        ))}

        {/* Auth Routes (noindex) */}
        <Route
          path="/login"
          element={
            authToken ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LoginPage setAuthToken={setAuthToken} setCurrentUser={setCurrentUser} setPage={setPage} />
            )
          }
        />
        <Route
          path="/register"
          element={
            authToken ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <RegisterPage setAuthToken={setAuthToken} setCurrentUser={setCurrentUser} setPage={setPage} />
            )
          }
        />

        {/* Authenticated Dashboard (noindex) */}
        <Route path="/dashboard" element={renderDashboard()} />

        {/* Catch-all redirect to Home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
