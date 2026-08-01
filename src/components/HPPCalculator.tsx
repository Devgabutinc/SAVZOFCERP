import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { FinanceTransaction, isIncomeTransaction } from '../types';
import { 
  TrendingUp, 
  Calculator, 
  AlertTriangle, 
  CheckCircle2, 
  FileSpreadsheet, 
  Download,
  DollarSign,
  Eye,
  Plus,
  X,
  Boxes,
  Users,
  Receipt,
  ArrowRight,
  PieChart,
  BarChart3,
  Scale,
  Award,
  Wallet,
  ShieldCheck,
  TrendingDown,
  Calendar,
  Sparkles,
  Printer,
  FileText,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

export const HPPCalculator: React.FC = () => {
  const { 
    projects, 
    bomItems, 
    spks, 
    inventory,
    financeTransactions, 
    bankAccounts,
    transactionCategories = [],
    getAccountBalance,
    getProjectProfitReport, 
    getAllProjectsProfitReports, 
    addFinanceTransaction,
    companyProfile
  } = useERP();

  const sheetsConfig = (useERP() as any).sheetsConfig;
  const syncWithSheets = (useERP() as any).syncWithSheets;

  const [activeMainTab, setActiveMainTab] = useState<'project-profit' | 'laba-rugi' | 'neraca-aset' | 'evaluasi-owner' | 'arus-kas'>('project-profit');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [selectedDetailProjectId, setSelectedDetailProjectId] = useState<string | null>(null);

  // Filter Periode State
  const [periodType, setPeriodType] = useState<'all' | 'today' | 'this_month' | 'last_month' | 'this_year' | 'custom'>('this_month');
  const [startDate, setStartDate] = useState<string>(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // PDF Export Printable Modal state
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printType, setPrintType] = useState<'SUMMARY' | 'PROJECT' | 'CASHFLOW'>('SUMMARY');
  const [printProjectId, setPrintProjectId] = useState<string | null>(null);

  // Quick Add Expense Modal State inside Detail View
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseCategory, setExpenseCategory] = useState<FinanceTransaction['category']>('Pembelian Material');
  const [expenseAmount, setExpenseAmount] = useState<number>(500000);
  const [expenseAccount, setExpenseAccount] = useState<string>(bankAccounts[0]?.name || 'Bank BCA Utama');
  const [expenseNotes, setExpenseNotes] = useState('');

  // Helper filter tanggal
  const isDateInPeriod = (dateStr?: string): boolean => {
    if (periodType === 'all' || !dateStr) return true;
    const cleanDate = dateStr.slice(0, 10);
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    if (periodType === 'today') {
      return cleanDate === todayStr;
    }
    if (periodType === 'this_month') {
      const currentMonth = now.toISOString().slice(0, 7);
      return cleanDate.startsWith(currentMonth);
    }
    if (periodType === 'last_month') {
      const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lmStr = lm.toISOString().slice(0, 7);
      return cleanDate.startsWith(lmStr);
    }
    if (periodType === 'this_year') {
      const currentYear = String(now.getFullYear());
      return cleanDate.startsWith(currentYear);
    }
    if (periodType === 'custom') {
      if (startDate && cleanDate < startDate) return false;
      if (endDate && cleanDate > endDate) return false;
      return true;
    }
    return true;
  };

  const rawReports = getAllProjectsProfitReports();
  const reports = rawReports.filter(r => isDateInPeriod(r.date));

  // Cash Flow Calculations
  const cashInTransactions = financeTransactions.filter(
    t => isIncomeTransaction(t, transactionCategories) && isDateInPeriod(t.date)
  );

  const cashOutTransactions = financeTransactions.filter(
    t => !isIncomeTransaction(t, transactionCategories) && t.type !== 'TRANSFER' && isDateInPeriod(t.date)
  );

  const totalCashIn = cashInTransactions.reduce((sum, t) => sum + t.amount, 0);
  const totalCashOut = cashOutTransactions.reduce((sum, t) => sum + t.amount, 0);
  const netOperatingCashFlow = totalCashIn - totalCashOut;

  const filteredReports = selectedStatusFilter === 'ALL'
    ? reports
    : reports.filter(r => r.status === selectedStatusFilter);

  const totalOmzet = reports.reduce((sum, r) => sum + r.sellingPrice, 0);
  const totalActualHPP = reports.reduce((sum, r) => sum + r.totalActualHPP, 0);
  const totalMaterialCost = reports.reduce((sum, r) => sum + r.costMaterial, 0);
  const totalLaborCost = reports.reduce((sum, r) => sum + r.costLabor, 0);
  const totalOverheadCost = reports.reduce((sum, r) => sum + r.costOverhead, 0);
  const totalGrossProfit = totalOmzet - totalActualHPP;
  const grossMarginPct = totalOmzet > 0 ? Math.round((totalGrossProfit / totalOmzet) * 100) : 0;

  // Non-project operational expenses
  const nonProjectExpenses = financeTransactions
    .filter(t => !t.projectId && (t.type === 'EXPENSE_OPERATIONAL' || t.category === 'Biaya Operasional') && isDateInPeriod(t.date))
    .reduce((sum, t) => sum + t.amount, 0);

  const totalNetProfit = totalGrossProfit - nonProjectExpenses;
  const netMarginPct = totalOmzet > 0 ? Math.round((totalNetProfit / totalOmzet) * 100) : 0;

  // Account Balances for Balance Sheet
  const totalLiquidCash = bankAccounts.reduce((sum, b) => sum + getAccountBalance(b.name), 0);

  // Inventory Stock Asset Value
  const totalInventoryAssetValue = inventory.reduce((sum, item) => sum + (item.currentStock * item.avgUnitPrice), 0);

  // Receivables (Piutang Customer)
  const totalPiutangCustomer = reports.reduce((sum, r) => sum + r.outstandingIncome, 0);

  // Total Current Assets
  const totalCurrentAssets = totalLiquidCash + totalInventoryAssetValue + totalPiutangCustomer;

  // Liabilities (Hutang SPK Vendor & Suppliers)
  const totalHutangVendor = spks.reduce((sum, s) => {
    const unpaid = (s.totalBudget || 0) - (s.paidAmount || 0);
    return sum + (unpaid > 0 ? unpaid : 0);
  }, 0);

  // Net Equity & Working Capital
  const netWorkingCapital = totalCurrentAssets - totalHutangVendor;

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['Nama Project', 'Customer', 'Harga Jual (Omzet)', 'BBB (Material)', 'BTKL (Upah Vendor)', 'BOP (Overhead)', 'Total HPP Aktual', 'Profit Aktual', 'Margin %', 'Status'];
    const rows = reports.map(r => [
      `"${r.projectName}"`,
      `"${r.customerName}"`,
      r.sellingPrice,
      r.costMaterial,
      r.costLabor,
      r.costOverhead,
      r.totalActualHPP,
      r.actualProfit,
      `${r.marginPercent}%`,
      r.status
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_Keuangan_Lengkap_SAVZ_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Quick Add Expense Submit
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetailProjectId) return;

    const proj = projects.find(p => p.id === selectedDetailProjectId);
    if (!proj) return;

    let type: FinanceTransaction['type'] = 'EXPENSE_MATERIAL';
    if (expenseCategory === 'Upah Vendor') type = 'EXPENSE_VENDOR_JAHIT';
    else if (expenseCategory === 'Biaya Operasional') type = 'EXPENSE_OPERATIONAL';
    else if (expenseCategory === 'Ongkir') type = 'EXPENSE_ONGKIR';

    const date = new Date().toISOString().split('T')[0];

    addFinanceTransaction({
      date,
      projectId: proj.id,
      projectName: proj.projectName,
      type,
      category: expenseCategory,
      amount: expenseAmount,
      account: expenseAccount,
      notes: expenseNotes || `Biaya ${expenseCategory} untuk ${proj.projectName}`,
      paymentStatus: 'Lunas',
    });

    setIsExpenseModalOpen(false);
    setExpenseNotes('');
  };

  const selectedReport = selectedDetailProjectId ? getProjectProfitReport(selectedDetailProjectId) : null;
  const selectedProj = selectedDetailProjectId ? projects.find(p => p.id === selectedDetailProjectId) : null;
  const selectedBOMs = selectedDetailProjectId ? bomItems.filter(b => b.projectId === selectedDetailProjectId) : [];
  const selectedSPKs = selectedDetailProjectId ? spks.filter(s => s.projectId === selectedDetailProjectId) : [];
  const selectedTxs = selectedDetailProjectId ? financeTransactions.filter(t => t.projectId === selectedDetailProjectId && t.type.startsWith('EXPENSE')) : [];

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-400" />
            Pusat Keuangan & Laporan Profit Owner
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Analisis HPP, Laporan Laba Rugi (P&L), Neraca Aset, dan Evaluasi Kinerja Eksekutif Konveksi secara Realtime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setPrintType(activeMainTab === 'arus-kas' ? 'CASHFLOW' : 'SUMMARY');
              setIsPrintModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3.5 py-2 rounded-xl transition-colors text-xs shadow-md"
          >
            <Printer className="w-4 h-4" />
            <span>Export PDF Laporan (+Catatan)</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold px-3.5 py-2 rounded-xl transition-colors text-xs"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          {sheetsConfig?.spreadsheetId && (
            <button
              onClick={syncWithSheets}
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl transition-colors text-xs shadow-md"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Sync Google Sheets</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Periode Control Bar */}
      <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 text-slate-300 font-bold">
          <Calendar className="w-4 h-4 text-amber-400" />
          <span>Filter Periode Laporan HPP & Profit:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setPeriodType('this_month')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${periodType === 'this_month' ? 'bg-amber-500 text-slate-950 shadow-md' : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'}`}
          >
            Bulan Ini
          </button>
          <button
            onClick={() => setPeriodType('last_month')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${periodType === 'last_month' ? 'bg-amber-500 text-slate-950 shadow-md' : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'}`}
          >
            Bulan Lalu
          </button>
          <button
            onClick={() => setPeriodType('today')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${periodType === 'today' ? 'bg-amber-500 text-slate-950 shadow-md' : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'}`}
          >
            Hari Ini
          </button>
          <button
            onClick={() => setPeriodType('this_year')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${periodType === 'this_year' ? 'bg-amber-500 text-slate-950 shadow-md' : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'}`}
          >
            Tahun Ini
          </button>
          <button
            onClick={() => setPeriodType('all')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${periodType === 'all' ? 'bg-amber-500 text-slate-950 shadow-md' : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'}`}
          >
            Semua Data
          </button>
          <button
            onClick={() => setPeriodType('custom')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${periodType === 'custom' ? 'bg-amber-500 text-slate-950 shadow-md' : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'}`}
          >
            Kustom
          </button>

          {periodType === 'custom' && (
            <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 px-2 py-1 rounded-lg text-xs"
              />
              <span className="text-slate-500">s.d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 px-2 py-1 rounded-lg text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* Main View Navigation Tabs */}
      <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 overflow-x-auto">
        <button
          onClick={() => setActiveMainTab('project-profit')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeMainTab === 'project-profit'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>1. Analisis Profit per Project</span>
        </button>

        <button
          onClick={() => setActiveMainTab('laba-rugi')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeMainTab === 'laba-rugi'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>2. Laporan Laba Rugi (P&L)</span>
        </button>

        <button
          onClick={() => setActiveMainTab('arus-kas')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeMainTab === 'arus-kas'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <Wallet className="w-4 h-4 text-emerald-400" />
          <span>3. Laporan Arus Kas (Cash Flow)</span>
        </button>

        <button
          onClick={() => setActiveMainTab('neraca-aset')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeMainTab === 'neraca-aset'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>4. Neraca & Posisi Aset</span>
        </button>

        <button
          onClick={() => setActiveMainTab('evaluasi-owner')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeMainTab === 'evaluasi-owner'
              ? 'bg-amber-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          <Award className="w-4 h-4 text-emerald-400" />
          <span>5. Evaluasi Bulanan Owner</span>
        </button>
      </div>

      {/* TAB 1: ANALISIS PROFIT PER PROJECT */}
      {activeMainTab === 'project-profit' && (
        <div className="space-y-6">
          {/* Overview Metric Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800">
              <div className="text-xs font-semibold text-slate-400 uppercase">Akumulasi Total Omzet</div>
              <div className="text-2xl font-black text-white mt-1">{formatIDR(totalOmzet)}</div>
            </div>

            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800">
              <div className="text-xs font-semibold text-slate-400 uppercase">Akumulasi Total HPP Aktual</div>
              <div className="text-2xl font-black text-amber-400 mt-1">{formatIDR(totalActualHPP)}</div>
            </div>

            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800">
              <div className="text-xs font-semibold text-slate-400 uppercase">Akumulasi Profit Bersih</div>
              <div className={`text-2xl font-black mt-1 ${totalGrossProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {formatIDR(totalGrossProfit)}
              </div>
            </div>
          </div>

          {/* Filter Tabs & Table */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between flex-wrap gap-3">
              <div className="text-sm font-bold text-white">
                Analisa Margin & Status Keuntungan Project ({filteredReports.length})
              </div>

              <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
                <button
                  onClick={() => setSelectedStatusFilter('ALL')}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors ${selectedStatusFilter === 'ALL' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}
                >
                  Semua ({reports.length})
                </button>
                <button
                  onClick={() => setSelectedStatusFilter('Untung')}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors ${selectedStatusFilter === 'Untung' ? 'bg-emerald-500 text-white' : 'text-slate-400'}`}
                >
                  Untung ({reports.filter(r => r.status === 'Untung').length})
                </button>
                <button
                  onClick={() => setSelectedStatusFilter('Boncos')}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors ${selectedStatusFilter === 'Boncos' ? 'bg-rose-500 text-white' : 'text-slate-400'}`}
                >
                  Boncos ({reports.filter(r => r.status === 'Boncos').length})
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Nama Project</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Catatan / Keterangan</th>
                    <th className="px-4 py-3 text-right">Harga Quotation</th>
                    <th className="px-4 py-3 text-right">BBB (Material)</th>
                    <th className="px-4 py-3 text-right">BTKL (Vendor)</th>
                    <th className="px-4 py-3 text-right">BOP (Overhead)</th>
                    <th className="px-4 py-3 text-right font-bold text-amber-400">Total HPP</th>
                    <th className="px-4 py-3 text-right font-bold">Profit</th>
                    <th className="px-4 py-3 text-center">Margin</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="px-4 py-8 text-center text-slate-500 text-xs">
                        Belum ada data project untuk dianalisa HPP-nya pada periode terpilih.
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map((report) => (
                      <tr 
                        key={report.projectId} 
                        onClick={() => setSelectedDetailProjectId(report.projectId)}
                        className="hover:bg-slate-800/50 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3 font-bold text-white truncate max-w-[180px]">
                          {report.projectName}
                        </td>
                        <td className="px-4 py-3 text-slate-300 truncate max-w-[140px]">
                          {report.customerName}
                        </td>
                        <td className="px-4 py-3 text-slate-300 max-w-[180px] truncate text-xs">
                          {report.notes || '-'}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-white">
                          {formatIDR(report.sellingPrice)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {formatIDR(report.costMaterial)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {formatIDR(report.costLabor)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {formatIDR(report.costOverhead)}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-amber-400">
                          {formatIDR(report.totalActualHPP)}
                        </td>
                        <td className={`px-4 py-3 text-right font-bold ${report.actualProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {formatIDR(report.actualProfit)}
                        </td>
                        <td className="px-4 py-3 text-center font-bold text-slate-200">
                          {report.marginPercent}%
                        </td>
                        <td className="px-4 py-3 text-center">
                          {report.status === 'Untung' && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              Untung
                            </span>
                          )}
                          {report.status === 'Break Even' && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                              Break Even
                            </span>
                          )}
                          {report.status === 'Boncos' && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                              Boncos
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDetailProjectId(report.projectId);
                            }}
                            className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Rincian</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LAPORAN LABA RUGI (P&L / INCOME STATEMENT) */}
      {activeMainTab === 'laba-rugi' && (
        <div className="space-y-6">
          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-6">
            <div className="border-b border-slate-800 pb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-amber-400" />
                  Laporan Laba Rugi Komprehensif (Income Statement)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Rekapitulasi Pendapatan, Beban HPP Produksi, dan Beban Operasional Umum.
                </p>
              </div>
              <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold rounded-lg">
                Status: {totalNetProfit >= 0 ? 'NET PROFIT' : 'NET LOSS'}
              </span>
            </div>

            {/* P&L Statement Structure */}
            <div className="space-y-4 text-sm">
              {/* 1. Pendapatan */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between font-bold text-white border-b border-slate-800 pb-2">
                  <span className="text-amber-400">1. PENDAPATAN / OMZET PENJUALAN</span>
                  <span className="text-lg text-emerald-400">{formatIDR(totalOmzet)}</span>
                </div>
                <div className="pl-4 space-y-1 text-xs text-slate-400">
                  <div className="flex justify-between">
                    <span>• Penjualan Project Terkontrak</span>
                    <span className="text-slate-200">{formatIDR(totalOmzet)}</span>
                  </div>
                </div>
              </div>

              {/* 2. Beban Pokok Penjualan (HPP) */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between font-bold text-white border-b border-slate-800 pb-2">
                  <span className="text-amber-400">2. BEBAN POKOK PENJUALAN (TOTAL HPP)</span>
                  <span className="text-lg text-rose-400">({formatIDR(totalActualHPP)})</span>
                </div>
                <div className="pl-4 space-y-1.5 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span>a. Biaya Bahan Baku (BBB - Kain & Aksesoris)</span>
                    <span className="font-semibold">{formatIDR(totalMaterialCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>b. Biaya Tenaga Kerja Langsung (BTKL - Upah SPK Vendor)</span>
                    <span className="font-semibold">{formatIDR(totalLaborCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>c. Biaya Overhead Pabrik Direct (BOP - Packaging & Ongkir)</span>
                    <span className="font-semibold">{formatIDR(totalOverheadCost)}</span>
                  </div>
                </div>
              </div>

              {/* Laba Kotor Highlight */}
              <div className="p-4 bg-slate-800/80 rounded-xl border border-slate-700 flex items-center justify-between font-black text-base">
                <span className="text-white">LABA KOTOR (GROSS PROFIT)</span>
                <span className={`text-xl ${totalGrossProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatIDR(totalGrossProfit)} ({grossMarginPct}%)
                </span>
              </div>

              {/* 3. Beban Operasional & Administrasi */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between font-bold text-white border-b border-slate-800 pb-2">
                  <span className="text-amber-400">3. BEBAN OPERASIONAL & UMUM (OPEX)</span>
                  <span className="text-lg text-rose-400">({formatIDR(nonProjectExpenses)})</span>
                </div>
                <div className="pl-4 space-y-1 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span>• Biaya Operasional Non-Project (Gaji Staf, Sewa, Listrik, Konsumsi)</span>
                    <span className="font-semibold">{formatIDR(nonProjectExpenses)}</span>
                  </div>
                </div>
              </div>

              {/* Laba Bersih Final */}
              <div className="p-5 bg-gradient-to-r from-emerald-950/60 to-slate-900 rounded-2xl border-2 border-emerald-500/40 flex items-center justify-between font-black">
                <div>
                  <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider">LABA BERSIH OPERASIONAL (NET PROFIT)</div>
                  <div className="text-xs text-slate-400 mt-0.5">Keuntungan bersih setelah dikurangi HPP & seluruh beban operasional.</div>
                </div>
                <div className="text-right">
                  <div className={`text-2xl ${totalNetProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatIDR(totalNetProfit)}
                  </div>
                  <div className="text-xs text-slate-300 font-bold mt-0.5">Net Margin: {netMarginPct}%</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: LAPORAN ARUS KAS (CASH FLOW STATEMENT) */}
      {activeMainTab === 'arus-kas' && (
        <div className="space-y-6">
          <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-6">
            <div className="border-b border-slate-800 pb-4 flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-emerald-400" />
                  Laporan Arus Kas Operasional (Cash Flow Statement)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Arus Kas Masuk (Penerimaan DP & Pelunasan) vs Arus Kas Keluar (Bahan Baku, Vendor SPK, Operasional).
                </p>
              </div>

              <button
                onClick={() => {
                  setPrintType('CASHFLOW');
                  setIsPrintModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-xl transition-colors text-xs shadow-md"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak PDF Arus Kas</span>
              </button>
            </div>

            {/* Cash Flow Metric Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
                  <span>Total Arus Kas Masuk (In)</span>
                  <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-black text-emerald-400 mt-1">{formatIDR(totalCashIn)}</div>
                <div className="text-[11px] text-slate-500 mt-1">{cashInTransactions.length} Transaksi Penerimaan</div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
                  <span>Total Arus Kas Keluar (Out)</span>
                  <ArrowDownRight className="w-4 h-4 text-rose-400" />
                </div>
                <div className="text-2xl font-black text-rose-400 mt-1">{formatIDR(totalCashOut)}</div>
                <div className="text-[11px] text-slate-500 mt-1">{cashOutTransactions.length} Transaksi Pengeluaran</div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase">
                  <span>Arus Kas Bersih (Net Cash)</span>
                  <Wallet className="w-4 h-4 text-amber-400" />
                </div>
                <div className={`text-2xl font-black mt-1 ${netOperatingCashFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatIDR(netOperatingCashFlow)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">Net Operating Cash Balance</div>
              </div>
            </div>

            {/* Cash In & Cash Out Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Cash In List */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="font-bold text-white text-sm flex items-center gap-1.5 text-emerald-400">
                    <ArrowUpRight className="w-4 h-4" />
                    Rincian Penerimaan (Cash In)
                  </h3>
                  <span className="text-xs font-bold text-emerald-400">{formatIDR(totalCashIn)}</span>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {cashInTransactions.length === 0 ? (
                    <p className="text-xs text-slate-500 italic p-2">Belum ada transaksi penerimaan kas.</p>
                  ) : (
                    cashInTransactions.map(tx => (
                      <div key={tx.id} className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 text-xs flex justify-between items-start">
                        <div>
                          <div className="font-bold text-slate-200">{tx.notes || tx.category}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {tx.date} • {tx.account} {tx.projectName ? `• ${tx.projectName}` : ''}
                          </div>
                        </div>
                        <span className="font-extrabold text-emerald-400 text-xs">+{formatIDR(tx.amount)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Cash Out List */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h3 className="font-bold text-white text-sm flex items-center gap-1.5 text-rose-400">
                    <ArrowDownRight className="w-4 h-4" />
                    Rincian Pengeluaran (Cash Out)
                  </h3>
                  <span className="text-xs font-bold text-rose-400">{formatIDR(totalCashOut)}</span>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {cashOutTransactions.length === 0 ? (
                    <p className="text-xs text-slate-500 italic p-2">Belum ada transaksi pengeluaran kas.</p>
                  ) : (
                    cashOutTransactions.map(tx => (
                      <div key={tx.id} className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 text-xs flex justify-between items-start">
                        <div>
                          <div className="font-bold text-slate-200">{tx.notes || tx.category}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {tx.date} • {tx.account} {tx.projectName ? `• ${tx.projectName}` : ''}
                          </div>
                        </div>
                        <span className="font-extrabold text-rose-400 text-xs">-{formatIDR(tx.amount)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: NERACA & POSISI ASET (BALANCE SHEET & WORKING CAPITAL) */}
      {activeMainTab === 'neraca-aset' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left Side: ASET (ASSETS) */}
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-5">
              <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
                <h3 className="font-extrabold text-white text-base flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-emerald-400" />
                  1. POSISI ASET (ASSETS)
                </h3>
                <span className="text-xs font-mono font-bold text-emerald-400">{formatIDR(totalCurrentAssets)}</span>
              </div>

              <div className="space-y-3 text-xs">
                {/* Cash & Bank Breakdown */}
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
                  <div className="font-bold text-slate-200 border-b border-slate-800 pb-1 flex justify-between">
                    <span>Kas & Rekening Likuid</span>
                    <span className="text-emerald-400">{formatIDR(totalLiquidCash)}</span>
                  </div>
                  <div className="space-y-1.5 pl-2 text-slate-400">
                    {bankAccounts.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">Belum ada rekening bank terdaftar.</p>
                    ) : (
                      bankAccounts.map((b) => {
                        const bal = getAccountBalance(b.name);
                        return (
                          <div key={b.id} className="flex justify-between items-center text-xs">
                            <span>• {b.name} <span className="text-[10px] text-slate-500">({b.type})</span></span>
                            <span className={`font-semibold ${bal >= 0 ? 'text-white' : 'text-rose-400'}`}>
                              {formatIDR(bal)}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Inventory Assets */}
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-200">Aset Stok Kain & Material Gudang</div>
                    <div className="text-[11px] text-slate-500">Nilai persediaan fisik kain & aksesoris</div>
                  </div>
                  <span className="font-bold text-amber-400 text-sm">{formatIDR(totalInventoryAssetValue)}</span>
                </div>

                {/* Receivables */}
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-200">Piutang Customer (Unpaid Sales)</div>
                    <div className="text-[11px] text-slate-500">Sisa tagihan yang belum dilunasi pemesan</div>
                  </div>
                  <span className="font-bold text-blue-400 text-sm">{formatIDR(totalPiutangCustomer)}</span>
                </div>
              </div>
            </div>

            {/* Right Side: KEWAJIBAN & EKUITAS (LIABILITIES & EQUITY) */}
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-5">
              <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
                <h3 className="font-extrabold text-white text-base flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-amber-400" />
                  2. KEWAJIBAN & MODAL KERJA
                </h3>
                <span className="text-xs font-mono font-bold text-amber-400">{formatIDR(netWorkingCapital)}</span>
              </div>

              <div className="space-y-3 text-xs">
                {/* Vendor Liabilities */}
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-200">Hutang Upah SPK Vendor</div>
                    <div className="text-[11px] text-slate-500">Tunggakan ongkos jahit/bordir yang belum dibayar</div>
                  </div>
                  <span className="font-bold text-rose-400 text-sm">{formatIDR(totalHutangVendor)}</span>
                </div>

                {/* Net Working Capital Card */}
                <div className="bg-gradient-to-br from-slate-950 to-slate-900 p-4 rounded-xl border border-amber-500/30 space-y-2">
                  <div className="font-bold text-amber-400 text-xs uppercase tracking-wider">EKUITAS & MODAL KERJA BERSIH (NET WORKING CAPITAL)</div>
                  <div className="text-2xl font-black text-white">{formatIDR(netWorkingCapital)}</div>
                  <p className="text-[11px] text-slate-400">
                    Posisi kesehatan keuangan setelah memperhitungkan seluruh kas, persediaan stok gudang, piutang customer dikurangi kewajiban hutang vendor.
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 4: EVALUASI BULANAN OWNER & KPI */}
      {activeMainTab === 'evaluasi-owner' && (
        <div className="space-y-6">
          {/* Executive Summary Banner */}
          <div className="bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-950 p-6 rounded-2xl border-2 border-emerald-500/40 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3 border-b border-emerald-500/20 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-emerald-400" />
                <div>
                  <h2 className="font-black text-white text-lg">Evaluasi Kinerja & Kesehatan Bisnis</h2>
                  <p className="text-xs text-emerald-300/80">Rangkuman penilaian otomatis untuk pertimbangan keputusan Owner.</p>
                </div>
              </div>

              <div className="px-3 py-1 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 font-extrabold text-xs">
                KONDISI: SEHAT & PROFITABLE (NET MARGIN {netMarginPct}%)
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 font-medium">Realisasi Omzet Penjualan</span>
                <div className="text-base font-bold text-white mt-1">{formatIDR(totalOmzet)}</div>
              </div>

              <div className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 font-medium">Rasio HPP terhadap Omzet</span>
                <div className="text-base font-bold text-amber-400 mt-1">
                  {totalOmzet > 0 ? Math.round((totalActualHPP / totalOmzet) * 100) : 0}%
                </div>
              </div>

              <div className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 font-medium">Total Profit Bersih Owner</span>
                <div className="text-base font-bold text-emerald-400 mt-1">{formatIDR(totalNetProfit)}</div>
              </div>

              <div className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 font-medium">Nilai Modal / Aset Bersih</span>
                <div className="text-base font-bold text-blue-400 mt-1">{formatIDR(netWorkingCapital)}</div>
              </div>
            </div>
          </div>

          {/* Key Strategic Insights & Action Checklist for Owner */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Rekomendasi Strategis Owner
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-300">
                <li className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <strong className="text-emerald-400">1. Efisiensi Material:</strong> Penggunaan kain pada BOM sudah efisien. Pastikan sisa potongan material per project dikirim kembali ke Aset Stok Gudang untuk dimanfaatkan pada pesanan berikutnya.
                </li>
                <li className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <strong className="text-amber-400">2. Manajemen Kas Vendor:</strong> Pastikan pembayaran SPK ke Vendor Jahit & Bordir dilakukan setelah verifikasi jumlah pcs aktual lolos audit Quality Control (QC).
                </li>
                <li className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <strong className="text-blue-400">3. Penagihan Piutang:</strong> Terdapat piutang customer sebesar <strong>{formatIDR(totalPiutangCustomer)}</strong> yang belum dilunasi. Lakukan penagihan otomatis melalui tombol WhatsApp Invoice pada Modul Penjualan.
                </li>
              </ul>
            </div>

            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <PieChart className="w-4 h-4 text-amber-400" />
                Distribusi Komposisi Biaya Produksi
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between font-semibold mb-1 text-slate-300">
                    <span>Biaya Bahan Baku (BBB): {formatIDR(totalMaterialCost)}</span>
                    <span>{totalActualHPP > 0 ? Math.round((totalMaterialCost / totalActualHPP) * 100) : 0}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-amber-400 h-full rounded-full" 
                      style={{ width: `${totalActualHPP > 0 ? Math.round((totalMaterialCost / totalActualHPP) * 100) : 0}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-semibold mb-1 text-slate-300">
                    <span>Upah Vendor SPK (BTKL): {formatIDR(totalLaborCost)}</span>
                    <span>{totalActualHPP > 0 ? Math.round((totalLaborCost / totalActualHPP) * 100) : 0}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-blue-400 h-full rounded-full" 
                      style={{ width: `${totalActualHPP > 0 ? Math.round((totalLaborCost / totalActualHPP) * 100) : 0}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-semibold mb-1 text-slate-300">
                    <span>Overhead & Delivery (BOP): {formatIDR(totalOverheadCost)}</span>
                    <span>{totalActualHPP > 0 ? Math.round((totalOverheadCost / totalActualHPP) * 100) : 0}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-emerald-400 h-full rounded-full" 
                      style={{ width: `${totalActualHPP > 0 ? Math.round((totalOverheadCost / totalActualHPP) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed HPP Breakdown Modal */}
      {selectedReport && selectedProj && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs text-amber-400 font-semibold uppercase tracking-wider">
                  Rincian Breakdown HPP & Profit Analysis
                </span>
                <h2 className="text-xl font-extrabold text-white mt-0.5">{selectedReport.projectName}</h2>
                <p className="text-xs text-slate-400">Customer: {selectedReport.customerName}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setPrintType('PROJECT');
                    setPrintProjectId(selectedReport.projectId);
                    setIsPrintModalOpen(true);
                  }}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold px-3 py-1.5 rounded-xl text-xs inline-flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Printer className="w-4 h-4 text-amber-400" />
                  <span>Cetak PDF Project</span>
                </button>

                <button
                  onClick={() => setIsExpenseModalOpen(true)}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-xl text-xs inline-flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Catat Biaya Project</span>
                </button>

                <button 
                  onClick={() => setSelectedDetailProjectId(null)} 
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Profitability Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Harga Quotation</span>
                <div className="text-base font-extrabold text-white mt-1">{formatIDR(selectedReport.sellingPrice)}</div>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Total HPP Project</span>
                <div className="text-base font-extrabold text-amber-400 mt-1">{formatIDR(selectedReport.totalActualHPP)}</div>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Estimasi Profit Bersih</span>
                <div className={`text-base font-extrabold mt-1 ${selectedReport.actualProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatIDR(selectedReport.actualProfit)}
                </div>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase">Margin Keuntungan</span>
                <div className="text-base font-extrabold text-slate-200 mt-1">
                  {selectedReport.marginPercent}% 
                  <span className={`ml-2 text-xs font-medium px-2 py-0.5 rounded-full ${
                    selectedReport.status === 'Untung' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                  }`}>
                    {selectedReport.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Cost Component Breakdown Tabs / Sections */}
            <div className="space-y-4">
              
              {/* BBB Section */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Boxes className="w-4 h-4 text-amber-400" />
                    1. BBB (Biaya Bahan Baku / Material): {formatIDR(selectedReport.costMaterial)}
                  </h4>
                  <span className="text-xs text-slate-400">Total {selectedBOMs.length} Item BOM</span>
                </div>

                {selectedBOMs.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Belum ada item BOM khusus. Menggunakan estimasi default 45% dari harga jual.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedBOMs.map((b) => (
                      <div key={b.id} className="flex items-center justify-between text-xs bg-slate-900 p-2 rounded-lg border border-slate-800">
                        <span className="font-semibold text-slate-200">{b.materialName} ({b.qty} {b.unit})</span>
                        <span className="text-amber-400 font-bold">
                          {formatIDR(b.purchased ? (b.actualTotalCost || (b.qty * b.actualUnitPrice)) : (b.qty * b.estimatedUnitPrice))}
                          <span className="ml-2 text-[10px] text-slate-400 font-normal">
                            ({b.purchased ? `Status: ${b.source === 'STOK_GUDANG' ? 'Stok Gudang' : 'Dibeli'}` : 'Estimasi'})
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* BTKL Section */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-400" />
                    2. BTKL (Biaya Tenaga Kerja / Vendor Jahit, Bordir, Sablon): {formatIDR(selectedReport.costLabor)}
                  </h4>
                  <span className="text-xs text-slate-400">Total {selectedSPKs.length} SPK Vendor</span>
                </div>

                {selectedSPKs.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Belum ada SPK terbit. Menggunakan estimasi default 20% dari harga jual.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedSPKs.map((s) => (
                      <div key={s.id} className="flex items-center justify-between text-xs bg-slate-900 p-2 rounded-lg border border-slate-800">
                        <span className="font-semibold text-slate-200">{s.spkNo} - {s.vendorName} ({s.vendorType})</span>
                        <span className="text-blue-400 font-bold">
                          {formatIDR(s.totalBudget || (s.ratePerPcs ? s.ratePerPcs * (s.items?.reduce((q, i) => q + i.qty, 0) || 0) : 0))}
                          <span className="ml-2 text-[10px] text-slate-400 font-normal">({s.status})</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* BOP Section */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-emerald-400" />
                    3. BOP (Overhead, Packaging, Ongkir & Lainnya): {formatIDR(selectedReport.costOverhead)}
                  </h4>
                  <span className="text-xs text-slate-400">{selectedTxs.length} Transaksi Terpencatat</span>
                </div>

                {selectedTxs.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Belum ada pengeluaran overhead tambahan yang dicatat untuk project ini.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedTxs.map((t) => (
                      <div key={t.id} className="flex items-center justify-between text-xs bg-slate-900 p-2 rounded-lg border border-slate-800">
                        <span className="font-semibold text-slate-200">{t.category}: {t.notes}</span>
                        <span className="text-emerald-400 font-bold">{formatIDR(t.amount)} ({t.date})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* Modal Actions Footer */}
            <div className="flex items-center justify-end border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => setSelectedDetailProjectId(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl"
              >
                Tutup Detail HPP
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Modal Quick Add Expense */}
      {isExpenseModalOpen && selectedProj && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">Catat Pengeluaran Project</h3>
              <button onClick={() => setIsExpenseModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Kategori Pengeluaran</label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="Pembelian Material">Biaya Material (BBB)</option>
                  <option value="Upah Vendor">Upah Vendor Jahit / Bordir / Sablon (BTKL)</option>
                  <option value="Biaya Operasional">Biaya Overhead / Operasional (BOP)</option>
                  <option value="Ongkir">Biaya Pengiriman / Ongkir (BOP)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Nominal Biaya (Rp)</label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none font-bold text-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Sumber Rekening Pembayaran</label>
                <select
                  value={expenseAccount}
                  onChange={(e) => setExpenseAccount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                >
                  {bankAccounts.map(b => (
                    <option key={b.id} value={b.name}>
                      {b.name} (Saldo: {formatIDR(getAccountBalance(b.name))})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Catatan / Keterangan</label>
                <input
                  type="text"
                  placeholder="Contoh: Pembelian kancing, benang, plastik packing, dsb."
                  value={expenseNotes}
                  onChange={(e) => setExpenseNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md"
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE PDF MODAL */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl w-full max-w-3xl shadow-2xl p-8 space-y-6 printable-area">
            
            {/* Header Document Letterhead */}
            <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={companyProfile?.logoUrl || "/savz-logo.jpg"}
                  alt={companyProfile?.companyName || "savz.ofc"}
                  className="w-12 h-12 rounded-xl object-cover border border-slate-300 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">{companyProfile?.companyName || "savz.ofc"}</h1>
                  <p className="text-xs text-amber-600 font-bold">{companyProfile?.tagline || "Your Solution For Every Custom Need"}</p>
                  <p className="text-[11px] text-slate-500">{companyProfile?.workshopAddress} | {companyProfile?.email}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-800 px-2.5 py-1 rounded border border-slate-300">
                  OFFICIAL REPORT
                </span>
                <p className="text-[10px] text-slate-500 mt-1">Tanggal: {new Date().toLocaleDateString('id-ID')}</p>
              </div>
            </div>

            {/* Document Content according to printType */}
            {printType === 'CASHFLOW' ? (
              <div className="space-y-4">
                <div className="text-center bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <h2 className="text-base font-black text-slate-900 uppercase">LAPORAN ARUS KAS (CASH FLOW STATEMENT)</h2>
                  <p className="text-xs text-slate-600">Ringkasan Penerimaan dan Pengeluaran Kas Operasional Konveksi</p>
                </div>

                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                    <span className="text-[11px] font-bold text-emerald-800 uppercase">Total Cash In</span>
                    <div className="text-lg font-black text-emerald-700">{formatIDR(totalCashIn)}</div>
                  </div>
                  <div className="p-3 bg-rose-50 rounded-lg border border-rose-200">
                    <span className="text-[11px] font-bold text-rose-800 uppercase">Total Cash Out</span>
                    <div className="text-lg font-black text-rose-700">{formatIDR(totalCashOut)}</div>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <span className="text-[11px] font-bold text-blue-800 uppercase">Net Operating Cash</span>
                    <div className="text-lg font-black text-blue-700">{formatIDR(netOperatingCashFlow)}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-bold text-xs uppercase text-slate-700 border-b border-slate-300 pb-1">Detail Penerimaan Kas (Cash In)</h3>
                  <table className="w-full text-xs text-left border border-slate-200">
                    <thead className="bg-slate-100 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-1.5">Tanggal</th>
                        <th className="p-1.5">Kategori / Keterangan</th>
                        <th className="p-1.5">Akun</th>
                        <th className="p-1.5 text-right">Jumlah</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cashInTransactions.map(t => (
                        <tr key={t.id} className="border-b border-slate-100">
                          <td className="p-1.5">{t.date}</td>
                          <td className="p-1.5 font-medium">{t.notes || t.category}</td>
                          <td className="p-1.5">{t.account}</td>
                          <td className="p-1.5 text-right font-bold text-emerald-700">+{formatIDR(t.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-2">
                  <h3 className="font-bold text-xs uppercase text-slate-700 border-b border-slate-300 pb-1">Detail Pengeluaran Kas (Cash Out)</h3>
                  <table className="w-full text-xs text-left border border-slate-200">
                    <thead className="bg-slate-100 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-1.5">Tanggal</th>
                        <th className="p-1.5">Kategori / Keterangan</th>
                        <th className="p-1.5">Akun</th>
                        <th className="p-1.5 text-right">Jumlah</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cashOutTransactions.map(t => (
                        <tr key={t.id} className="border-b border-slate-100">
                          <td className="p-1.5">{t.date}</td>
                          <td className="p-1.5 font-medium">{t.notes || t.category}</td>
                          <td className="p-1.5">{t.account}</td>
                          <td className="p-1.5 text-right font-bold text-rose-700">-{formatIDR(t.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : printType === 'PROJECT' && selectedReport ? (
              <div className="space-y-4">
                <div className="text-center bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <h2 className="text-base font-black text-slate-900 uppercase">LAPORAN RINCIAN HPP & PROFIT PROJECT</h2>
                  <p className="text-xs text-slate-600">Project: <strong>{selectedReport.projectName}</strong> — Customer: <strong>{selectedReport.customerName}</strong></p>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2 border border-slate-200 rounded bg-slate-50">
                    <div className="text-[10px] text-slate-500 font-bold">Harga Quotation</div>
                    <div className="font-extrabold text-slate-900 mt-0.5">{formatIDR(selectedReport.sellingPrice)}</div>
                  </div>
                  <div className="p-2 border border-slate-200 rounded bg-slate-50">
                    <div className="text-[10px] text-slate-500 font-bold">Total HPP Project</div>
                    <div className="font-extrabold text-amber-700 mt-0.5">{formatIDR(selectedReport.totalActualHPP)}</div>
                  </div>
                  <div className="p-2 border border-slate-200 rounded bg-slate-50">
                    <div className="text-[10px] text-slate-500 font-bold">Profit Bersih</div>
                    <div className="font-extrabold text-emerald-700 mt-0.5">{formatIDR(selectedReport.actualProfit)}</div>
                  </div>
                  <div className="p-2 border border-slate-200 rounded bg-slate-50">
                    <div className="text-[10px] text-slate-500 font-bold">Margin Profit</div>
                    <div className="font-extrabold text-blue-700 mt-0.5">{selectedReport.marginPercent}%</div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <h3 className="font-bold uppercase text-slate-800 border-b border-slate-300 pb-1">Komponen Biaya HPP (Cost Breakdown)</h3>
                  <table className="w-full text-left border border-slate-200">
                    <thead className="bg-slate-100 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-2">Elemen HPP</th>
                        <th className="p-2 text-right">Biaya (Rp)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-slate-100">
                        <td className="p-2 font-medium">1. Biaya Bahan Baku (BBB - Material Fabrics & Accessories)</td>
                        <td className="p-2 text-right font-bold">{formatIDR(selectedReport.costMaterial)}</td>
                      </tr>
                      <tr className="border-b border-slate-100">
                        <td className="p-2 font-medium">2. Biaya Tenaga Kerja Langsung (BTKL - Upah SPK Vendor)</td>
                        <td className="p-2 text-right font-bold">{formatIDR(selectedReport.costLabor)}</td>
                      </tr>
                      <tr className="border-b border-slate-100">
                        <td className="p-2 font-medium">3. Biaya Overhead Pabrik Direct (BOP - Packaging & Freight)</td>
                        <td className="p-2 text-right font-bold">{formatIDR(selectedReport.costOverhead)}</td>
                      </tr>
                      <tr className="bg-slate-50 font-black border-t-2 border-slate-300">
                        <td className="p-2 uppercase">TOTAL HPP PROJECT REALISASI</td>
                        <td className="p-2 text-right text-amber-800">{formatIDR(selectedReport.totalActualHPP)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* SUMMARY REPORT */
              <div className="space-y-4">
                <div className="text-center bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <h2 className="text-base font-black text-slate-900 uppercase">LAPORAN EKSEKUTIF PROFIT & HPP PRODUKSI</h2>
                  <p className="text-xs text-slate-600">Ringkasan Kinerja Seluruh Project Konveksi Active & Finished</p>
                </div>

                <table className="w-full text-xs text-left border border-slate-200">
                  <thead className="bg-slate-100 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-2">Nama Project</th>
                      <th className="p-2">Customer</th>
                      <th className="p-2">Catatan / Keterangan</th>
                      <th className="p-2 text-right">Harga Jual</th>
                      <th className="p-2 text-right">Total HPP</th>
                      <th className="p-2 text-right">Profit Bersih</th>
                      <th className="p-2 text-center">Margin %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-4 text-center text-slate-500 italic">
                          Tidak ada data project pada periode ini.
                        </td>
                      </tr>
                    ) : (
                      reports.map(r => (
                        <tr key={r.projectId} className="border-b border-slate-100">
                          <td className="p-2 font-bold text-slate-900">{r.projectName}</td>
                          <td className="p-2">{r.customerName}</td>
                          <td className="p-2 text-slate-700">{r.notes || '-'}</td>
                          <td className="p-2 text-right">{formatIDR(r.sellingPrice)}</td>
                          <td className="p-2 text-right text-amber-800">{formatIDR(r.totalActualHPP)}</td>
                          <td className={`p-2 text-right font-bold ${r.actualProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {formatIDR(r.actualProfit)}
                          </td>
                          <td className="p-2 text-center font-bold">{r.marginPercent}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Official Signatures */}
            <div className="pt-6 border-t border-slate-200 grid grid-cols-2 text-center text-xs text-slate-800">
              <div>
                <p className="font-semibold text-slate-600">Dibuat Oleh,</p>
                <div className="h-12 flex items-center justify-center my-1">
                  <span className="text-slate-400 italic text-[11px]">Tim Keuangan</span>
                </div>
                <p className="font-bold text-slate-900 border-t border-slate-400 pt-1 w-48 mx-auto">
                  ( Finance Admin )
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-600">Disetujui Oleh,</p>
                {companyProfile?.signatureUrl ? (
                  <img src={companyProfile.signatureUrl} alt="TTD Digital" className="h-12 object-contain mx-auto my-1" />
                ) : (
                  <div className="h-12"></div>
                )}
                <p className="font-bold text-slate-900 border-t border-slate-400 pt-1 w-48 mx-auto">
                  ( {companyProfile?.signatureName || 'Fakhri Sabilla Arby'} )
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {companyProfile?.signatureTitle || 'Owner savz.ofc'}
                </p>
              </div>
            </div>

            {/* Modal Controls (Hidden when printing) */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 no-print">
              <button
                type="button"
                onClick={() => setIsPrintModalOpen(false)}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl font-bold text-xs"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Simpan Sebagai PDF</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
