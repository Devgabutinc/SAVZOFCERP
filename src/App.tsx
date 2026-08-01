import React, { useState, useEffect } from 'react';
import { ERPProvider, useERP } from './context/ERPContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { QuotationModule } from './components/QuotationModule';
import { ProjectManagement } from './components/ProjectManagement';
import { SalesOrderModule } from './components/SalesOrderModule';
import { InvoiceModule } from './components/InvoiceModule';
import { SPKModule } from './components/SPKModule';
import { ProductionKanban } from './components/ProductionKanban';
import { BOMPurchasing } from './components/BOMPurchasing';
import { InventoryModule } from './components/InventoryModule';
import { FinanceModule } from './components/FinanceModule';
import { HPPCalculator } from './components/HPPCalculator';
import { CRMModule } from './components/CRMModule';
import { VendorModule } from './components/VendorModule';
import { ProgressUpdateModule } from './components/ProgressUpdateModule';
import { PublicTrackingPortal } from './components/PublicTrackingPortal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { MasterAccountsModal } from './components/MasterAccountsModal';
import { CompanyProfileModal } from './components/CompanyProfileModal';
import { SPKDirectViewerModal } from './components/SPKDirectViewerModal';
import { LoginScreen } from './components/LoginScreen';

const MainLayout: React.FC = () => {
  const { currentUser } = useERP();
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isMasterAccountsOpen, setIsMasterAccountsOpen] = useState(false);
  const [isCompanyProfileOpen, setIsCompanyProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Check if URL has ?track= query for public customer tracking
  const urlParams = new URLSearchParams(window.location.search);
  const trackQuery = urlParams.get('track');

  const isRestrictedWorker = currentUser && ['Karyawan Jahit', 'Karyawan Sablon', 'Karyawan Bordir', 'Vendor'].includes(currentUser.role);

  useEffect(() => {
    if (isRestrictedWorker && !['spk', 'kanban'].includes(activeTab)) {
      setActiveTab('spk');
    }
  }, [currentUser, activeTab, isRestrictedWorker]);

  // If customer accesses via public tracking link ?track=...
  if (trackQuery && !currentUser) {
    return (
      <PublicTrackingPortal 
        initialSearchQuery={trackQuery}
        isStandalonePublic={true}
      />
    );
  }

  // Handle safe tab navigation
  const handleNavigate = (tab: string) => {
    if (isRestrictedWorker && !['spk', 'kanban'].includes(tab)) {
      setActiveTab('spk');
      return;
    }
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  // If user is logged out, display dedicated Login Screen
  if (!currentUser) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      
      {/* Top Header */}
      <Header 
        onOpenSearchModal={() => setIsSearchModalOpen(true)}
        onOpenMasterAccountsModal={() => setIsMasterAccountsOpen(true)}
        onOpenCompanyProfileModal={() => setIsCompanyProfileOpen(true)}
        onToggleMobileMenu={() => setIsMobileMenuOpen(prev => !prev)}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar 
          activeTab={activeTab as any} 
          setActiveTab={handleNavigate as any} 
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          onOpenCompanyProfileModal={() => setIsCompanyProfileOpen(true)}
        />

        {/* Main Workspace Content Area */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {!isRestrictedWorker && activeTab === 'dashboard' && <Dashboard onNavigate={handleNavigate} />}
          {!isRestrictedWorker && activeTab === 'quotations' && <QuotationModule onNavigate={handleNavigate} />}
          {!isRestrictedWorker && activeTab === 'projects' && <ProjectManagement onNavigate={handleNavigate} />}
          {!isRestrictedWorker && activeTab === 'sales-orders' && <SalesOrderModule onNavigate={handleNavigate} />}
          {!isRestrictedWorker && activeTab === 'invoices' && <InvoiceModule />}
          {activeTab === 'spk' && <SPKModule />}
          {activeTab === 'kanban' && <ProductionKanban />}
          {currentUser?.role === 'Owner' && activeTab === 'progress-update' && <ProgressUpdateModule />}
          {currentUser?.role === 'Owner' && activeTab === 'tracking-portal' && <PublicTrackingPortal initialSearchQuery={trackQuery || ''} />}
          {!isRestrictedWorker && activeTab === 'bom-purchasing' && <BOMPurchasing />}
          {!isRestrictedWorker && activeTab === 'inventory' && <InventoryModule />}
          {!isRestrictedWorker && activeTab === 'finance' && <FinanceModule />}
          {!isRestrictedWorker && (activeTab === 'hpp-profit' || activeTab === 'hpp-calculator') && <HPPCalculator />}
          {!isRestrictedWorker && activeTab === 'crm' && <CRMModule />}
          {!isRestrictedWorker && activeTab === 'vendors' && <VendorModule />}
        </main>
      </div>

      {/* Modals */}
      <GlobalSearchModal 
        isOpen={isSearchModalOpen} 
        onClose={() => setIsSearchModalOpen(false)} 
        onNavigate={handleNavigate}
      />

      <MasterAccountsModal
        isOpen={isMasterAccountsOpen}
        onClose={() => setIsMasterAccountsOpen(false)}
      />

      <CompanyProfileModal
        isOpen={isCompanyProfileOpen}
        onClose={() => setIsCompanyProfileOpen(false)}
      />

      <SPKDirectViewerModal />

    </div>
  );
};

export default function App() {
  return (
    <ERPProvider>
      <MainLayout />
    </ERPProvider>
  );
}
