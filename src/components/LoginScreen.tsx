import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { 
  Lock, 
  Mail, 
  ShieldCheck, 
  ArrowRight, 
  KeyRound, 
  AlertCircle,
  Globe
} from 'lucide-react';

interface LoginScreenProps {
  onBackToLanding?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onBackToLanding }) => {
  const { users, setCurrentUser, addUserAccount, isFirebaseOnline, companyProfile } = useERP();
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg('Silakan masukkan email Anda.');
      return;
    }

    let targetUser = users.find(u => u.email.toLowerCase() === cleanEmail);
    
    // Auto-fallback if database was cleared or owner account needs recreate
    if (!targetUser && (cleanEmail === 'savz.ofc@gmail.com' || cleanEmail === 'owner@savz.ofc')) {
      try {
        targetUser = await addUserAccount({
          name: 'Owner SAVZ.OFC',
          email: 'savz.ofc@gmail.com',
          password: 'admin',
          role: 'Owner',
          phone: '08123456789',
          status: 'Active'
        });
      } catch (err) {
        console.error('Auto create owner failed', err);
      }
    }

    if (!targetUser) {
      setErrorMsg('Email tidak terdaftar dalam sistem ERP. Hubungi Owner untuk membuatkan akun.');
      return;
    }

    // Password validation
    if (targetUser.password) {
      if (password !== targetUser.password) {
        setErrorMsg('Password salah! Silakan periksa kembali password Anda.');
        return;
      }
    } else {
      // Legacy user without set password: default password check or auto accept '123456' / 'admin'
      if (password !== '123456' && password !== 'admin' && password.length < 3) {
        setErrorMsg('Password salah! Untuk akun versi lama gunakan default password: 123456');
        return;
      }
    }

    setCurrentUser(targetUser);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background Accent Gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-6">
        
        {/* Back to Web Utama Button */}
        {onBackToLanding && (
          <button
            type="button"
            onClick={onBackToLanding}
            className="w-full py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-amber-400 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>← Kembali ke Web Utama SAVZ (Company Profile)</span>
          </button>
        )}

        {/* Brand & Header */}
        <div className="text-center space-y-2">
          <img
            src={companyProfile?.logoUrl || "/savz-logo.jpg"}
            alt={companyProfile?.companyName || "savz.ofc"}
            className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500/50 shadow-xl mx-auto mb-2"
            referrerPolicy="no-referrer"
          />
          <h1 className="text-2xl font-black text-white tracking-tight">{companyProfile?.companyName || "savz.ofc"} ERP</h1>
          <p className="text-xs text-amber-400 font-bold tracking-wide">{companyProfile?.tagline || "Your Solution For Every Custom Need"}</p>

          <div className="pt-2 flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <span className={`w-2 h-2 rounded-full ${isFirebaseOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              Firebase Database Active
            </span>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4 pt-2">
          
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Email Akun
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@savz.ofc"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 focus:outline-none pl-11 font-medium"
              />
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
                <Mail className="w-4 h-4" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Password Akses
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 focus:outline-none pl-11 font-mono"
              />
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
                <KeyRound className="w-4 h-4" />
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-amber-500/20 active:scale-[0.98] mt-4"
          >
            <span>Masuk ke Dashboard ERP</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Security Footer Notice */}
        <div className="pt-4 border-t border-slate-800 text-center text-xs text-slate-500 space-y-1">
          <p className="font-semibold text-slate-400">Keamanan Akses ERP SAVZ.OFC</p>
          <p className="text-[11px] text-slate-500">
            Masukan email dan password resmi terdaftar. Setiap pengguna memiliki hak akses sesuai perannya.
          </p>
        </div>

      </div>
    </div>
  );
};
