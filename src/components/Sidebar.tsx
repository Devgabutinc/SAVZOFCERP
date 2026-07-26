import React from 'react';
import { 
  LayoutDashboard, 
  Briefcase, 
  FileText, 
  ShoppingBag, 
  Receipt, 
  ClipboardList, 
  Kanban, 
  PackageCheck, 
  Boxes, 
  Wallet, 
  TrendingUp, 
  Users, 
  Truck,
  FileSpreadsheet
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
  | 'bom-purchasing' 
  | 'inventory' 
  | 'finance' 
  | 'hpp-profit' 
  | 'crm' 
  | 'vendors';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { userRole } = useERP();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['Owner', 'Finance'] },
    { id: 'projects', label: 'Project Management', icon: Briefcase, roles: ['Owner', 'Finance'] },
    { id: 'quotations', label: 'Quotation & Proposal', icon: FileText, roles: ['Owner', 'Finance'] },
    { id: 'sales-orders', label: 'Sales Orders (SO)', icon: ShoppingBag, roles: ['Owner', 'Finance'] },
    { id: 'invoices', label: 'Invoice DP & Pelunasan', icon: Receipt, roles: ['Owner', 'Finance'] },
    { id: 'spk', label: 'SPK (Surat Kerja Vendor)', icon: ClipboardList, roles: ['Owner', 'Finance', 'Vendor', 'Karyawan Jahit', 'Karyawan Sablon', 'Karyawan Bordir'] },
    { id: 'kanban', label: 'Jadwal Produksi (Kanban)', icon: Kanban, roles: ['Owner', 'Finance', 'Vendor', 'Karyawan Jahit', 'Karyawan Sablon', 'Karyawan Bordir'] },
    { id: 'bom-purchasing', label: 'BOM & Pembelian Material', icon: PackageCheck, roles: ['Owner', 'Finance'] },
    { id: 'inventory', label: 'Stok Material & Gudang', icon: Boxes, roles: ['Owner', 'Finance'] },
    { id: 'finance', label: 'Keuangan & Kas/Bank', icon: Wallet, roles: ['Owner', 'Finance'] },
    { id: 'hpp-profit', label: 'HPP & Laporan Profit', icon: TrendingUp, roles: ['Owner', 'Finance'] },
    { id: 'crm', label: 'CRM / Customers', icon: Users, roles: ['Owner', 'Finance'] },
    { id: 'vendors', label: 'Vendor Management', icon: Truck, roles: ['Owner', 'Finance'] },
  ];

  const visibleMenuItems = menuItems.filter(item => item.roles.includes(userRole));

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 select-none">
      <div className="p-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">
        Modul Operasional SAVZ
      </div>
      <nav className="flex-1 px-2 pb-4 space-y-1 overflow-y-auto">
        {visibleMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as ActiveTab)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-amber-500 text-slate-950 font-semibold shadow-md shadow-amber-500/10'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-slate-950' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
      
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/50 text-[11px] text-slate-500 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
        <span className="truncate">SAVZ.OFC ERP v1.0 • Custom Order</span>
      </div>
    </aside>
  );
};
