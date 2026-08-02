import React from 'react';
import { useERP } from '../context/ERPContext';
import { 
  Search, 
  Users, 
  LogOut, 
  Menu,
  Store,
  MessageCircleCode
} from 'lucide-react';
import { UserRole } from '../types';

interface HeaderProps {
  onOpenSearchModal: () => void;
  onOpenMasterAccountsModal: () => void;
  onOpenCompanyProfileModal?: () => void;
  onToggleMobileMenu?: () => void;
  onNavigateToTab?: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  onOpenSearchModal,
  onOpenMasterAccountsModal,
  onOpenCompanyProfileModal,
  onToggleMobileMenu,
  onNavigateToTab
}) => {
  const { 
    currentUser,
    logoutUser,
    searchQuery, 
    isFirebaseOnline,
    companyProfile
  } = useERP();

  const getRoleBadgeClass = (role?: UserRole) => {
    switch (role) {
      case 'Owner':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'Finance':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'Vendor':
        return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';
      case 'Karyawan Jahit':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/40';
      case 'Karyawan Sablon':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
      case 'Karyawan Bordir':
        return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        
        {/* Brand & Mobile Hamburger Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          {onToggleMobileMenu && (
            <button
              onClick={onToggleMobileMenu}
              className="md:hidden p-2 text-amber-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 min-h-[40px] min-w-[40px] flex items-center justify-center transition-colors"
              aria-label="Buka Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <img 
            src={companyProfile?.logoUrl || "/savz-logo.jpg"} 
            alt={companyProfile?.companyName || "savz.ofc"} 
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-amber-500/40 shadow-sm shrink-0"
            referrerPolicy="no-referrer"
          />
          <div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-black text-base sm:text-lg text-white tracking-tight">
                {companyProfile?.companyName || "savz.ofc"}
              </span>
              <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-widest bg-amber-500/20 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded">
                ERP
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isFirebaseOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <span className="text-emerald-400 font-medium">Online</span>
            </p>
          </div>
        </div>

        {/* Global Search Bar Trigger */}
        <div className="flex-1 max-w-xs sm:max-w-md mx-1 sm:mx-2">
          <div 
            onClick={onOpenSearchModal}
            className="w-full bg-slate-800/80 hover:bg-slate-800 text-slate-300 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-700/80 flex items-center gap-2 text-xs sm:text-sm cursor-pointer transition-colors shadow-inner"
          >
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate text-slate-400">
              {searchQuery ? `"${searchQuery}"` : "Cari Project, SPK..."}
            </span>
            <kbd className="ml-auto hidden md:inline-block text-[10px] font-mono bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded">
              CTRL+K
            </kbd>
          </div>
        </div>

        {/* User Info & Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          
          {/* Active User Badge */}
          {currentUser && (
            <div className="hidden sm:flex items-center gap-2 bg-slate-950/60 border border-slate-800 px-3 py-1.5 rounded-xl text-xs">
              <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center text-xs">
                {currentUser.name.charAt(0)}
              </div>
              <div className="text-left">
                <p className="font-bold text-white text-xs leading-none">{currentUser.name}</p>
                <p className={`text-[9px] font-semibold uppercase font-mono leading-none mt-0.5 ${getRoleBadgeClass(currentUser.role)} px-1 rounded inline-block`}>
                  {currentUser.role}
                </p>
              </div>
            </div>
          )}

          {/* Live Chat Shortcut */}
          {onNavigateToTab && (
            <button
              onClick={() => onNavigateToTab('live-chat')}
              className="flex items-center gap-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm"
              title="Buka Live Chat Team"
            >
              <MessageCircleCode className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="hidden lg:inline">Live Chat</span>
            </button>
          )}

          {/* Konfigurasi Toko Button (Owner & Finance Only) */}
          {(currentUser?.role === 'Owner' || currentUser?.role === 'Finance') && onOpenCompanyProfileModal && (
            <button
              onClick={onOpenCompanyProfileModal}
              className="flex items-center gap-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm"
              title="Atur Logo, Nama Perusahaan, Alamat, Kontak & TTD Toko"
            >
              <Store className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="hidden md:inline">Konfig Toko</span>
            </button>
          )}

          {/* Master Akun Button (Owner & Finance Only) */}
          {(currentUser?.role === 'Owner' || currentUser?.role === 'Finance') && (
            <button
              onClick={onOpenMasterAccountsModal}
              className="flex items-center gap-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm"
              title="Kelola Master Akun Konveksi & Karyawan"
            >
              <Users className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="hidden md:inline">Master Akun</span>
            </button>
          )}

          {/* Logout Button */}
          <button
            onClick={logoutUser}
            className="flex items-center gap-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors min-h-[36px]"
            title="Keluar / Logout Akun"
          >
            <LogOut className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="hidden sm:inline">Logout</span>
          </button>

        </div>
      </div>
    </header>
  );
};

