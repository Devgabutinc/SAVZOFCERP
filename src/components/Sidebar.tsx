import React from 'react';
import { 
  LayoutDashboard, 
  Briefcase, 
  FileText, 
  ShoppingBag, 
  Receipt, 
  ClipboardList, 
  Kanban, 
  MessageSquare,
  PackageCheck, 
  Boxes, 
  Wallet, 
  TrendingUp, 
  Users, 
  Truck,
  ExternalLink,
  Store,
  Globe,
  MessageCircleCode,
  X
} from 'lucide-react';
import { useERP } from '../context/ERPContext';

export type ActiveTab = 
  | 'dashboard' 
  | 'projects' 
  | 'quotations' 
  | 'sales-orders' 
  | 'invoices' 
  | 'spk' 
  | 'kanban' 
  | 'live-chat'
  | 'landing-page'
  | 'progress-update'
  | 'tracking-portal'
  | 'bom-purchasing' 
  | 'inventory' 
  | 'finance' 
  | 'hpp-profit' 
  | 'crm' 
  | 'vendors';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenCompanyProfileModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  activeTab, 
  setActiveTab,
  isMobileOpen = false,
  onCloseMobile,
  onOpenCompanyProfileModal
}) => {
  const { userRole, companyProfile } = useERP();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['Owner', 'Finance'] },
    { id: 'projects', label: 'Project Management', icon: Briefcase, roles: ['Owner', 'Finance'] },
    { id: 'quotations', label: 'Quotation & Proposal', icon: FileText, roles: ['Owner', 'Finance'] },
    { id: 'sales-orders', label: 'Sales Orders (SO)', icon: ShoppingBag, roles: ['Owner', 'Finance'] },
    { id: 'invoices', label: 'Invoice DP & Pelunasan', icon: Receipt, roles: ['Owner', 'Finance'] },
    { id: 'spk', label: 'SPK (Surat Kerja Vendor)', icon: ClipboardList, roles: ['Owner', 'Finance', 'Vendor', 'Karyawan Jahit', 'Karyawan Sablon', 'Karyawan Bordir'] },
    { id: 'kanban', label: 'Jadwal Produksi (Kanban)', icon: Kanban, roles: ['Owner', 'Finance', 'Vendor', 'Karyawan Jahit', 'Karyawan Sablon', 'Karyawan Bordir'] },
    { id: 'live-chat', label: 'Live Chat & Diskusi Team', icon: MessageCircleCode, roles: ['Owner', 'Finance', 'Vendor', 'Karyawan Jahit', 'Karyawan Sablon', 'Karyawan Bordir'] },
    { id: 'progress-update', label: 'Update Progress & WA', icon: MessageSquare, roles: ['Owner'] },
    { id: 'tracking-portal', label: 'Portal Tracking Customer', icon: ExternalLink, roles: ['Owner'] },
    { id: 'bom-purchasing', label: 'BOM & Pembelian Material', icon: PackageCheck, roles: ['Owner', 'Finance'] },
    { id: 'inventory', label: 'Stok Material & Gudang', icon: Boxes, roles: ['Owner', 'Finance'] },
    { id: 'finance', label: 'Keuangan & Kas/Bank', icon: Wallet, roles: ['Owner', 'Finance'] },
    { id: 'hpp-profit', label: 'HPP & Laporan Profit', icon: TrendingUp, roles: ['Owner', 'Finance'] },
    { id: 'crm', label: 'CRM / Customers', icon: Users, roles: ['Owner', 'Finance'] },
    { id: 'vendors', label: 'Vendor Management', icon: Truck, roles: ['Owner', 'Finance'] },
  ];

  const visibleMenuItems = menuItems.filter(item => item.roles.includes(userRole));

  const handleTabClick = (tabId: ActiveTab) => {
    setActiveTab(tabId);
    if (onCloseMobile) onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 select-none">
      <div className="p-3.5 border-b border-slate-800 flex items-center justify-between">
        <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
          Modul Operasional {companyProfile?.companyName || 'savz.ofc'}
        </span>
        {onCloseMobile && (
          <button 
            onClick={onCloseMobile}
            className="md:hidden p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 px-2 py-3 space-y-1 overflow-y-auto">
        {visibleMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id as ActiveTab)}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all min-h-[44px] ${
                isActive
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/10'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white active:bg-slate-800'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-slate-950' : 'text-amber-400/80'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
      
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/60 space-y-2">
        {onOpenCompanyProfileModal && (userRole === 'Owner' || userRole === 'Finance') && (
          <button
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              onOpenCompanyProfileModal();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition-all shadow-sm"
          >
            <span className="flex items-center gap-2">
              <Store className="w-4 h-4 text-amber-400" />
              <span>Konfigurasi Toko</span>
            </span>
            <span className="text-[10px] font-mono bg-amber-500/20 px-1.5 py-0.5 rounded text-amber-300">PDF</span>
          </button>
        )}

        <div className="text-[11px] text-slate-400 flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="truncate font-medium">
            {companyProfile?.companyName || 'savz.ofc'} ERP • {companyProfile?.tagline || 'Your Solution For Every Custom Need'}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col">
        {navContent}
      </aside>

      {/* Mobile Drawer Slide-over */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop overlay */}
          <div 
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity" 
            onClick={onCloseMobile}
          />

          {/* Drawer content */}
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl animate-in slide-in-from-left duration-200">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
};

