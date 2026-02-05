
import React, { useState } from 'react';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username || !accessKey) {
      setError('Please fill in all fields');
      return;
    }

    const storedUsers: User[] = JSON.parse(localStorage.getItem('glucotrack_users') || '[]');
    const existingUser = storedUsers.find(u => u.username.toLowerCase() === username.toLowerCase());

    if (isRegistering) {
      if (existingUser) {
        setError('Username already exists');
      } else {
        const newUser = { username, accessKey };
        localStorage.setItem('glucotrack_users', JSON.stringify([...storedUsers, newUser]));
        onLogin(newUser);
      }
    } else {
      if (existingUser && existingUser.accessKey === accessKey) {
        onLogin(existingUser);
      } else {
        setError('Invalid username or access key');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="max-w-md w-full">
        <div className="text-center mb-8 animate-fadeIn">
          <div className="w-20 h-20 bg-gradient-to-br from-rose-500 to-rose-600 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-rose-200 mx-auto mb-6 transform hover:rotate-12 transition-transform duration-500">
            <i className="fas fa-droplet text-3xl"></i>
          </div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">GlucoTrack<span className="text-rose-500">PRO</span></h1>
          <p className="text-slate-500 mt-2 font-medium">Your personal health dashboard</p>
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
          <h2 className="text-xl font-bold text-slate-800 mb-6 text-center">
            {isRegistering ? 'Create New Profile' : 'Sign In to Profile'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Username</label>
              <div className="relative">
                <i className="fas fa-user absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-rose-500 outline-none transition-all text-slate-700 font-medium"
                  placeholder="e.g. John Doe"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Access Key</label>
              <div className="relative">
                <i className="fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
                <input
                  type="password"
                  value={accessKey}
                  onChange={(e) => setAccessKey(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-rose-500 outline-none transition-all text-slate-700 font-medium"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <div className="bg-rose-50 text-rose-600 text-xs font-bold p-3 rounded-xl flex items-center gap-2 animate-bounce">
                <i className="fas fa-circle-exclamation"></i>
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl shadow-lg hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center gap-3"
            >
              {isRegistering ? 'Register & Start' : 'Access Dashboard'}
              <i className="fas fa-arrow-right"></i>
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <button
              onClick={() => { setIsRegistering(!isRegistering); setError(''); }}
              className="text-sm font-bold text-slate-400 hover:text-rose-500 transition-colors"
            >
              {isRegistering ? 'Already have a profile? Sign In' : 'Need a new profile? Register here'}
            </button>
          </div>
        </div>

        <p className="text-center text-slate-400 text-[10px] mt-8 font-bold uppercase tracking-widest">
          Secure Local Storage Data
        </p>
      </div>
    </div>
  );
};

export default Login;
