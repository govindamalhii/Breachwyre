import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VictimDashboard from './pages/VictimDashboard';
import ExpertDashboard from './pages/ExpertDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AwarenessPage from './pages/AwarenessPage';
import LegalPage from './pages/LegalPage';
import GuidePage from './pages/GuidePage';
import ExpertsPage from './pages/ExpertsPage';
import ContactPage from './pages/ContactPage';

import Navbar from './components/Navbar';
import GuideBotWidget from './components/GuideBotWidget';

const VALID_ROLES = new Set(['requester', 'responder', 'admin', 'auditor', 'Client', 'Specialist', 'Admin']);

const normalizeRole = (role) => {
  const r = String(role || '').trim().toLowerCase();
  if (r === 'admin' || r === 'team lead') return 'admin';
  if (r === 'responder' || r === 'specialist' || r === 'expert') return 'responder';
  if (r === 'auditor') return 'auditor';
  return 'requester';
};

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('ss_user');
      if (!stored || stored === 'undefined') return null;
      const parsed = JSON.parse(stored);
      if (!parsed || !VALID_ROLES.has(parsed.role)) {
        localStorage.removeItem('ss_user');
        localStorage.removeItem('ss_token');
        return null;
      }
      return parsed;
    } catch {
      localStorage.removeItem('ss_user');
      localStorage.removeItem('ss_token');
      return null;
    }
  });

  const [authToken, setAuthToken] = useState(() => {
    const token = localStorage.getItem('ss_token');
    if (token && currentUser) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      return token;
    }
    return null;
  });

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

  useEffect(() => {
    const path = location.pathname.replace(/\/$/, '') || '/';
    const titles = {
      '/': 'Breachwyre | Cybersecurity Services & Awareness',
      '/awareness': 'Cyber Awareness Hub | Breachwyre',
      '/experts': 'Our Team | Breachwyre',
      '/guide': 'Services & How It Works | Breachwyre',
      '/legal': 'Privacy Policy & Terms | Breachwyre',
      '/contact': 'Contact | Breachwyre',
      '/login': 'Sign In | Breachwyre',
      '/register': 'Create Account | Breachwyre',
      '/dashboard': 'Workspace | Breachwyre',
    };
    document.title = titles[path] || 'Breachwyre | Cybersecurity Services & Awareness';
  }, [location.pathname]);

  useEffect(() => {
    let loggedOut = false;
    const interceptor = axios.interceptors.response.use(
      (res) => res,
      (err) => {
        const url = err.config?.url || '';
        const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register');
        if (!isAuthRoute && !loggedOut && err.response && err.response.status === 401) {
          loggedOut = true;
          localStorage.removeItem('ss_token');
          localStorage.removeItem('ss_user');
          setAuthToken(null);
          setCurrentUser(null);
          navigate('/login');
          toast.error('Session expired. Please sign in again.');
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
    toast.success('Signed out.');
  };

  const renderDashboard = () => {
    if (!authToken || !currentUser) return <Navigate to="/login" replace />;
    const canonicalRole = normalizeRole(currentUser.role);
    return (
      <div className="min-h-screen bg-[#F6F6F4] font-sans text-[#111315] flex flex-col">
        <Navbar user={currentUser} onLogout={handleLogout} setPage={setPage} />
        <main className="flex-1 min-w-0 max-w-6xl mx-auto w-full py-7 px-4 sm:px-6 lg:px-8">
          {canonicalRole === 'requester' && <VictimDashboard user={currentUser} setPage={setPage} />}
          {canonicalRole === 'responder' && <ExpertDashboard user={currentUser} />}
          {(canonicalRole === 'admin' || canonicalRole === 'auditor') && (
            <AdminDashboard user={currentUser} readOnlyAuditor={canonicalRole === 'auditor'} />
          )}
        </main>
      </div>
    );
  };

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            fontFamily: 'IBM Plex Sans, sans-serif',
            fontSize: '12px',
            borderRadius: '2px',
            border: '1px solid #DCDCD4',
            background: '#FFFFFF',
            color: '#111315',
            boxShadow: 'none',
          },
        }}
      />
      <Routes>
        <Route path="/" element={<LandingPage setPage={setPage} user={currentUser} />} />
        <Route path="/awareness" element={<AwarenessPage setPage={setPage} user={currentUser} onLogout={handleLogout} />} />
        <Route path="/experts" element={<ExpertsPage setPage={setPage} user={currentUser} onLogout={handleLogout} />} />
        <Route path="/guide" element={<GuidePage setPage={setPage} user={currentUser} onLogout={handleLogout} />} />
        <Route path="/legal" element={<LegalPage setPage={setPage} />} />
        <Route path="/contact" element={<ContactPage setPage={setPage} />} />

        <Route
          path="/login"
          element={
            authToken && currentUser ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LoginPage setAuthToken={setAuthToken} setCurrentUser={setCurrentUser} setPage={setPage} />
            )
          }
        />
        <Route
          path="/register"
          element={
            authToken && currentUser ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <RegisterPage setAuthToken={setAuthToken} setCurrentUser={setCurrentUser} setPage={setPage} />
            )
          }
        />
        <Route path="/dashboard" element={renderDashboard()} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {(!currentUser || !['admin', 'auditor'].includes(normalizeRole(currentUser.role))) && (
        <GuideBotWidget currentUser={currentUser} currentPath={location.pathname} setPage={setPage} />
      )}
    </>
  );
}

export default App;
