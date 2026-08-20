import React, { useState } from 'react';
import { 
  FixedAsset, 
  DebtItem, 
  BankAccount, 
  Project, 
  SPK, 
  InventoryItem,
  FinanceTransaction, 
  TransactionCategory,
  ProjectFinancialSummary,
  DatabaseAuditResult,
  isIncomeTransaction
} from '../types';
import { 
  Scale, 
  Wrench, 
  HandCoins, 
  Plus, 
  CheckCircle2, 
  X, 
  Building2, 
  Wallet, 
  Coins, 
  ShieldAlert, 
  ArrowUpRight, 
  ArrowDownRight, 
  Layers, 
  Truck, 
  FileText,
  DollarSign,
  TrendingUp,
  CreditCard,
  UserCheck,
  BarChart3,
  Printer,
  ChevronRight,
  Search,
  PieChart,
  Users,
  AlertCircle,
  Clock,
  RefreshCw,
  CheckCheck,
  Sparkles,
  ExternalLink,
  Edit3
} from 'lucide-react';
import { downloadCategoryEvaluationPDF, downloadNeracaPDF } from '../utils/financePdf';

interface NeracaViewProps {
  bankAccounts: BankAccount[];
  fixedAssets: FixedAsset[];
  debts: DebtItem[];
  projects: Project[];
  spks: SPK[];
  inventory: InventoryItem[];
  getAccountBalance: (bankName: string) => number;
  formatIDR: (val: number) => void | string;
  openQuickOwnerLoanModal: () => void;
  openAssetModal: () => void;
}

export const NeracaView: React.FC<NeracaViewProps> = ({
  bankAccounts,
  fixedAssets,
  debts,
  projects,
  spks,
  inventory,
  getAccountBalance,
  formatIDR,
  openQuickOwnerLoanModal,
  openAssetModal
}) => {
  // Aset Lancar / Liquid
  const totalLiquidCash = bankAccounts.reduce((sum, b) => sum + getAccountBalance(b.name), 0);
  const totalInventoryVal = inventory.reduce((sum, item) => sum + (item.currentStock * item.avgUnitPrice), 0);
  const totalProjectReceivables = projects.reduce((sum, p) => sum + Math.max(0, (p.totalSellingPrice || 0) - (p.paidDP || 0) - (p.paidFinal || 0)), 0);
  const manualPiutang = debts
    .filter(d => (d.type === 'PIUTANG_CUSTOMER' || d.type === 'PIUTANG_LAINNYA') && d.status === 'Belum Lunas')
    .reduce((sum, d) => sum + d.remainingAmount, 0);
  
  const totalAsetLancar = totalLiquidCash + totalInventoryVal + totalProjectReceivables + manualPiutang;

  // Aset Tetap / Mesin & Peralatan
  const totalFixedAssetsCost = fixedAssets
    .filter(f => f.status !== 'Dijual / Afkir')
    .reduce((sum, f) => sum + f.purchasePrice, 0);

  const totalAssets = totalAsetLancar + totalFixedAssetsCost;

  // Kewajiban / Hutang
  const totalOwnerLoans = debts
    .filter(d => d.type === 'HUTANG_PEMILIK' && d.status === 'Belum Lunas')
    .reduce((sum, d) => sum + d.remainingAmount, 0);

  const totalVendorSPKDebt = spks
    .filter(s => s.status !== 'Completed')
    .reduce((sum, s) => sum + Math.max(0, (s.totalBudget || 0) - (s.paidAmount || 0)), 0);

  const totalSupplierDebts = debts
    .filter(d => d.type !== 'HUTANG_PEMILIK' && !d.type.startsWith('PIUTANG') && d.status === 'Belum Lunas')
    .reduce((sum, d) => sum + d.remainingAmount, 0);

  const totalLiabilities = totalOwnerLoans + totalVendorSPKDebt + totalSupplierDebts;

  // Ekuitas / Modal Bersih
  const netEquity = totalAssets - totalLiabilities;

  return (
    <div className="space-y-6">
      {/* Executive Neraca Banner */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest block mb-1">
              FINANCIAL BALANCE SHEET • SAVZ ERP
            </span>
            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Scale className="w-6 h-6 text-amber-400" />
              Laporan Posisi Keuangan & Neraca
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Sinkronisasi realtime antara Kas & Bank, Nilai Stok Material, Piutang Customer, Nilai Mesin Jahit/Bordir (Aset Mati), serta Pinjaman Pemilik & Hutang Vendor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={openQuickOwnerLoanModal}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg border border-indigo-400/30 flex items-center gap-2 transition-all"
            >
              <HandCoins className="w-4 h-4 text-amber-300" />
              <span>+ Hutang & Piutang</span>
            </button>
            <button
              onClick={openAssetModal}
              className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg border border-purple-400/30 flex items-center gap-2 transition-all"
            >
              <Wrench className="w-4 h-4 text-amber-300" />
              <span>+ Catat Mesin Baru</span>
            </button>
            <button
              onClick={() => downloadNeracaPDF(bankAccounts, fixedAssets, debts, projects, spks, inventory)}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg flex items-center gap-2 transition-all cursor-pointer"
              title="Download PDF Laporan Posisi Keuangan & Neraca"
            >
              <Printer className="w-4 h-4 text-slate-950" />
              <span>Cetak PDF Neraca</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Cards Top */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-800">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase block">1. Total Aset Lancar (Hidup)</span>
            <div className="text-xl font-black text-emerald-400 mt-1">{formatIDR(totalAsetLancar)}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">Kas/Bank + Gudang + Piutang</span>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase block">2. Total Aset Tetap (Mati/Mesin)</span>
            <div className="text-xl font-black text-purple-400 mt-1">{formatIDR(totalFixedAssetsCost)}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">{fixedAssets.length} Mesin & Peralatan Workshop</span>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase block">3. Total Kewajiban (Hutang)</span>
            <div className="text-xl font-black text-rose-400 mt-1">{formatIDR(totalLiabilities)}</div>
            <span className="text-[10px] text-slate-500 mt-1 block">Pinjaman Pemilik + Vendor + Supplier</span>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-amber-500/30 bg-amber-500/5">
            <span className="text-[10px] font-mono text-amber-400 uppercase block font-bold">4. Ekuitas / Modal Bersih</span>
            <div className="text-xl font-black text-amber-400 mt-1">{formatIDR(netEquity)}</div>
            <span className="text-[10px] text-slate-400 mt-1 block">Total Aset - Total Kewajiban</span>
          </div>
        </div>
      </div>

      {/* Detailed Balance Sheet Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT COLUMN: AKTIVA / ASET */}
        <div className="space-y-6">
          {/* Aset Lancar */}
          <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-400" />
                A. ASET LANCAR / LIKUID ({formatIDR(totalAsetLancar)})
              </h3>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-bold">
                SIAP PAKAI
              </span>
            </div>

            <div className="space-y-3 text-xs">
              {/* Bank Balances */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <div className="flex justify-between font-bold text-slate-200 mb-2">
                  <span>Kas & Rekening Bank</span>
                  <span className="text-emerald-400 font-mono">{formatIDR(totalLiquidCash)}</span>
                </div>
                <div className="space-y-1.5 pt-2 border-t border-slate-800 text-slate-400 font-mono text-[11px]">
                  {bankAccounts.map(b => (
                    <div key={b.id} className="flex justify-between">
                      <span>• {b.name} ({b.bankName})</span>
                      <span className="text-slate-200">{formatIDR(getAccountBalance(b.name))}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Inventory Stock */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex justify-between items-center">
                <div>
                  <span className="font-bold text-slate-200 block">Nilai Stok Material & Gudang</span>
                  <span className="text-[10px] text-slate-400">Terkalkulasi otomatis dari persediaan bahan baku</span>
                </div>
                <span className="text-amber-400 font-mono font-bold text-sm">{formatIDR(totalInventoryVal)}</span>
              </div>

              {/* Receivables */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between font-bold text-slate-200">
                  <span>Piutang Customer (Unpaid Orders)</span>
                  <span className="text-blue-400 font-mono">{formatIDR(totalProjectReceivables + manualPiutang)}</span>
                </div>
                <div className="text-[11px] text-slate-400 space-y-1 font-mono pt-1 border-t border-slate-800">
                  <div className="flex justify-between">
                    <span>• Sisa Tagihan Project Customer ({projects.filter(p => (p.totalSellingPrice||0) > (p.paidDP||0)+(p.paidFinal||0)).length} Order)</span>
                    <span>{formatIDR(totalProjectReceivables)}</span>
                  </div>
                  {manualPiutang > 0 && (
                    <div className="flex justify-between">
                      <span>• Piutang Lainnya / Customer Manual</span>
                      <span>{formatIDR(manualPiutang)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Aset Tetap / Mesin */}
          <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Wrench className="w-4 h-4 text-purple-400" />
                B. ASET TETAP & MESIN PRODUKSI ({formatIDR(totalFixedAssetsCost)})
              </h3>
              <button
                onClick={openAssetModal}
                className="text-[11px] text-purple-400 hover:underline font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Beli Mesin</span>
              </button>
            </div>

            <div className="space-y-2">
              {fixedAssets.length === 0 ? (
                <div className="text-center py-6 text-slate-500 text-xs bg-slate-950 rounded-xl border border-slate-800">
                  Belum ada daftar mesin / aset tetap yang dicatat. Klik "+ Catat Mesin Baru" untuk menambah mesin jahit / bordir.
                </div>
              ) : (
                fixedAssets.map(fa => (
                  <div key={fa.id} className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-white text-xs">{fa.name}</h4>
                      <span className="text-[10px] text-slate-400">{fa.category} • Beli: {fa.purchaseDate} • Masa: {fa.usefulLifeYears} thn</span>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-purple-300 text-xs">{formatIDR(fa.purchasePrice)}</div>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {fa.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PASIVA / KEWAJIBAN & EKUITAS */}
        <div className="space-y-6">
          {/* Kewajiban / Hutang */}
          <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <HandCoins className="w-4 h-4 text-rose-400" />
                C. KEWAJIBAN & HUTANG USAHA ({formatIDR(totalLiabilities)})
              </h3>
              <button
                onClick={openQuickOwnerLoanModal}
                className="text-[11px] text-indigo-400 hover:underline font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Hutang & Piutang</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Owner Loans */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-indigo-500/30 bg-indigo-500/5">
                <div className="flex justify-between font-bold text-white mb-1">
                  <span className="flex items-center gap-1.5 text-indigo-300">
                    <UserCheck className="w-3.5 h-3.5" />
                    Pinjaman Pemilik (Owner Capital Loan)
                  </span>
                  <span className="text-indigo-400 font-mono">{formatIDR(totalOwnerLoans)}</span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Dana segar disuntikkan pemilik untuk pembukaan workshop, pembelian/pengangkutan mesin.
                </p>
                {debts.filter(d => d.type === 'HUTANG_PEMILIK').map(d => (
                  <div key={d.id} className="mt-2 pt-2 border-t border-slate-800 flex justify-between text-[11px] font-mono">
                    <span className="text-slate-300">{d.title}</span>
                    <span className="text-amber-400 font-bold">{formatIDR(d.remainingAmount)}</span>
                  </div>
                ))}
              </div>

              {/* Vendor & SPK Debt */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between font-bold text-slate-200">
                  <span>Hutang Vendor Jahit/Sablon (Unpaid SPKs)</span>
                  <span className="text-rose-400 font-mono">{formatIDR(totalVendorSPKDebt)}</span>
                </div>
                <div className="text-[10px] text-slate-400">
                  Kewajiban pembayaran ongkos kerja CMT & Vendor Sablon pada SPK aktif.
                </div>
              </div>

              {/* Supplier & Other Debts */}
              {totalSupplierDebts > 0 && (
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-200 block">Hutang Supplier Material & Bank</span>
                    <span className="text-[10px] text-slate-400">Kewajiban kain, benang, & kredit usaha</span>
                  </div>
                  <span className="text-rose-400 font-mono font-bold">{formatIDR(totalSupplierDebts)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Ekuitas & Balance Verification */}
          <div className="bg-slate-900 p-5 rounded-2xl border border-amber-500/30 space-y-4 bg-gradient-to-br from-slate-900 to-amber-950/20">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-amber-400 text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                D. PERSAMAAN AKUNTANSI & EKUITAS
              </h3>
              <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 font-bold">
                ASET = PASIVA
              </span>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <div className="flex justify-between items-center p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-slate-400">Total Aset (Lancar + Tetap):</span>
                <span className="text-white font-bold">{formatIDR(totalAssets)}</span>
              </div>

              <div className="flex justify-between items-center p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-slate-400">Total Kewajiban (Hutang):</span>
                <span className="text-rose-400 font-bold">{formatIDR(totalLiabilities)}</span>
              </div>

              <div className="flex justify-between items-center p-3 bg-amber-500/10 rounded-xl border border-amber-500/30">
                <span className="text-amber-300 font-bold">Ekuitas Modal Bersih:</span>
                <span className="text-amber-400 font-black text-base">{formatIDR(netEquity)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 2. HUTANG & PIUTANG VIEW (ENHANCED UNPAID ACCUMULATION)
// ==========================================
interface HutangPiutangViewProps {
  debts: DebtItem[];
  projects?: Project[];
  spks?: SPK[];
  bankAccounts: BankAccount[];
  formatIDR: (val: number) => void | string;
  openQuickOwnerLoanModal: () => void;
  openDebtModal: () => void;
  onOpenPayDebt: (debt: DebtItem) => void;
  onDeleteDebt: (id: string) => void;
  recordDPPayment?: (projectId: string, amount: number, account: any, date: string, notes?: string) => void;
  recordFinalPayment?: (projectId: string, amount: number, account: any, date: string, notes?: string) => void;
  recordSPKPayment?: (spkId: string, amount: number, account: any, date: string, notes?: string) => void;
  getProjectFinancialSummary?: (projectId: string) => ProjectFinancialSummary;
}

export const HutangPiutangView: React.FC<HutangPiutangViewProps> = ({
  debts,
  projects = [],
  spks = [],
  bankAccounts,
  formatIDR,
  openQuickOwnerLoanModal,
  openDebtModal,
  onOpenPayDebt,
  onDeleteDebt,
  recordDPPayment,
  recordFinalPayment,
  recordSPKPayment,
  getProjectFinancialSummary
}) => {
  const [subTab, setSubTab] = useState<'all' | 'customer' | 'vendor' | 'debts'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals for Customer & Vendor Payments
  const [isCustModalOpen, setIsCustModalOpen] = useState(false);
  const [selectedCustProject, setSelectedCustProject] = useState<Project | null>(null);
  const [custPayType, setCustPayType] = useState<'DP' | 'PELUNASAN'>('DP');
  const [custPayAmount, setCustPayAmount] = useState<number>(0);
  const [custPayAccount, setCustPayAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [custPayDate, setCustPayDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [custPayNotes, setCustPayNotes] = useState<string>('');

  const [isSPKModalOpen, setIsSPKModalOpen] = useState(false);
  const [selectedSPK, setSelectedSPK] = useState<SPK | null>(null);
  const [spkPayAmount, setSPKPayAmount] = useState<number>(0);
  const [spkPayAccount, setSPKPayAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [spkPayDate, setSPKPayDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [spkPayNotes, setSPKPayNotes] = useState<string>('');

  // 1. Calculate Customer Receivables (Unpaid Sales Orders)
  const allUnpaidProjects = projects.filter(p => {
    if (p.status === 'Cancelled') return false;
    if (getProjectFinancialSummary) {
      const summary = getProjectFinancialSummary(p.id);
      return summary.remainingBalance > 0;
    }
    const selling = p.totalSellingPrice || 0;
    const paid = (p.paidDP || 0) + (p.paidFinal || 0);
    return selling > paid;
  });

  const filteredUnpaidProjects = allUnpaidProjects.filter(p => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (p.customerName || '').toLowerCase().includes(q) ||
      (p.projectName || '').toLowerCase().includes(q) ||
      (p.salesOrderNo || '').toLowerCase().includes(q)
    );
  });

  const totalPiutangCustomer = allUnpaidProjects.reduce((sum, p) => {
    if (getProjectFinancialSummary) {
      return sum + getProjectFinancialSummary(p.id).remainingBalance;
    }
    const selling = p.totalSellingPrice || 0;
    const paid = (p.paidDP || 0) + (p.paidFinal || 0);
    return sum + Math.max(0, selling - paid);
  }, 0);

  // 2. Calculate Vendor Liabilities (Unpaid SPKs)
  const allUnpaidSPKs = spks.filter(s => {
    if (s.status === 'Cancelled') return false;
    const budget = s.totalBudget || 0;
    const paid = s.paidAmount || 0;
    return budget > paid;
  });

  const filteredUnpaidSPKs = allUnpaidSPKs.filter(s => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (s.vendorName || '').toLowerCase().includes(q) ||
      (s.spkNo || '').toLowerCase().includes(q) ||
      (s.projectName || '').toLowerCase().includes(q)
    );
  });

  const totalHutangVendor = allUnpaidSPKs.reduce((sum, s) => {
    const budget = s.totalBudget || 0;
    const paid = s.paidAmount || 0;
    return sum + Math.max(0, budget - paid);
  }, 0);

  // 3. Manual Debt Items (Owner Loans, Suppliers)
  const ownerLoans = debts.filter(d => d.type === 'HUTANG_PEMILIK');
  const totalOwnerLoans = ownerLoans
    .filter(d => d.status === 'Belum Lunas')
    .reduce((s, d) => s + d.remainingAmount, 0);

  const supplierDebts = debts.filter(d => d.type === 'HUTANG_SUPPLIER' || d.type === 'HUTANG_BANK');
  const totalSupplierDebts = supplierDebts
    .filter(d => d.status === 'Belum Lunas')
    .reduce((s, d) => s + d.remainingAmount, 0);

  const customerManualDebts = debts.filter(d => d.type === 'PIUTANG_CUSTOMER' || d.type === 'PIUTANG_LAINNYA');
  const totalCustomerManualDebts = customerManualDebts
    .filter(d => d.status === 'Belum Lunas')
    .reduce((s, d) => s + d.remainingAmount, 0);

  // Total Net Receivables vs Liabilities
  const totalAllReceivables = totalPiutangCustomer + totalCustomerManualDebts;
  const totalAllLiabilities = totalHutangVendor + totalOwnerLoans + totalSupplierDebts;

  // Handlers for Customer Pay
  const handleOpenCustPay = (proj: Project, type: 'DP' | 'PELUNASAN') => {
    setSelectedCustProject(proj);
    setCustPayType(type);
    const selling = proj.totalSellingPrice || 0;
    const paid = (proj.paidDP || 0) + (proj.paidFinal || 0);
    const remaining = Math.max(0, selling - paid);
    
    if (type === 'DP') {
      setCustPayAmount(proj.paidDP === 0 ? Math.round(selling * 0.5) : remaining);
      setCustPayNotes(`Pembayaran DP Order: ${proj.projectName} (${proj.customerName})`);
    } else {
      setCustPayAmount(remaining);
      setCustPayNotes(`Pelunasan Tagihan Order: ${proj.projectName} (${proj.customerName})`);
    }
    setIsCustModalOpen(true);
  };

  const handleExecuteCustPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustProject) return;

    if (custPayType === 'DP' && recordDPPayment) {
      recordDPPayment(selectedCustProject.id, custPayAmount, custPayAccount, custPayDate, custPayNotes);
    } else if (custPayType === 'PELUNASAN' && recordFinalPayment) {
      recordFinalPayment(selectedCustProject.id, custPayAmount, custPayAccount, custPayDate, custPayNotes);
    }
    setIsCustModalOpen(false);
  };

  // Handlers for SPK Pay
  const handleOpenSPKPay = (spk: SPK) => {
    setSelectedSPK(spk);
    const budget = spk.totalBudget || 0;
    const paid = spk.paidAmount || 0;
    const remaining = Math.max(0, budget - paid);
    setSPKPayAmount(remaining);
    setSPKPayNotes(`Bayar Ongkos Vendor SPK ${spk.spkNo} (${spk.vendorName})`);
    setIsSPKModalOpen(true);
  };

  const handleExecuteSPKPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSPK || !recordSPKPayment) return;

    recordSPKPayment(selectedSPK.id, spkPayAmount, spkPayAccount, spkPayDate, spkPayNotes);
    setIsSPKModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Executive Header Banner */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest block mb-1">
            AKUMULASI HUTANG & PIUTANG • SAVZ ERP
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <HandCoins className="w-6 h-6 text-indigo-400" />
            Monitoring Tagihan Customer & Pengeluaran Terutang
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Rincian transparan siapa saja customer yang belum lunas (sisa berapa), pengeluaran vendor SPK yang belum dibayar, serta pinjaman pemilik & supplier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={openQuickOwnerLoanModal}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md border border-indigo-400/30 flex items-center gap-1.5 transition-all"
          >
            <Coins className="w-4 h-4 text-amber-300" />
            <span>+ Catat Pinjaman Pemilik</span>
          </button>
          <button
            onClick={openDebtModal}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Catat Hutang / Piutang Manual</span>
          </button>
        </div>
      </div>

      {/* 4 Primary Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => setSubTab('customer')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            subTab === 'customer'
              ? 'bg-blue-500/10 border-blue-500 ring-2 ring-blue-500/30'
              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-blue-400 uppercase font-bold">1. Piutang Customer (Unpaid Order)</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300">
              {allUnpaidProjects.length} Project
            </span>
          </div>
          <div className="text-2xl font-black text-blue-400 mt-2">{formatIDR(totalPiutangCustomer)}</div>
          <p className="text-[11px] text-slate-400 mt-1">Sisa tagihan belum lunas dari order berjalan</p>
        </button>

        <button
          onClick={() => setSubTab('vendor')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            subTab === 'vendor'
              ? 'bg-rose-500/10 border-rose-500 ring-2 ring-rose-500/30'
              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-rose-400 uppercase font-bold">2. Hutang Vendor SPK (CMT/Sablon)</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300">
              {allUnpaidSPKs.length} SPK
            </span>
          </div>
          <div className="text-2xl font-black text-rose-400 mt-2">{formatIDR(totalHutangVendor)}</div>
          <p className="text-[11px] text-slate-400 mt-1">Sisa ongkos kerja vendor belum terbayar</p>
        </button>

        <button
          onClick={() => setSubTab('debts')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            subTab === 'debts'
              ? 'bg-indigo-500/10 border-indigo-500 ring-2 ring-indigo-500/30'
              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-indigo-300 uppercase font-bold">3. Pinjaman Pemilik (Owner Loan)</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300">
              {ownerLoans.filter(d => d.status === 'Belum Lunas').length} Record
            </span>
          </div>
          <div className="text-2xl font-black text-indigo-400 mt-2">{formatIDR(totalOwnerLoans)}</div>
          <p className="text-[11px] text-slate-400 mt-1">Suntikan modal segar disektor pemilik</p>
        </button>

        <button
          onClick={() => setSubTab('debts')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            subTab === 'debts'
              ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/30'
              : 'bg-slate-900 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-amber-400 uppercase font-bold">4. Hutang Supplier & Bank</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300">
              {supplierDebts.filter(d => d.status === 'Belum Lunas').length} Item
            </span>
          </div>
          <div className="text-2xl font-black text-amber-400 mt-2">{formatIDR(totalSupplierDebts)}</div>
          <p className="text-[11px] text-slate-400 mt-1">Tagihan kain, aksesoris & kredit usaha</p>
        </button>
      </div>

      {/* Control Bar: Sub-Tabs & Search Filter */}
      <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setSubTab('all')}
            className={`px-3.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              subTab === 'all'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Semua Unpaid ({allUnpaidProjects.length + allUnpaidSPKs.length + ownerLoans.filter(d=>d.status==='Belum Lunas').length})
          </button>
          <button
            onClick={() => setSubTab('customer')}
            className={`px-3.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              subTab === 'customer'
                ? 'bg-blue-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Piutang Customer ({allUnpaidProjects.length})
          </button>
          <button
            onClick={() => setSubTab('vendor')}
            className={`px-3.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              subTab === 'vendor'
                ? 'bg-rose-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Hutang Vendor SPK ({allUnpaidSPKs.length})
          </button>
          <button
            onClick={() => setSubTab('debts')}
            className={`px-3.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              subTab === 'debts'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Modal Pemilik & Supplier ({debts.length})
          </button>
        </div>

        {/* Live Search Input */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Cari Customer, Vendor, No SO/SPK..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-white text-xs rounded-xl pl-9 pr-3 py-2 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* ==========================================
          SECTION A: PIUTANG CUSTOMER (UNPAID ORDERS)
         ========================================== */}
      {(subTab === 'all' || subTab === 'customer') && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm space-y-0">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-400" />
                <span>Daftar Customer Belum Lunas (Piutang Order)</span>
                <span className="text-xs font-mono text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                  {filteredUnpaidProjects.length} Customer / SO
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Rincian nilai order, DP yang diterima, kurang bayar berapa, dan sisa pelunasan.
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 uppercase font-mono">Total Sisa Piutang:</span>
              <div className="text-lg font-black text-blue-400">{formatIDR(totalPiutangCustomer)}</div>
            </div>
          </div>

          {filteredUnpaidProjects.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs">
              {searchQuery ? 'Tidak ada data customer yang cocok dengan pencarian.' : 'Semua customer telah lunas! Tidak ada sisa piutang order.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-3">Customer & Order</th>
                    <th className="p-3">Total Harga Order</th>
                    <th className="p-3">Sudah Dibayar (DP/Final)</th>
                    <th className="p-3">Sisa Tagihan (Kurang Bayar)</th>
                    <th className="p-3">Status Tagihan</th>
                    <th className="p-3 text-right">Aksi Pelunasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {filteredUnpaidProjects.map(proj => {
                    const selling = proj.totalSellingPrice || 0;
                    const paidDP = proj.paidDP || 0;
                    const paidFinal = proj.paidFinal || 0;
                    const paidTotal = paidDP + paidFinal;
                    const remaining = Math.max(0, selling - paidTotal);

                    const isNoDP = paidDP === 0;

                    return (
                      <tr key={proj.id} className="hover:bg-slate-800/50 transition-colors">
                        <td className="p-3">
                          <div className="font-bold text-white text-sm">{proj.customerName || 'Customer Umum'}</div>
                          <div className="text-xs text-amber-400 font-semibold">{proj.projectName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            SO: {proj.salesOrderNo || '-'} • Deadline: {proj.deadline || '-'}
                          </div>
                        </td>

                        <td className="p-3 font-mono text-slate-200 font-bold">
                          {formatIDR(selling)}
                        </td>

                        <td className="p-3 font-mono">
                          <div className="text-emerald-400 font-semibold">{formatIDR(paidTotal)}</div>
                          <div className="text-[10px] text-slate-400">
                            DP: {formatIDR(paidDP)} | Final: {formatIDR(paidFinal)}
                          </div>
                        </td>

                        <td className="p-3 font-mono">
                          <div className="text-base font-black text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/20 inline-block">
                            {formatIDR(remaining)}
                          </div>
                        </td>

                        <td className="p-3">
                          {isNoDP ? (
                            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1 w-fit">
                              <AlertCircle className="w-3 h-3 text-rose-400" />
                              <span>Belum Bayar DP</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 w-fit">
                              <Clock className="w-3 h-3 text-amber-400" />
                              <span>DP Terbayar (Sisa Pelunasan)</span>
                            </span>
                          )}
                        </td>

                        <td className="p-3 text-right space-x-2">
                          {isNoDP && (
                            <button
                              onClick={() => handleOpenCustPay(proj, 'DP')}
                              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow-md flex items-center gap-1 inline-flex cursor-pointer"
                            >
                              <DollarSign className="w-3.5 h-3.5 text-slate-950" />
                              <span>+ Terima DP</span>
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenCustPay(proj, 'PELUNASAN')}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1 inline-flex cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>+ Pelunasan</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==========================================
          SECTION B: HUTANG VENDOR & SPK (UNPAID SPKS)
         ========================================== */}
      {(subTab === 'all' || subTab === 'vendor') && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm space-y-0">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Truck className="w-4 h-4 text-rose-400" />
                <span>Daftar Hutang Vendor SPK (Ongkos CMT/Sablon Belum Bayar)</span>
                <span className="text-xs font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                  {filteredUnpaidSPKs.length} SPK Vendor
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Kewajiban pengeluaran untuk ongkos jahit, sablon, bordir pada SPK aktif yang belum dibayar lunas.
              </p>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 uppercase font-mono">Total Hutang Vendor:</span>
              <div className="text-lg font-black text-rose-400">{formatIDR(totalHutangVendor)}</div>
            </div>
          </div>

          {filteredUnpaidSPKs.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs">
              {searchQuery ? 'Tidak ada data SPK vendor yang cocok dengan pencarian.' : 'Semua SPK vendor telah lunas! Tidak ada kewajiban terutang.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-3">Vendor & Nomor SPK</th>
                    <th className="p-3">Tipe Vendor</th>
                    <th className="p-3">Total Budget SPK</th>
                    <th className="p-3">Sudah Dibayar</th>
                    <th className="p-3">Sisa Hutang Vendor</th>
                    <th className="p-3">Status Bayar</th>
                    <th className="p-3 text-right">Aksi Bayar Vendor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {filteredUnpaidSPKs.map(spk => {
                    const budget = spk.totalBudget || 0;
                    const paid = spk.paidAmount || 0;
                    const remaining = Math.max(0, budget - paid);

                    return (
                      <tr key={spk.id} className="hover:bg-slate-800/50 transition-colors">
                        <td className="p-3">
                          <div className="font-bold text-white text-sm">{spk.vendorName || 'Vendor CMT'}</div>
                          <div className="text-xs text-slate-300 font-mono">
                            SPK: <strong className="text-amber-400">{spk.spkNo}</strong>
                          </div>
                          <div className="text-[10px] text-slate-400 truncate max-w-[200px]">
                            Project: {spk.projectName}
                          </div>
                        </td>

                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-300 border border-purple-500/20">
                            {spk.vendorType || 'Vendor CMT'}
                          </span>
                        </td>

                        <td className="p-3 font-mono text-slate-200 font-bold">
                          {formatIDR(budget)}
                        </td>

                        <td className="p-3 font-mono text-emerald-400 font-semibold">
                          {formatIDR(paid)}
                        </td>

                        <td className="p-3 font-mono">
                          <div className="text-base font-black text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/20 inline-block">
                            {formatIDR(remaining)}
                          </div>
                        </td>

                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            paid > 0 ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'
                          }`}>
                            {paid > 0 ? 'Terbayar Sebagian' : 'Belum Dibayar'}
                          </span>
                        </td>

                        <td className="p-3 text-right">
                          <button
                            onClick={() => handleOpenSPKPay(spk)}
                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1 inline-flex cursor-pointer"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>Bayar Vendor SPK</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==========================================
          SECTION C: PINJAMAN PEMILIK & HUTANG MANUAL
         ========================================== */}
      {(subTab === 'all' || subTab === 'debts') && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Coins className="w-4 h-4 text-indigo-400" />
                <span>Buku Pinjaman Pemilik, Supplier & Hutang Bank ({debts.length})</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Catatan manual pinjaman modal segar pemilik, hutang bahan kain supplier, dan kredit bank.
              </p>
            </div>
            <button
              onClick={openDebtModal}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Catat Baru</span>
            </button>
          </div>

          {debts.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              Belum ada catatan hutang/piutang manual. Klik "+ Catat Baru" untuk menambah suntikan modal pemilik atau hutang supplier.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 text-slate-400 font-mono uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="p-3">Judul & Pihak Terkait</th>
                    <th className="p-3">Kategori Tipe</th>
                    <th className="p-3">Awal (Pencairan)</th>
                    <th className="p-3">Terbayar</th>
                    <th className="p-3">Sisa Kewajiban</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {debts.map(d => {
                    const isOwner = d.type === 'HUTANG_PEMILIK';
                    const isPiutang = d.type.startsWith('PIUTANG');
                    return (
                      <tr key={d.id} className="hover:bg-slate-800/50">
                        <td className="p-3">
                          <div className="font-bold text-white">{d.title}</div>
                          <div className="text-[10px] text-slate-400">{d.counterparty} {d.notes ? `• ${d.notes}` : ''}</div>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            isOwner ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                            isPiutang ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                            'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          }`}>
                            {d.type.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-3 font-mono">{formatIDR(d.initialAmount)}</td>
                        <td className="p-3 font-mono text-emerald-400">{formatIDR(d.paidAmount)}</td>
                        <td className="p-3 font-mono font-bold text-amber-400">{formatIDR(d.remainingAmount)}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            d.status === 'Lunas' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                          }`}>
                            {d.status}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-2">
                          {d.status !== 'Lunas' && (
                            <button
                              onClick={() => onOpenPayDebt(d)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <DollarSign className="w-3 h-3" />
                              <span>{isPiutang ? 'Terima Bayar' : 'Bayar'}</span>
                            </button>
                          )}
                          <button
                            onClick={() => onDeleteDebt(d.id)}
                            className="px-2 py-1 bg-slate-800 hover:bg-rose-900/50 text-slate-400 hover:text-rose-400 rounded-lg text-[11px] cursor-pointer"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==========================================
          MODAL A: RECORD CUSTOMER PAYMENT (DP / FINAL)
         ========================================== */}
      {isCustModalOpen && selectedCustProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  Terima Pembayaran Customer
                </h3>
                <p className="text-xs text-slate-400">{selectedCustProject.projectName} ({selectedCustProject.customerName})</p>
              </div>
              <button onClick={() => setIsCustModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteCustPay} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Tipe Pembayaran</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCustPayType('DP');
                      const selling = selectedCustProject.totalSellingPrice || 0;
                      const paid = (selectedCustProject.paidDP || 0) + (selectedCustProject.paidFinal || 0);
                      setCustPayAmount(selectedCustProject.paidDP === 0 ? Math.round(selling * 0.5) : Math.max(0, selling - paid));
                    }}
                    className={`py-2 px-3 rounded-xl font-bold border text-center transition-all cursor-pointer ${
                      custPayType === 'DP'
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-950 text-slate-400 border-slate-800'
                    }`}
                  >
                    DP Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustPayType('PELUNASAN');
                      const selling = selectedCustProject.totalSellingPrice || 0;
                      const paid = (selectedCustProject.paidDP || 0) + (selectedCustProject.paidFinal || 0);
                      setCustPayAmount(Math.max(0, selling - paid));
                    }}
                    className={`py-2 px-3 rounded-xl font-bold border text-center transition-all cursor-pointer ${
                      custPayType === 'PELUNASAN'
                        ? 'bg-emerald-500 text-white border-emerald-400'
                        : 'bg-slate-950 text-slate-400 border-slate-800'
                    }`}
                  >
                    Pelunasan Final
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Nominal Pembayaran (Rp)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={custPayAmount}
                  onChange={(e) => setCustPayAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-white font-mono text-base font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Masuk Rekening / Kas</label>
                <select
                  required
                  value={custPayAccount}
                  onChange={(e) => setCustPayAccount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500 font-semibold"
                >
                  {bankAccounts.map(b => (
                    <option key={b.id} value={b.name}>{b.name} ({b.bankName})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Tanggal Terima Transaksi</label>
                <input
                  type="date"
                  required
                  value={custPayDate}
                  onChange={(e) => setCustPayDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Catatan Transaksi</label>
                <input
                  type="text"
                  value={custPayNotes}
                  onChange={(e) => setCustPayNotes(e.target.value)}
                  placeholder="Keterangan pembayaran DP/Pelunasan..."
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCustModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-lg"
                >
                  Simpan Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL B: RECORD SPK VENDOR PAYMENT
         ========================================== */}
      {isSPKModalOpen && selectedSPK && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-rose-400" />
                  Bayar Vendor SPK
                </h3>
                <p className="text-xs text-slate-400">{selectedSPK.spkNo} ({selectedSPK.vendorName})</p>
              </div>
              <button onClick={() => setIsSPKModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteSPKPay} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Nominal Pembayaran ke Vendor (Rp)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={spkPayAmount}
                  onChange={(e) => setSPKPayAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-white font-mono text-base font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Sumber Rekening / Kas Out</label>
                <select
                  required
                  value={spkPayAccount}
                  onChange={(e) => setSPKPayAccount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500 font-semibold"
                >
                  {bankAccounts.map(b => (
                    <option key={b.id} value={b.name}>{b.name} ({b.bankName})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Tanggal Pembayaran</label>
                <input
                  type="date"
                  required
                  value={spkPayDate}
                  onChange={(e) => setSPKPayDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Catatan Transaksi</label>
                <input
                  type="text"
                  value={spkPayNotes}
                  onChange={(e) => setSPKPayNotes(e.target.value)}
                  placeholder="Keterangan pembayaran ongkos vendor..."
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSPKModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs shadow-lg"
                >
                  Simpan Pembayaran Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 3. ASET TETAP & MESIN VIEW
// ==========================================
interface AsetTetapViewProps {
  fixedAssets: FixedAsset[];
  formatIDR: (val: number) => void | string;
  openAssetModal: () => void;
  onDeleteAsset: (id: string) => void;
  onUpdateAsset?: (id: string, updates: Partial<FixedAsset>) => void;
}

export const AsetTetapView: React.FC<AsetTetapViewProps> = ({
  fixedAssets,
  formatIDR,
  openAssetModal,
  onDeleteAsset,
  onUpdateAsset
}) => {
  const totalVal = fixedAssets
    .filter(f => f.status !== 'Dijual / Afkir')
    .reduce((sum, f) => sum + f.purchasePrice, 0);

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-purple-400" />
            Master Mesin & Aset Tetap Workshop (Fixed Assets)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Pencatatan inventaris mesin jahit, mesin bordir, mesin obras, kendaraan, & bangunan konveksi.
          </p>
        </div>

        <button
          onClick={openAssetModal}
          className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-md border border-purple-400/30 flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4 text-amber-300" />
          <span>+ Beli / Tambah Mesin Baru</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
          <span className="text-[10px] font-mono text-slate-400 uppercase block">Total Nilai Perolehan Mesin</span>
          <div className="text-xl font-black text-purple-400 mt-1">{formatIDR(totalVal)}</div>
          <span className="text-[10px] text-slate-500 mt-1 block">Aset Mati / Fixed Asset</span>
        </div>

        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
          <span className="text-[10px] font-mono text-slate-400 uppercase block">Jumlah Unit Aktif</span>
          <div className="text-xl font-black text-emerald-400 mt-1">
            {fixedAssets.filter(f => f.status === 'Aktif').length} Unit
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Siap Produksi</span>
        </div>

        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
          <span className="text-[10px] font-mono text-slate-400 uppercase block">Mesin Perbaikan / Perlu Service</span>
          <div className="text-xl font-black text-amber-400 mt-1">
            {fixedAssets.filter(f => f.status === 'Rusak / Perbaikan').length} Unit
          </div>
          <span className="text-[10px] text-slate-500 mt-1 block">Maintenance</span>
        </div>
      </div>

      {/* Asset List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {fixedAssets.map(asset => (
          <div key={asset.id} className="bg-slate-900 p-4 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono text-purple-400 uppercase font-bold block">{asset.category}</span>
                <h3 className="font-bold text-white text-sm mt-0.5">{asset.name}</h3>
              </div>
              <select
                value={asset.status}
                onChange={(e) => onUpdateAsset && onUpdateAsset(asset.id, { status: e.target.value as any })}
                className={`px-2 py-0.5 rounded text-[10px] font-bold border focus:outline-none bg-slate-950 cursor-pointer ${
                  asset.status === 'Aktif' ? 'text-emerald-400 border-emerald-500/30' :
                  asset.status === 'Rusak / Perbaikan' ? 'text-amber-400 border-amber-500/30' :
                  'text-rose-400 border-rose-500/30'
                }`}
              >
                <option value="Aktif">Aktif</option>
                <option value="Rusak / Perbaikan">Rusak / Perbaikan</option>
                <option value="Dijual / Afkir">Dijual / Afkir</option>
              </select>
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
              <span className="text-slate-400">Harga Perolehan:</span>
              <span className="font-mono font-bold text-purple-300">{formatIDR(asset.purchasePrice)}</span>
            </div>

            <div className="text-[11px] text-slate-400 space-y-1 font-mono">
              <div>Tanggal Beli: {asset.purchaseDate}</div>
              <div>Masa Manfaat: {asset.usefulLifeYears} Tahun</div>
              {asset.fundingAccount && <div>Sumber Dana: {asset.fundingAccount}</div>}
              {asset.notes && <div className="italic text-slate-500 mt-1">{asset.notes}</div>}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
              <span className="text-[10px] text-slate-500">Status Aset di DB</span>
              <button
                onClick={() => onDeleteAsset(asset.id)}
                className="text-[11px] text-rose-400 hover:underline font-semibold"
              >
                Hapus Mesin
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 4. MODALS (DEBT MODAL, DEBT PAY MODAL, ASSET MODAL)
// ==========================================

interface DebtModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  debtTitle: string; setDebtTitle: (v: string) => void;
  debtType: 'HUTANG_PEMILIK' | 'HUTANG_SUPPLIER' | 'HUTANG_BANK' | 'PIUTANG_CUSTOMER'; setDebtType: (v: any) => void;
  debtCounterparty: string; setDebtCounterparty: (v: string) => void;
  debtAmount: number; setDebtAmount: (v: number) => void;
  debtDepositAccount: string; setDebtDepositAccount: (v: string) => void;
  debtRecordInjection: boolean; setDebtRecordInjection: (v: boolean) => void;
  debtNotes: string; setDebtNotes: (v: string) => void;
  bankAccounts: BankAccount[];
}

export const DebtModal: React.FC<DebtModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  debtTitle, setDebtTitle,
  debtType, setDebtType,
  debtCounterparty, setDebtCounterparty,
  debtAmount, setDebtAmount,
  debtDepositAccount, setDebtDepositAccount,
  debtRecordInjection, setDebtRecordInjection,
  debtNotes, setDebtNotes,
  bankAccounts
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-bold text-white text-base flex items-center gap-2">
            <HandCoins className="w-5 h-5 text-indigo-400" />
            Catat Suntikan Pinjaman Pemilik / Hutang Usaha
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Judul Pinjaman / Hutang *</label>
            <input
              type="text"
              required
              value={debtTitle}
              onChange={(e) => setDebtTitle(e.target.value)}
              placeholder="e.g. Pinjaman Pemilik - Angkut & Beli Mesin Bordir"
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Kategori Tipe *</label>
              <select
                value={debtType}
                onChange={(e) => setDebtType(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:border-indigo-500"
              >
                <option value="HUTANG_PEMILIK">Pinjaman Pemilik (Owner Loan)</option>
                <option value="HUTANG_SUPPLIER">Hutang Supplier Material</option>
                <option value="HUTANG_BANK">Hutang Bank / Modal Usaha</option>
                <option value="PIUTANG_CUSTOMER">Piutang Customer / Tagihan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Pihak Terkait (Kreditur) *</label>
              <input
                type="text"
                required
                value={debtCounterparty}
                onChange={(e) => setDebtCounterparty(e.target.value)}
                placeholder="e.g. Pemilik (Fakhri) / Toko Kain"
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nominal Pinjaman / Awal (Rp) *</label>
            <input
              type="number"
              required
              min={1000}
              value={debtAmount}
              onChange={(e) => setDebtAmount(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-mono font-bold rounded-lg px-3 py-2 text-base focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Rekening Cair / Penerima Dana *</label>
            <select
              value={debtDepositAccount}
              onChange={(e) => setDebtDepositAccount(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 font-semibold"
            >
              {bankAccounts.map(b => (
                <option key={b.id} value={b.name}>{b.name} ({b.bankName})</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl">
            <input
              type="checkbox"
              id="debtRecordInjection"
              checked={debtRecordInjection}
              onChange={(e) => setDebtRecordInjection(e.target.checked)}
              className="rounded bg-slate-950 border-slate-700 text-indigo-500 focus:ring-indigo-500 w-4 h-4"
            />
            <label htmlFor="debtRecordInjection" className="text-xs text-indigo-300 font-medium cursor-pointer">
              Cairkan uang secara otomatis ke saldo rekening terpilih (Catat Pemasukan Realtime)
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Catatan / Keterangan</label>
            <textarea
              rows={2}
              value={debtNotes}
              onChange={(e) => setDebtNotes(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400 text-xs">Batal</button>
            <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md">
              Simpan Pinjaman Modal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface DebtPayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  debtItem: DebtItem | null;
  payAmount: number; setPayAmount: (v: number) => void;
  payAccount: string; setPayAccount: (v: string) => void;
  payDate: string; setPayDate: (v: string) => void;
  payNotes: string; setPayNotes: (v: string) => void;
  bankAccounts: BankAccount[];
  formatIDR: (val: number) => void | string;
}

export const DebtPayModal: React.FC<DebtPayModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  debtItem,
  payAmount, setPayAmount,
  payAccount, setPayAccount,
  payDate, setPayDate,
  payNotes, setPayNotes,
  bankAccounts,
  formatIDR
}) => {
  if (!isOpen || !debtItem) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-bold text-white text-base flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-400" />
            Pelunasan / Bayar: {debtItem.title}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs font-mono space-y-1">
            <div className="text-slate-400">Sisa Kewajiban Belum Lunas:</div>
            <div className="text-amber-400 font-bold text-base">{formatIDR(debtItem.remainingAmount)}</div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nominal Pembayaran (Rp) *</label>
            <input
              type="number"
              required
              min={1000}
              max={debtItem.remainingAmount}
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-700 text-emerald-400 font-mono font-bold rounded-lg px-3 py-2 text-base focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Rekening Sumber Pembayaran *</label>
            <select
              value={payAccount}
              onChange={(e) => setPayAccount(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 font-semibold"
            >
              {bankAccounts.map(b => (
                <option key={b.id} value={b.name}>{b.name} ({b.bankName})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Tanggal *</label>
            <input
              type="date"
              required
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Catatan Pembayaran</label>
            <textarea
              rows={2}
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400 text-xs">Batal</button>
            <button type="submit" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md">
              Proses Pelunasan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AssetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  assetName: string; setAssetName: (v: string) => void;
  assetCategory: any; setAssetCategory: (v: any) => void;
  assetPurchaseDate: string; setAssetPurchaseDate: (v: string) => void;
  assetPurchasePrice: number; setAssetPurchasePrice: (v: number) => void;
  assetUsefulLife: number; setAssetUsefulLife: (v: number) => void;
  assetStatus: any; setAssetStatus: (v: any) => void;
  assetFundingAccount: string; setAssetFundingAccount: (v: string) => void;
  assetRecordExpense: boolean; setAssetRecordExpense: (v: boolean) => void;
  assetNotes: string; setAssetNotes: (v: string) => void;
  bankAccounts: BankAccount[];
}

export const AssetModal: React.FC<AssetModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  assetName, setAssetName,
  assetCategory, setAssetCategory,
  assetPurchaseDate, setAssetPurchaseDate,
  assetPurchasePrice, setAssetPurchasePrice,
  assetUsefulLife, setAssetUsefulLife,
  assetStatus, setAssetStatus,
  assetFundingAccount, setAssetFundingAccount,
  assetRecordExpense, setAssetRecordExpense,
  assetNotes, setAssetNotes,
  bankAccounts
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-bold text-white text-base flex items-center gap-2">
            <Wrench className="w-5 h-5 text-purple-400" />
            Catat Pembelian / Penambahan Mesin Baru
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Mesin / Aset Tetap *</label>
            <input
              type="text"
              required
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              placeholder="e.g. Mesin Jahit Juki / Mesin Bordir Computer"
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Kategori Mesin *</label>
              <select
                value={assetCategory}
                onChange={(e) => setAssetCategory(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500"
              >
                <option value="Mesin Production">Mesin Production</option>
                <option value="Peralatan Workshop">Peralatan Workshop</option>
                <option value="Kendaraan Operasional">Kendaraan Operasional</option>
                <option value="Gedung & Bangunan">Gedung & Bangunan</option>
                <option value="Elektronik & Kantor">Elektronik & Kantor</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Status Mesin *</label>
              <select
                value={assetStatus}
                onChange={(e) => setAssetStatus(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500 font-semibold"
              >
                <option value="Aktif">Aktif (Siap Kerja)</option>
                <option value="Rusak / Perbaikan">Rusak / Perbaikan</option>
                <option value="Dijual / Afkir">Dijual / Afkir</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Harga Perolehan (Rp) *</label>
              <input
                type="number"
                required
                min={1000}
                value={assetPurchasePrice}
                onChange={(e) => setAssetPurchasePrice(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 text-purple-300 font-mono font-bold rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Masa Manfaat (Tahun) *</label>
              <input
                type="number"
                required
                min={1}
                max={20}
                value={assetUsefulLife}
                onChange={(e) => setAssetUsefulLife(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700 text-white font-mono rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Rekening Sumber Dana Pembelian *</label>
            <select
              value={assetFundingAccount}
              onChange={(e) => setAssetFundingAccount(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500 font-semibold"
            >
              {bankAccounts.map(b => (
                <option key={b.id} value={b.name}>{b.name} ({b.bankName})</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl">
            <input
              type="checkbox"
              id="assetRecordExpense"
              checked={assetRecordExpense}
              onChange={(e) => setAssetRecordExpense(e.target.checked)}
              className="rounded bg-slate-950 border-slate-700 text-purple-500 focus:ring-purple-500 w-4 h-4"
            />
            <label htmlFor="assetRecordExpense" className="text-xs text-purple-300 font-medium cursor-pointer">
              Potong saldo rekening terpilih secara otomatis (Catat Transaksi Pengeluaran)
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Catatan Mesin</label>
            <textarea
              rows={2}
              value={assetNotes}
              onChange={(e) => setAssetNotes(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-slate-400 text-xs">Batal</button>
            <button type="submit" className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-md">
              Simpan Mesin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ============================================================================
   LAPORAN EVALUASI BULANAN PER KATEGORI (REVENUE & EXPENSE EVALUATION)
   ============================================================================ */
interface LaporanEvaluasiKategoriViewProps {
  financeTransactions: FinanceTransaction[];
  transactionCategories: TransactionCategory[];
  formatIDR: (val: number) => void | string;
  periodLabel?: string;
}

export const LaporanEvaluasiKategoriView: React.FC<LaporanEvaluasiKategoriViewProps> = ({
  financeTransactions,
  transactionCategories,
  formatIDR,
  periodLabel = 'Periode Terpilih'
}) => {
  const [selectedCatFilter, setSelectedCatFilter] = useState<'ALL' | 'EXPENSE' | 'INCOME'>('EXPENSE');
  const [searchCategory, setSearchCategory] = useState('');
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // Helper map transaction type to standard category name
  const getTxCategoryName = (tx: FinanceTransaction): string => {
    if (tx.category && tx.category.trim() !== '') {
      return tx.category.trim();
    }
    const t = String(tx.type);
    if (t === 'INCOME_DP') return 'Pembayaran PO / DP Customer';
    if (t === 'INCOME_PELUNASAN') return 'Pelunasan PO Customer';
    if (t === 'EXPENSE_MATERIAL') return 'Bahan Baku & Material';
    if (t === 'EXPENSE_VENDOR_JAHIT') return 'Upah Makloon Jahit';
    if (t === 'EXPENSE_VENDOR_BORDIR') return 'Gaji & Upah Bordir';
    if (t === 'EXPENSE_OPERATIONAL') return 'Operasional Workshop';
    if (t === 'EXPENSE_PACKAGING') return 'Packaging & Aksesoris';
    if (t === 'EXPENSE_ONGKIR') return 'Ongkos Kirim & Ekspedisi';
    if (t === 'TRANSFER') return 'Transfer / Internal';
    return 'Expenses Lainnya';
  };

  // Exclude transfer transactions from expense/income evaluation
  const nonTransferTxs = financeTransactions.filter(t => t.type !== 'TRANSFER');

  // Total Income & Expense in period
  const totalIncome = nonTransferTxs
    .filter(t => isIncomeTransaction(t, transactionCategories))
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = nonTransferTxs
    .filter(t => !isIncomeTransaction(t, transactionCategories))
    .reduce((sum, t) => sum + t.amount, 0);

  const netResult = totalIncome - totalExpense;

  // Group Expenses by Category
  const expenseByCatMap: Record<string, { total: number; count: number; txs: FinanceTransaction[] }> = {};
  nonTransferTxs
    .filter(t => !isIncomeTransaction(t, transactionCategories))
    .forEach(tx => {
      const catName = getTxCategoryName(tx);
      if (!expenseByCatMap[catName]) {
        expenseByCatMap[catName] = { total: 0, count: 0, txs: [] };
      }
      expenseByCatMap[catName].total += tx.amount;
      expenseByCatMap[catName].count += 1;
      expenseByCatMap[catName].txs.push(tx);
    });

  // Group Incomes by Category
  const incomeByCatMap: Record<string, { total: number; count: number; txs: FinanceTransaction[] }> = {};
  nonTransferTxs
    .filter(t => isIncomeTransaction(t, transactionCategories))
    .forEach(tx => {
      const catName = getTxCategoryName(tx);
      if (!incomeByCatMap[catName]) {
        incomeByCatMap[catName] = { total: 0, count: 0, txs: [] };
      }
      incomeByCatMap[catName].total += tx.amount;
      incomeByCatMap[catName].count += 1;
      incomeByCatMap[catName].txs.push(tx);
    });

  // Master categories list merged with dynamic categories found in transactions
  const expenseCategoriesList = Array.from(new Set([
    ...transactionCategories.filter(c => c.type === 'EXPENSE').map(c => c.name),
    ...Object.keys(expenseByCatMap)
  ])).map(catName => {
    const data = expenseByCatMap[catName] || { total: 0, count: 0, txs: [] };
    const pct = totalExpense > 0 ? (data.total / totalExpense) * 100 : 0;
    return {
      name: catName,
      type: 'EXPENSE' as const,
      total: data.total,
      count: data.count,
      pct,
      txs: data.txs
    };
  }).sort((a, b) => b.total - a.total);

  const incomeCategoriesList = Array.from(new Set([
    ...transactionCategories.filter(c => c.type === 'INCOME').map(c => c.name),
    ...Object.keys(incomeByCatMap)
  ])).map(catName => {
    const data = incomeByCatMap[catName] || { total: 0, count: 0, txs: [] };
    const pct = totalIncome > 0 ? (data.total / totalIncome) * 100 : 0;
    return {
      name: catName,
      type: 'INCOME' as const,
      total: data.total,
      count: data.count,
      pct,
      txs: data.txs
    };
  }).sort((a, b) => b.total - a.total);

  // Top Cost Category
  const topExpenseCat = expenseCategoriesList.length > 0 ? expenseCategoriesList[0] : null;

  // Filtered categories based on selected tab and search
  const displayedCategories = (selectedCatFilter === 'EXPENSE' ? expenseCategoriesList :
    selectedCatFilter === 'INCOME' ? incomeCategoriesList :
    [...expenseCategoriesList, ...incomeCategoriesList]
  ).filter(c => c.name.toLowerCase().includes(searchCategory.toLowerCase()));

  return (
    <div className="space-y-6">
      {/* Executive Header Banner */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2.5 py-0.5 rounded-full uppercase">
                {periodLabel}
              </span>
              <span className="text-xs text-slate-400 font-medium">EVALUASI KATEGORI TRANSAKSI</span>
            </div>
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-amber-400" />
              Laporan Evaluasi Pengeluaran & Pemasukan Per Kategori
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Breakdown rinci porsi pengeluaran (Bahan Baku, Operasional, Gaji Bordir, Maintenance, Expenses Lainnya) dan Pemasukan untuk evaluasi anggaran bulanan.
            </p>
          </div>

          <button
            onClick={() => downloadCategoryEvaluationPDF(financeTransactions, transactionCategories, periodLabel)}
            className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl transition-all text-xs shadow-lg cursor-pointer"
            title="Download PDF Laporan Evaluasi Bulanan Kategori"
          >
            <Printer className="w-4 h-4 text-slate-950" />
            <span>Cetak PDF Evaluasi</span>
          </button>
        </div>

        {/* 4 Summary Cards Top */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 font-semibold uppercase block">Total Pengeluaran (Beban)</span>
            <div className="text-xl font-extrabold text-rose-400 mt-1">
              {formatIDR(totalExpense)}
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">{expenseCategoriesList.filter(c => c.total > 0).length} Kategori Aktif</span>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 font-semibold uppercase block">Total Pemasukan (Omset)</span>
            <div className="text-xl font-extrabold text-emerald-400 mt-1">
              {formatIDR(totalIncome)}
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">{incomeCategoriesList.filter(c => c.total > 0).length} Kategori Aktif</span>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 font-semibold uppercase block">Pengeluaran Terbesar</span>
            <div className="text-sm font-bold text-amber-300 mt-1 truncate">
              {topExpenseCat && topExpenseCat.total > 0 ? topExpenseCat.name : '-'}
            </div>
            <span className="text-[11px] text-slate-400 font-semibold mt-0.5 block">
              {topExpenseCat && topExpenseCat.total > 0 ? `${formatIDR(topExpenseCat.total)} (${topExpenseCat.pct.toFixed(1)}%)` : 'Belum Ada Data'}
            </span>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80">
            <span className="text-xs text-slate-400 font-semibold uppercase block">Laba Kas Bersih</span>
            <div className={`text-xl font-extrabold mt-1 ${netResult >= 0 ? 'text-blue-400' : 'text-rose-400'}`}>
              {formatIDR(netResult)}
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">Net Cashflow Periode Ini</span>
          </div>
        </div>
      </div>

      {/* Filter and Breakdown Section */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedCatFilter('EXPENSE')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedCatFilter === 'EXPENSE'
                  ? 'bg-rose-500 text-white shadow-md'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Evaluasi Pengeluaran ({expenseCategoriesList.length})
            </button>
            <button
              onClick={() => setSelectedCatFilter('INCOME')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedCatFilter === 'INCOME'
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Evaluasi Pemasukan ({incomeCategoriesList.length})
            </button>
            <button
              onClick={() => setSelectedCatFilter('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedCatFilter === 'ALL'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Semua Kategori
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama kategori..."
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Categories List Breakdown Cards */}
        <div className="space-y-3">
          {displayedCategories.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              Tidak ada data transaksi kategori pada periode ini.
            </div>
          ) : (
            displayedCategories.map((cat, idx) => {
              const isExpanded = expandedCategory === cat.name;
              const isExpense = cat.type === 'EXPENSE';

              // Recommendation / Badge Status
              let statusText = 'Normal';
              let statusBg = 'bg-slate-800 text-slate-300';
              if (isExpense) {
                if (cat.pct > 35) {
                  statusText = 'Dominan / Beban Utama';
                  statusBg = 'bg-rose-500/20 text-rose-400 border border-rose-500/30';
                } else if (cat.pct > 20) {
                  statusText = 'Kontrol Rutin';
                  statusBg = 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
                } else {
                  statusText = 'Efisien / Standar';
                  statusBg = 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
                }
              } else {
                if (cat.pct > 40) {
                  statusText = 'Sumber Utama Omset';
                  statusBg = 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
                } else {
                  statusText = 'Pemasukan Pendukung';
                  statusBg = 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
                }
              }

              return (
                <div key={`${cat.type}-${cat.name}-${idx}`} className="bg-slate-950 border border-slate-800/80 rounded-xl overflow-hidden hover:border-slate-700 transition-all">
                  <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                          isExpense ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                        }`}>
                          {isExpense ? 'BEBAN / EXPENSE' : 'PEMASUKAN'}
                        </span>
                        <h4 className="font-bold text-white text-sm">{cat.name}</h4>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBg}`}>
                          {statusText}
                        </span>
                      </div>

                      {/* Progress Bar Proportion */}
                      <div className="mt-3 max-w-md">
                        <div className="flex justify-between items-center text-[10px] font-semibold text-slate-400 mb-1">
                          <span>Porsi terhadap total {isExpense ? 'pengeluaran' : 'pemasukan'}</span>
                          <span className={isExpense ? 'text-rose-400' : 'text-emerald-400'}>{cat.pct.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className={`h-full transition-all duration-500 ${
                              isExpense
                                ? (cat.pct > 35 ? 'bg-rose-500' : cat.pct > 20 ? 'bg-amber-500' : 'bg-emerald-500')
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, cat.pct)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-6 border-t md:border-t-0 border-slate-900 pt-3 md:pt-0">
                      <div className="text-left md:text-right">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total Nominal</span>
                        <span className={`text-base font-extrabold ${isExpense ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {formatIDR(cat.total)}
                        </span>
                        <span className="text-[10px] text-slate-500 block">{cat.count} Transaksi</span>
                      </div>

                      <button
                        onClick={() => setExpandedCategory(isExpanded ? null : cat.name)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-xs rounded-lg border border-slate-800 flex items-center gap-1 transition-all"
                      >
                        <span>{isExpanded ? 'Sembunyikan' : 'Rincian TX'}</span>
                        <ChevronRight className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Transaction Details */}
                  {isExpanded && (
                    <div className="bg-slate-900/90 border-t border-slate-800 p-4 space-y-2">
                      <h5 className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" />
                        Daftar Transaksi Kategori: {cat.name} ({cat.txs.length})
                      </h5>

                      {cat.txs.length === 0 ? (
                        <div className="text-xs text-slate-500 py-2">Belum ada transaksi di periode ini.</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="text-slate-400 border-b border-slate-800">
                                <th className="p-2">Tanggal</th>
                                <th className="p-2">Project / Keterangan</th>
                                <th className="p-2">Rekening</th>
                                <th className="p-2 text-right">Nominal</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                              {cat.txs.map((tx) => (
                                <tr key={tx.id} className="hover:bg-slate-950/50">
                                  <td className="p-2 text-slate-300 font-mono">{tx.date}</td>
                                  <td className="p-2 text-white">
                                    {tx.projectName ? <span className="font-semibold text-amber-300 mr-1.5">[{tx.projectName}]</span> : null}
                                    {tx.notes || '-'}
                                  </td>
                                  <td className="p-2 text-slate-400">{tx.account}</td>
                                  <td className={`p-2 text-right font-bold ${isExpense ? 'text-rose-400' : 'text-emerald-400'}`}>
                                    {formatIDR(tx.amount)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 8. AUDIT & REKONSILIASI DATABASE VIEW
// ==========================================
interface AuditDatabaseViewProps {
  projects: Project[];
  financeTransactions: FinanceTransaction[];
  getProjectFinancialSummary: (projectId: string) => ProjectFinancialSummary;
  auditAndRepairFinancialData: () => Promise<DatabaseAuditResult>;
  syncProjectPayments: (projectId: string) => Promise<void>;
  formatIDR: (val: number) => string;
  onOpenEditTx?: (tx: FinanceTransaction) => void;
}

export const AuditDatabaseView: React.FC<AuditDatabaseViewProps> = ({
  projects,
  financeTransactions,
  getProjectFinancialSummary,
  auditAndRepairFinancialData,
  syncProjectPayments,
  formatIDR,
  onOpenEditTx
}) => {
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<DatabaseAuditResult | null>(null);
  const [syncingProjectId, setSyncingProjectId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'ANOMALY' | 'UNPAID' | 'LUNAS'>('ALL');
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);

  const handleRunAudit = async () => {
    setIsAuditing(true);
    try {
      const res = await auditAndRepairFinancialData();
      setAuditResult(res);
    } catch (e) {
      console.error('Audit failed:', e);
    } finally {
      setIsAuditing(false);
    }
  };

  const handleSyncSingleProject = async (projectId: string) => {
    setSyncingProjectId(projectId);
    try {
      await syncProjectPayments(projectId);
    } catch (e) {
      console.error('Sync failed:', e);
    } finally {
      setSyncingProjectId(null);
    }
  };

  // Build summaries
  const summaries = projects.map(p => getProjectFinancialSummary(p.id));
  const anomaliesCount = summaries.filter(s => s.hasAnomalies).length;
  const unpaidCount = summaries.filter(s => !s.isLunas).length;
  const lunasCount = summaries.filter(s => s.isLunas).length;
  const totalVerifiedInflow = summaries.reduce((s, p) => s + p.totalPaid, 0);
  const totalRemainingReceivables = summaries.reduce((s, p) => s + p.remainingBalance, 0);

  const filteredSummaries = summaries.filter(s => {
    if (filterStatus === 'ANOMALY' && !s.hasAnomalies) return false;
    if (filterStatus === 'UNPAID' && s.isLunas) return false;
    if (filterStatus === 'LUNAS' && !s.isLunas) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.projectName.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Repair Action */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-sm relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                <Sparkles className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-white">
                  Audit & Rekonsiliasi Otomatis Database Keuangan
                </h3>
                <p className="text-xs text-slate-400">
                  Memverifikasi integritas total DP, sisa pelunasan, dan mutasi kas terhadap riwayat transaksi nyata.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRunAudit}
              disabled={isAuditing}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow-lg flex items-center gap-2 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isAuditing ? 'animate-spin' : ''}`} />
              <span>{isAuditing ? 'Sedang Memeriksa & Memperbaiki...' : 'Scan & Perbaiki Database (1-Klik)'}</span>
            </button>
          </div>
        </div>

        {/* Audit Result Notification */}
        {auditResult && (
          <div className="mt-4 p-4 bg-slate-950/80 border border-emerald-500/30 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                <CheckCheck className="w-4 h-4" />
                <span>Hasil Audit ({auditResult.timestamp}): {auditResult.fixedProjectsCount} Project Diperbaiki</span>
              </div>
              <button 
                onClick={() => setAuditResult(null)}
                className="text-slate-500 hover:text-slate-300 text-xs"
              >
                Tutup
              </button>
            </div>
            <div className="text-xs text-slate-300 space-y-1">
              {auditResult.details.map((detail, idx) => (
                <div key={idx} className="flex items-start gap-1.5 font-mono text-[11px] text-slate-300">
                  <span className="text-emerald-400">✓</span>
                  <span>{detail}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total Project Terdaftar</span>
          <span className="text-xl font-extrabold text-white mt-1 block">{projects.length} Project</span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">{lunasCount} Lunas • {unpaidCount} Belum Lunas</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total Dana Masuk Terverifikasi</span>
          <span className="text-xl font-extrabold text-emerald-400 mt-1 block font-mono">{formatIDR(totalVerifiedInflow)}</span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Akumulasi DP & Pelunasan</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <span className="text-[10px] text-slate-500 uppercase font-semibold block">Sisa Piutang Tertagih</span>
          <span className="text-xl font-extrabold text-amber-400 mt-1 block font-mono">{formatIDR(totalRemainingReceivables)}</span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Dari {unpaidCount} project aktif</span>
        </div>

        <div className={`p-4 rounded-xl border ${anomaliesCount > 0 ? 'bg-rose-500/10 border-rose-500/30 text-rose-300' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'}`}>
          <span className="text-[10px] uppercase font-semibold block">Status Kesehatan Database</span>
          <span className="text-xl font-extrabold mt-1 block">
            {anomaliesCount > 0 ? `${anomaliesCount} Perlu Perhatian` : '100% Sehat & Sinkron'}
          </span>
          <span className="text-[11px] mt-0.5 block opacity-80">
            {anomaliesCount > 0 ? 'Ada nilai tersimpan belum sinkron' : 'Semua transaksi terintegrasi utuh'}
          </span>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterStatus('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterStatus === 'ALL'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Semua ({summaries.length})
          </button>

          <button
            onClick={() => setFilterStatus('UNPAID')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterStatus === 'UNPAID'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Belum Lunas ({unpaidCount})
          </button>

          <button
            onClick={() => setFilterStatus('LUNAS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterStatus === 'LUNAS'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Lunas ({lunasCount})
          </button>

          {anomaliesCount > 0 && (
            <button
              onClick={() => setFilterStatus('ANOMALY')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filterStatus === 'ANOMALY'
                  ? 'bg-rose-500 text-white'
                  : 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/30'
              }`}
            >
              Anomali / Perlu Fix ({anomaliesCount})
            </button>
          )}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari project / customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Projects Audit List */}
      <div className="space-y-3">
        {filteredSummaries.map((summary) => {
          const isExpanded = expandedProjectId === summary.projectId;
          const isSyncing = syncingProjectId === summary.projectId;

          return (
            <div
              key={summary.projectId}
              className={`bg-slate-900 border rounded-2xl transition-all overflow-hidden ${
                summary.hasAnomalies
                  ? 'border-rose-500/40 shadow-rose-950/20 shadow-md'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Summary Row */}
              <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-[280px]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-sm text-white">{summary.projectName}</span>
                    {summary.hasAnomalies ? (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-full flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Perlu Sinkron
                      </span>
                    ) : summary.isLunas ? (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> 100% Lunas
                      </span>
                    ) : summary.totalPaid > 0 ? (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full flex items-center gap-1">
                        <Clock className="w-3 h-3" /> DP Sebagian
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] font-medium bg-slate-800 text-slate-400 rounded-full">
                        Belum Bayar
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-400">
                    Customer: <span className="text-slate-200 font-semibold">{summary.customerName}</span>
                  </p>

                  {summary.anomalyReason && (
                    <p className="text-[11px] text-rose-400 bg-rose-950/40 border border-rose-500/20 px-2.5 py-1 rounded-lg">
                      ⚠️ {summary.anomalyReason}
                    </p>
                  )}
                </div>

                {/* Financial Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">Nilai Kontrak</span>
                    <span className="text-xs font-bold text-white font-mono block mt-0.5">
                      {formatIDR(summary.totalSellingPrice)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total DP Diterima</span>
                    <span className="text-xs font-bold text-emerald-400 font-mono block mt-0.5">
                      {formatIDR(summary.totalDPPaid)}
                    </span>
                    {summary.dpTransactions.length > 1 && (
                      <span className="text-[9px] text-slate-400 block font-mono">
                        ({summary.dpTransactions.length}x tahap)
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total Masuk</span>
                    <span className="text-xs font-bold text-blue-400 font-mono block mt-0.5">
                      {formatIDR(summary.totalPaid)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">Sisa Kurang</span>
                    <span className={`text-xs font-bold font-mono block mt-0.5 ${summary.remainingBalance > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                      {formatIDR(summary.remainingBalance)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 justify-end">
                  <button
                    onClick={() => handleSyncSingleProject(summary.projectId)}
                    disabled={isSyncing}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    title="Sinkronkan nilai DP & pelunasan project ini dari riwayat transaksi"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-amber-400' : 'text-slate-400'}`} />
                    <span>{isSyncing ? 'Sinkron...' : 'Sinkronkan'}</span>
                  </button>

                  <button
                    onClick={() => setExpandedProjectId(isExpanded ? null : summary.projectId)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 flex items-center gap-1.5 transition-colors"
                  >
                    <span>{isExpanded ? 'Tutup Rincian' : `Rincian (${summary.allTransactions.length} TX)`}</span>
                    <ChevronRight className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Expanded Transactions Detail */}
              {isExpanded && (
                <div className="bg-slate-950/90 border-t border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      Riwayat Pembayaran & Mutasi Terkait: {summary.projectName}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Total {summary.allTransactions.length} Transaksi Tercatat
                    </span>
                  </div>

                  {summary.allTransactions.length === 0 ? (
                    <div className="text-xs text-slate-500 py-3 text-center bg-slate-900/50 rounded-xl border border-slate-800">
                      Belum ada mutasi keuangan tersambung untuk project ini.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-800 text-[11px] uppercase">
                            <th className="p-2">Tanggal</th>
                            <th className="p-2">Kategori / Tipe</th>
                            <th className="p-2">Keterangan</th>
                            <th className="p-2">Rekening</th>
                            <th className="p-2 text-right">Nominal</th>
                            <th className="p-2 text-center">Status</th>
                            {onOpenEditTx && <th className="p-2 text-right">Aksi</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 font-mono">
                          {summary.allTransactions.map((tx, idx) => {
                            const isIncome = tx.type === 'INCOME_DP' || tx.type === 'INCOME_PELUNASAN' || (tx.category && tx.category.toLowerCase().includes('dp'));
                            return (
                              <tr key={tx.id || idx} className="hover:bg-slate-900/50">
                                <td className="p-2 text-slate-300">{tx.date}</td>
                                <td className="p-2 text-white font-sans">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    tx.type === 'INCOME_DP' ? 'bg-emerald-500/20 text-emerald-300' :
                                    tx.type === 'INCOME_PELUNASAN' ? 'bg-blue-500/20 text-blue-300' :
                                    'bg-slate-800 text-slate-300'
                                  }`}>
                                    {tx.category || tx.type}
                                  </span>
                                </td>
                                <td className="p-2 text-slate-300 font-sans">{tx.notes || '-'}</td>
                                <td className="p-2 text-slate-400 font-sans">{tx.account}</td>
                                <td className={`p-2 text-right font-bold ${isIncome ? 'text-emerald-400' : 'text-rose-400'}`}>
                                  {formatIDR(tx.amount)}
                                </td>
                                <td className="p-2 text-center font-sans">
                                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                                    {tx.paymentStatus || 'Lunas'}
                                  </span>
                                </td>
                                {onOpenEditTx && (
                                  <td className="p-2 text-right font-sans">
                                    <button
                                      onClick={() => onOpenEditTx(tx)}
                                      className="p-1 hover:bg-slate-800 text-slate-400 hover:text-amber-400 rounded transition-colors"
                                      title="Edit nominal transaksi ini jika ada salah ketik"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

