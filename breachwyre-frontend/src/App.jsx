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
import ContentPage from './pages/ContentPage';
import ContactPage from './pages/ContactPage';
import LeaderboardPage from './pages/LeaderboardPage';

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
      if (!stored || stored === 'undefined') {
        localStorage.removeItem('ss_user');
        localStorage.removeItem('ss_token');
        return null;
      }
      return JSON.parse(stored);
    } catch {
      localStorage.removeItem('ss_user');
      localStorage.removeItem('ss_token');
      return null;
    }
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
      '/leaderboard': 'Team Activity | Breachwyre',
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
        if (!isAuthRoute && !loggedOut && err.response && (err.response.status === 401 || err.response.status === 403)) {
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
    if (!authToken) return <Navigate to="/login" replace />;
    return (
      <div className="min-h-screen bg-[#f8fafc] font-sans text-zinc-900 flex flex-col">
        <Navbar user={currentUser} onLogout={handleLogout} setPage={setPage} />
        <main className="flex-1 max-w-6xl mx-auto w-full py-6 px-4 sm:px-6 lg:px-8">
          {currentUser?.role === 'Victim' && <VictimDashboard user={currentUser} setPage={setPage} />}
          {currentUser?.role === 'Expert' && <ExpertDashboard user={currentUser} />}
          {currentUser?.role === 'Admin' && <AdminDashboard user={currentUser} />}
        </main>
      </div>
    );
  };

  const contentPages = ['privacy', 'about', 'lifecycle'];

  return (
    <>
      <Toaster position="top-right" toastOptions={{ style: { fontFamily: 'Inter, sans-serif' } }} />
      <Routes>
        <Route path="/" element={<LandingPage setPage={setPage} user={currentUser} />} />
        <Route path="/awareness" element={<AwarenessPage setPage={setPage} user={currentUser} onLogout={handleLogout} />} />
        <Route path="/experts" element={<ExpertsPage setPage={setPage} user={currentUser} onLogout={handleLogout} />} />
        <Route path="/guide" element={<GuidePage setPage={setPage} user={currentUser} onLogout={handleLogout} />} />
        <Route path="/legal" element={<LegalPage setPage={setPage} />} />
        <Route path="/leaderboard" element={<LeaderboardPage setPage={setPage} />} />
        <Route path="/contact" element={<ContactPage setPage={setPage} />} />

        {contentPages.map((cp) => (
          <Route key={cp} path={`/${cp}`} element={<ContentPage pageName={cp} setPage={setPage} />} />
        ))}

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
        <Route path="/dashboard" element={renderDashboard()} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
