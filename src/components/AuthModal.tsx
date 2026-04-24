import React, { useState } from 'react';
import { Sun, MapPin, User, Mail, Lock, ChevronDown, LogIn, UserPlus, Eye, EyeOff } from 'lucide-react';
import { signup, login } from '../services/auth';

interface AuthModalProps {
  onAuthenticated: () => void;
}

const CITIES = [
  { value: '', label: 'Select your city...' },
  { value: 'Gurugram', label: 'Gurugram, Haryana' },
  { value: 'Jaipur', label: 'Jaipur, Rajasthan' },
  { value: 'Delhi', label: 'Delhi NCR' },
  { value: 'Bengaluru', label: 'Bengaluru, Karnataka' },
  { value: 'Mumbai', label: 'Mumbai, Maharashtra' },
];

type AuthTab = 'login' | 'signup';

const AuthModal: React.FC<AuthModalProps> = ({ onAuthenticated }) => {
  const [tab, setTab] = useState<AuthTab>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanPhase, setScanPhase] = useState(0);

  const scanMessages = [
    'Authenticating credentials...',
    'Loading energy profile...',
    'Syncing 2026 tariff data...',
    'Preparing dashboard...',
  ];

  const clearErrors = () => { setErrors({}); setApiError(''); };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (tab === 'signup' && !name.trim()) e.name = 'Name is required';
    if (!email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email';
    if (!password) e.password = 'Password is required';
    else if (password.length < 6) e.password = 'Min 6 characters';
    if (tab === 'signup' && !city) e.city = 'Select a city';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const runScanAnimation = () => {
    setIsScanning(true);
    setScanPhase(0);
    const interval = setInterval(() => {
      setScanPhase(prev => {
        if (prev >= scanMessages.length - 1) {
          clearInterval(interval);
          setTimeout(() => onAuthenticated(), 400);
          return prev;
        }
        return prev + 1;
      });
    }, 350);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();
    if (!validate()) return;
    setIsLoading(true);
    setTimeout(() => {
      const result = tab === 'signup'
        ? signup(name, email, password, city)
        : login(email, password);
      setIsLoading(false);
      if (!result.success) { setApiError(result.error || 'Something went wrong'); return; }
      runScanAnimation();
    }, 600);
  };

  const switchTab = (newTab: AuthTab) => { setTab(newTab); clearErrors(); };

  // --- Scanning screen ---
  if (isScanning) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/80 backdrop-blur-2xl" />
        <div className="relative z-10 flex flex-col items-center gap-6 sm:gap-8 animate-fade-in w-full max-w-xs mx-auto">
          <div className="relative w-24 h-24 sm:w-32 sm:h-32">
            <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20 animate-spin" style={{ animationDuration: '3s' }} />
            <div className="absolute inset-2 rounded-full border-2 border-t-cyan-400 border-r-transparent border-b-cyan-400/30 border-l-transparent animate-spin" style={{ animationDuration: '1.5s' }} />
            <div className="absolute inset-4 rounded-full border-2 border-t-transparent border-r-amber-400 border-b-transparent border-l-amber-400/30 animate-spin" style={{ animationDuration: '2s', animationDirection: 'reverse' }} />
            <div className="absolute inset-0 flex items-center justify-center">
              <Sun className="w-8 h-8 sm:w-10 sm:h-10 text-amber-400 animate-pulse" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-3 sm:gap-4 w-full">
            {scanMessages.map((msg, i) => (
              <div key={i} className={`flex items-center gap-2 sm:gap-3 transition-all duration-500 ${i <= scanPhase ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}`}>
                <div className={`w-2 h-2 rounded-full flex-shrink-0 transition-all duration-300 ${
                  i < scanPhase ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]' :
                  i === scanPhase ? 'bg-cyan-400 animate-pulse shadow-[0_0_12px_rgba(34,211,238,1)]' : 'bg-slate-600'
                }`} />
                <span className={`text-xs sm:text-sm font-medium ${i <= scanPhase ? 'text-slate-200' : 'text-slate-600'}`}>{msg}</span>
                {i < scanPhase && <span className="text-cyan-400 text-xs animate-fade-in flex-shrink-0">✓</span>}
              </div>
            ))}
          </div>
          <div className="w-full max-w-[16rem] h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-cyan-500 to-amber-400 rounded-full transition-all duration-500 ease-out shadow-[0_0_10px_rgba(34,211,238,0.5)]"
              style={{ width: `${((scanPhase + 1) / scanMessages.length) * 100}%` }} />
          </div>
        </div>
      </div>
    );
  }

  // --- Auth Form ---
  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-2xl" />

      {/* Particles — hidden on small screens for performance */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none hidden sm:block">
        {Array.from({ length: 15 }).map((_, i) => (
          <div key={i} className="absolute rounded-full animate-float-particle"
            style={{
              width: `${Math.random() * 4 + 2}px`, height: `${Math.random() * 4 + 2}px`,
              left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
              background: i % 3 === 0 ? 'rgba(251,191,36,0.3)' : 'rgba(34,211,238,0.3)',
              boxShadow: i % 3 === 0 ? '0 0 8px rgba(251,191,36,0.4)' : '0 0 8px rgba(34,211,238,0.4)',
              animationDelay: `${Math.random() * 5}s`, animationDuration: `${Math.random() * 4 + 4}s`,
            }} />
        ))}
      </div>

      {/* Modal — full-height sheet on mobile, centered card on desktop */}
      <div className="relative z-10 w-full sm:max-w-md animate-modal-enter max-h-[100dvh] sm:max-h-[90vh] flex flex-col">
        <div className="relative rounded-t-2xl sm:rounded-2xl border border-cyan-500/30 bg-black/80 sm:bg-black/60 backdrop-blur-2xl shadow-[0_0_60px_rgba(34,211,238,0.1)] overflow-y-auto flex-1 safe-bottom">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

          {/* Drag indicator on mobile */}
          <div className="sm:hidden flex justify-center pt-3 pb-1">
            <div className="w-10 h-1 rounded-full bg-white/20" />
          </div>

          {/* Header */}
          <div className="relative px-6 sm:px-8 pt-4 sm:pt-8 pb-2 sm:pb-3 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-amber-500/10 border border-amber-400/20 mb-3 sm:mb-4 shadow-[0_0_30px_rgba(251,191,36,0.2)]">
              <Sun className="w-6 h-6 sm:w-8 sm:h-8 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white drop-shadow-md mb-1">Power Your Future</h1>
            <p className="text-xs sm:text-sm text-slate-400 font-medium">Your personalized solar roadmap starts here</p>
            <div className="mt-3 sm:mt-4 mx-auto w-16 sm:w-20 h-0.5 bg-gradient-to-r from-cyan-500/0 via-cyan-400/50 to-cyan-500/0 rounded-full" />
          </div>

          {/* Tab Switcher */}
          <div className="mx-4 sm:mx-8 mt-2 mb-3 sm:mb-4 flex rounded-xl bg-white/[0.04] border border-white/10 p-1">
            <button type="button" onClick={() => switchTab('signup')}
              className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 ${
                tab === 'signup'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 shadow-[0_0_12px_rgba(34,211,238,0.15)]'
                  : 'text-slate-400 hover:text-white'
              }`}>
              <UserPlus size={14} /> Sign Up
            </button>
            <button type="button" onClick={() => switchTab('login')}
              className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 ${
                tab === 'login'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 shadow-[0_0_12px_rgba(34,211,238,0.15)]'
                  : 'text-slate-400 hover:text-white'
              }`}>
              <LogIn size={14} /> Log In
            </button>
          </div>

          {/* API Error */}
          {apiError && (
            <div className="mx-4 sm:mx-8 mb-3 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 animate-fade-in">
              <p className="text-xs sm:text-sm text-red-400 font-medium">{apiError}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="px-4 sm:px-8 pb-6 sm:pb-8 space-y-3 sm:space-y-4">
            {/* Name (signup only) */}
            {tab === 'signup' && (
              <div className="space-y-1 sm:space-y-1.5 animate-fade-in">
                <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-300">
                  <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" /> Full Name
                </label>
                <input type="text" value={name}
                  onChange={e => { setName(e.target.value); setErrors(p => ({ ...p, name: '' })); }}
                  placeholder="Enter your full name"
                  className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-white/[0.05] border text-white placeholder-slate-500 font-medium text-sm outline-none transition-all duration-300 focus:bg-white/[0.08] ${
                    errors.name ? 'border-red-500/60 focus:border-red-400' : 'border-white/10 focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.15)]'
                  }`} />
                {errors.name && <p className="text-xs text-red-400 font-medium pl-1">{errors.name}</p>}
              </div>
            )}

            {/* Email */}
            <div className="space-y-1 sm:space-y-1.5">
              <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-300">
                <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" /> Email Address
              </label>
              <input type="email" value={email}
                onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: '' })); setApiError(''); }}
                placeholder="you@example.com"
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-white/[0.05] border text-white placeholder-slate-500 font-medium text-sm outline-none transition-all duration-300 focus:bg-white/[0.08] ${
                  errors.email ? 'border-red-500/60 focus:border-red-400' : 'border-white/10 focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.15)]'
                }`} />
              {errors.email && <p className="text-xs text-red-400 font-medium pl-1">{errors.email}</p>}
            </div>

            {/* Password */}
            <div className="space-y-1 sm:space-y-1.5">
              <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-300">
                <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" /> Password
              </label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} value={password}
                  onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: '' })); }}
                  placeholder={tab === 'signup' ? 'Min 6 characters' : 'Enter password'}
                  className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 pr-11 rounded-xl bg-white/[0.05] border text-white placeholder-slate-500 font-medium text-sm outline-none transition-all duration-300 focus:bg-white/[0.08] ${
                    errors.password ? 'border-red-500/60 focus:border-red-400' : 'border-white/10 focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.15)]'
                  }`} />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors p-1">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-400 font-medium pl-1">{errors.password}</p>}
            </div>

            {/* City (signup only) */}
            {tab === 'signup' && (
              <div className="space-y-1 sm:space-y-1.5 animate-fade-in">
                <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-300">
                  <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" /> Your City
                </label>
                <div className="relative">
                  <select value={city}
                    onChange={e => { setCity(e.target.value); setErrors(p => ({ ...p, city: '' })); }}
                    className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-white/[0.05] border font-medium text-sm outline-none transition-all duration-300 appearance-none cursor-pointer focus:bg-white/[0.08] ${
                      !city ? 'text-slate-500' : 'text-white'
                    } ${errors.city ? 'border-red-500/60 focus:border-red-400' : 'border-white/10 focus:border-cyan-400/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.15)]'}`}>
                    {CITIES.map(c => (
                      <option key={c.value} value={c.value} className="bg-slate-900 text-white">{c.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
                {errors.city && <p className="text-xs text-red-400 font-medium pl-1">{errors.city}</p>}
              </div>
            )}

            {/* Submit */}
            <button type="submit" disabled={isLoading}
              className="group relative w-full mt-1 sm:mt-2 py-3 sm:py-3.5 px-6 rounded-xl font-bold text-sm sm:text-base text-slate-950 overflow-hidden transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:hover:scale-100">
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-cyan-300 to-amber-400" />
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-cyan-300 to-amber-400 blur-xl opacity-40 group-hover:opacity-60 animate-pulse" />
              <span className="relative z-10 flex items-center justify-center gap-2">
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                ) : tab === 'signup' ? (
                  <><UserPlus size={16} /> Create Account & Start</>
                ) : (
                  <><LogIn size={16} /> Log In to Dashboard</>
                )}
              </span>
            </button>

            {/* Switch tab prompt */}
            <p className="text-center text-xs sm:text-sm text-slate-400 pt-1">
              {tab === 'signup' ? (
                <>Already have an account? <button type="button" onClick={() => switchTab('login')} className="text-cyan-400 font-semibold hover:text-cyan-300">Log In</button></>
              ) : (
                <>New here? <button type="button" onClick={() => switchTab('signup')} className="text-cyan-400 font-semibold hover:text-cyan-300">Create Account</button></>
              )}
            </p>
            <p className="text-center text-[10px] sm:text-xs text-slate-500">Uses 2026 PM Surya Ghar subsidy rates & Haryana tariff data</p>
          </form>

          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/40 to-transparent" />
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
