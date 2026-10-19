import React, { useState, useEffect } from 'react';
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
import AcademyPage from './pages/AcademyPage';
import ContentPage from './pages/ContentPage';
import ContactPage from './pages/ContactPage';
import LeaderboardPage from './pages/LeaderboardPage';


// Import Shared Components
import Navbar from './components/Navbar';

function App() {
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
  const [page, setPage] = useState(localStorage.getItem('ss_token') ? 'dashboard' : 'landing');

  useEffect(() => {
    if (authToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [authToken]);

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

  if (page === 'legal') return <LegalPage setPage={setPage} />;
  if (page === 'guide') return <GuidePage setPage={setPage} />;
  if (page === 'academy') return <AcademyPage setPage={setPage} />;
  if (page === 'leaderboard') return <LeaderboardPage setPage={setPage} />;
  if (page === 'contact') return <ContactPage setPage={setPage} />;
  if (['privacy', 'about', 'careers', 'press-release', 'lifecycle', 'ai-command', 'threat-intel', 'bounties', 'ciso-liability', 'response-management', 'customer-support'].includes(page)) return <ContentPage pageName={page} setPage={setPage} />;

  // Unauthenticated views
  if (!authToken) {
    if (page === 'login') return <LoginPage setAuthToken={setAuthToken} setCurrentUser={setCurrentUser} setPage={setPage} />;
    if (page === 'register') return <RegisterPage setAuthToken={setAuthToken} setCurrentUser={setCurrentUser} setPage={setPage} />;
    return <LandingPage setPage={setPage} />;
  }

  // Authenticated views
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">
      <Toaster position="top-right" toastOptions={{ style: { fontFamily: 'Inter, sans-serif' } }} />
      
      <Navbar user={currentUser} onLogout={handleLogout} setPage={setPage} />
      
      <main className="flex-1 max-w-7xl mx-auto w-full py-8 px-4 sm:px-6 lg:px-8">
        {currentUser?.role === 'Victim' && <VictimDashboard user={currentUser} />}
        {currentUser?.role === 'Expert' && <ExpertDashboard user={currentUser} />}
        {currentUser?.role === 'Admin' && <AdminDashboard user={currentUser} />}
        {currentUser?.role === 'Intern' && <InternDashboard user={currentUser} />}
      </main>
    </div>
  );
}

export default App;
