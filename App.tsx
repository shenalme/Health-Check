
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import LogForm from './components/LogForm';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import { GlucoseReading, User } from './types';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [data, setData] = useState<GlucoseReading[]>([]);
  const [loading, setLoading] = useState(true);

  // Check for existing session
  useEffect(() => {
    const savedUser = sessionStorage.getItem('glucotrack_session');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      setCurrentUser(user);
      loadUserData(user.username);
    }
    setLoading(false);
  }, []);

  const loadUserData = (username: string) => {
    const storageKey = `glucotrack_data_${username.toLowerCase()}`;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        setData(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse stored data", e);
      }
    } else {
      setData([]);
    }
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    sessionStorage.setItem('glucotrack_session', JSON.stringify(user));
    loadUserData(user.username);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setData([]);
    sessionStorage.removeItem('glucotrack_session');
  };

  const handleSaveReading = (reading: GlucoseReading) => {
    if (!currentUser) return;
    const storageKey = `glucotrack_data_${currentUser.username.toLowerCase()}`;
    
    setData(prev => {
      const existingIndex = prev.findIndex(r => r.date === reading.date);
      let newData;
      if (existingIndex > -1) {
        newData = [...prev];
        newData[existingIndex] = reading;
      } else {
        newData = [...prev, reading].sort((a, b) => b.date.localeCompare(a.date));
      }
      localStorage.setItem(storageKey, JSON.stringify(newData));
      return newData;
    });
  };

  if (loading) return null;

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <HashRouter>
      <div className="min-h-screen pb-20 md:pb-0 md:pt-16 bg-slate-50">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 fixed top-0 w-full z-30 h-16 flex items-center px-4 md:px-8 justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-gradient-to-br from-rose-500 to-rose-600 rounded-xl flex items-center justify-center text-white shadow-sm">
              <i className="fas fa-droplet text-sm"></i>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">GlucoTrack<span className="text-rose-500 font-black">PRO</span></h1>
          </div>
          
          <nav className="hidden md:flex items-center gap-2">
            <NavLink to="/" icon="fa-calendar-check" label="Log" />
            <NavLink to="/dashboard" icon="fa-chart-simple" label="Dashboard" />
            
            <div className="h-6 w-px bg-slate-200 mx-2"></div>
            
            <div className="flex items-center gap-3 pl-2">
              <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter leading-none mb-0.5">Profile</p>
                <p className="text-xs font-bold text-slate-700">{currentUser.username}</p>
              </div>
              <button 
                onClick={handleLogout}
                className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all"
                title="Logout"
              >
                <i className="fas fa-power-off"></i>
              </button>
            </div>
          </nav>
        </header>

        {/* Content */}
        <main className="max-w-5xl mx-auto p-4 md:p-8 mt-4">
          <Routes>
            <Route path="/" element={<LogForm readings={data} onSave={handleSaveReading} />} />
            <Route path="/dashboard" element={<Dashboard readings={data} username={currentUser.username} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Mobile Navigation */}
        <nav className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white rounded-2xl flex items-center h-14 px-4 shadow-2xl z-40 w-[90%] max-w-xs justify-between">
          <MobileNavLink to="/" icon="fa-calendar-check" label="Log" />
          <MobileNavLink to="/dashboard" icon="fa-chart-simple" label="Trends" />
          <button 
            onClick={handleLogout}
            className="flex flex-col items-center justify-center text-slate-400 px-2"
          >
            <i className="fas fa-power-off text-sm"></i>
            <span className="text-[10px] font-bold mt-1">Exit</span>
          </button>
        </nav>
      </div>
    </HashRouter>
  );
};

const NavLink: React.FC<{ to: string; icon: string; label: string }> = ({ to, icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link 
      to={to} 
      className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
        isActive ? 'text-rose-600 bg-rose-50 font-bold scale-105' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
      }`}
    >
      <i className={`fas ${icon}`}></i>
      <span>{label}</span>
    </Link>
  );
};

const MobileNavLink: React.FC<{ to: string; icon: string; label: string }> = ({ to, icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link 
      to={to} 
      className={`flex flex-col items-center justify-center gap-1 transition-all px-2 ${
        isActive ? 'text-rose-400 font-bold' : 'text-slate-400'
      }`}
    >
      <i className={`fas ${icon} text-sm`}></i>
      <span className="text-[10px]">{label}</span>
    </Link>
  );
};

export default App;
