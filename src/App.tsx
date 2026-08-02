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
import { LiveChatModule } from './components/LiveChatModule';
import { CompanyLandingPage } from './components/CompanyLandingPage';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { MasterAccountsModal } from './components/MasterAccountsModal';
import { CompanyProfileModal } from './components/CompanyProfileModal';
import { SPKDirectViewerModal } from './components/SPKDirectViewerModal';
import { LoginScreen } from './components/LoginScreen';
import { getFonnteSettings, runAutomatedDailyVendorBroadcast } from './utils/fonnte';

const MainLayout: React.FC = () => {
  const { currentUser, vendors, spks, projects, kanbanStages } = useERP();
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isMasterAccountsOpen, setIsMasterAccountsOpen] = useState(false);
  const [isCompanyProfileOpen, setIsCompanyProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Automated 00:00 WIB Daily Vendor Reminder Schedule
  useEffect(() => {
    const checkAndRunDailyVendorReminders = () => {
      const fonnteConfig = getFonnteSettings();
      if (!fonnteConfig.autoVendorDailyReminder) return;

      // Get current date string in WIB (Asia/Jakarta)
      const options: Intl.DateTimeFormatOptions = { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' };
      const formatter = new Intl.DateTimeFormat('en-CA', options);
      const todayWib = formatter.format(new Date()); // YYYY-MM-DD

      const lastRun = localStorage.getItem('savz_last_daily_vendor_reminder_date');
      if (lastRun !== todayWib) {
        runAutomatedDailyVendorBroadcast(vendors, spks, projects, kanbanStages)
          .then(logs => {
            if (logs.length > 0) {
              localStorage.setItem('savz_last_daily_vendor_reminder_date', todayWib);
              console.log('[Auto-WA 00:00 WIB] Vendor daily reminders dispatched:', logs);
            }
          })
          .catch(err => console.error('[Auto-WA 00:00 WIB] Error:', err));
      }
    };

    checkAndRunDailyVendorReminders();
    const intervalId = setInterval(checkAndRunDailyVendorReminders, 2 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, [vendors, spks, projects, kanbanStages]);

  // Check if URL has ?track= query for public customer tracking
  const urlParams = new URLSearchParams(window.location.search);
  const trackQuery = urlParams.get('track');

  const isRestrictedWorker = currentUser && ['Karyawan Jahit', 'Karyawan Sablon', 'Karyawan Bordir', 'Vendor'].includes(currentUser.role);

  useEffect(() => {
    if (isRestrictedWorker && !['spk', 'kanban', 'live-chat', 'landing-page'].includes(activeTab)) {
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
    if (isRestrictedWorker && !['spk', 'kanban', 'live-chat', 'landing-page'].includes(tab)) {
      setActiveTab('spk');
      return;
    }
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  // If user is logged out, display default Web Utama (Company Landing Page) or Login Screen when requested
  if (!currentUser) {
    if (activeTab === 'login') {
      return (
        <LoginScreen 
          onBackToLanding={() => setActiveTab('landing-page')}
        />
      );
    }
    return (
      <CompanyLandingPage 
        onOpenERP={() => setActiveTab('login')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      
      {/* Top Header */}
      <Header 
        onOpenSearchModal={() => setIsSearchModalOpen(true)}
        onOpenMasterAccountsModal={() => setIsMasterAccountsOpen(true)}
        onOpenCompanyProfileModal={() => setIsCompanyProfileOpen(true)}
        onToggleMobileMenu={() => setIsMobileMenuOpen(prev => !prev)}
        onNavigateToTab={handleNavigate}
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
        <main className={`flex-1 overflow-y-auto ${activeTab === 'landing-page' ? 'p-0 max-w-full' : 'p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto'} w-full`}>
          {!isRestrictedWorker && activeTab === 'dashboard' && <Dashboard onNavigate={handleNavigate} />}
          {!isRestrictedWorker && activeTab === 'quotations' && <QuotationModule onNavigate={handleNavigate} />}
          {!isRestrictedWorker && activeTab === 'projects' && <ProjectManagement onNavigate={handleNavigate} />}
          {!isRestrictedWorker && activeTab === 'sales-orders' && <SalesOrderModule onNavigate={handleNavigate} />}
          {!isRestrictedWorker && activeTab === 'invoices' && <InvoiceModule />}
          {activeTab === 'spk' && <SPKModule />}
          {activeTab === 'kanban' && <ProductionKanban />}
          {activeTab === 'live-chat' && <LiveChatModule />}
          {activeTab === 'landing-page' && (
            <CompanyLandingPage 
              onOpenERP={() => handleNavigate('dashboard')}
            />
          )}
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
