import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { 
  DollarSign, 
  TrendingUp, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  ArrowUpRight, 
  Briefcase,
  Users,
  Truck,
  Sparkles,
  ShoppingBag,
  Package,
  Layers,
  Shirt,
  Box,
  Tag,
  PieChart,
  CheckCircle2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

export const Dashboard: React.FC<{ onNavigate: (tab: any) => void }> = ({ onNavigate }) => {
  const { projects, customers, vendors, financeTransactions, getAllProjectsProfitReports, companyProfile } = useERP();
  const [volumeFilter, setVolumeFilter] = useState<'active' | 'all'>('active');

  const profitReports = getAllProjectsProfitReports();

  // Metrics Calculations
  const totalOmzet = projects.reduce((sum, p) => sum + p.totalSellingPrice, 0);
  const totalProfit = profitReports.reduce((sum, r) => sum + r.actualProfit, 0);

  const totalIncome = financeTransactions
    .filter(t => t.type === 'INCOME_DP' || t.type === 'INCOME_PELUNASAN')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = financeTransactions
    .filter(t => t.type.startsWith('EXPENSE_'))
    .reduce((sum, t) => sum + t.amount, 0);

  const netCashFlow = totalIncome - totalExpenses;

  const totalPaidByCustomers = profitReports.reduce((sum, r) => sum + r.paidIncome, 0);
  const outstandingInvoice = Math.max(0, totalOmzet - totalPaidByCustomers);

  const runningProjectsCount = projects.filter(p => p.status === 'In Production' || p.status === 'Invoice DP' || p.status === 'QC').length;
  const completedProjectsCount = projects.filter(p => p.status === 'Closed' || p.status === 'Delivered').length;

  const todayStr = new Date().toISOString().split('T')[0];
  const delayedProjectsCount = projects.filter(p => p.deadline < todayStr && p.status !== 'Closed' && p.status !== 'Delivered').length;

  // Active Sales Orders (SO) & Quantity Metrics
  const activeSOProjects = projects.filter(p => (p.salesOrderNo || p.status !== 'Quotation') && p.status !== 'Closed' && p.status !== 'Cancelled');
  const allSOProjects = projects.filter(p => p.salesOrderNo || p.status !== 'Quotation');
  
  const activeTotalQtyPcs = activeSOProjects.reduce((sum, p) => 
    sum + (p.items || []).reduce((iSum, item) => iSum + (Number(item.qty) || 0), 0), 0
  );

  const completedTotalQtyPcs = projects.filter(p => p.status === 'Closed' || p.status === 'Delivered').reduce((sum, p) => 
    sum + (p.items || []).reduce((iSum, item) => iSum + (Number(item.qty) || 0), 0), 0
  );

  const allTimeTotalQtyPcs = projects.reduce((sum, p) => 
    sum + (p.items || []).reduce((iSum, item) => iSum + (Number(item.qty) || 0), 0), 0
  );

  // Categorize Product Logic
  const getProductCategory = (productName: string = ''): string => {
    const lower = productName.toLowerCase();
    if (lower.includes('kaos') || lower.includes('polo') || lower.includes('tshirt') || lower.includes('t-shirt') || lower.includes('jersey') || lower.includes('raglan') || lower.includes('singlet')) {
      return 'Kaos, Polo & Jersey';
    }
    if (lower.includes('jaket') || lower.includes('hoodie') || lower.includes('sweater') || lower.includes('rompi') || lower.includes('vest') || lower.includes('varsity') || lower.includes('parka') || lower.includes('windbreaker') || lower.includes('outer')) {
      return 'Jaket, Hoodie & Rompi';
    }
    if (lower.includes('kemeja') || lower.includes('pdl') || lower.includes('pdh') || lower.includes('wearpack') || lower.includes('seragam') || lower.includes('blazer') || lower.includes('jas') || lower.includes('tactical')) {
      return 'Kemeja, PDL/PDH & Wearpack';
    }
    if (lower.includes('celana') || lower.includes('chino') || lower.includes('jeans') || lower.includes('short') || lower.includes('pants') || lower.includes('jogger')) {
      return 'Celana & Pants';
    }
    if (lower.includes('topi') || lower.includes('tas') || lower.includes('rimba') || lower.includes('tote') || lower.includes('pouch') || lower.includes('lanyard') || lower.includes('goodie') || lower.includes('masker') || lower.includes('slayer') || lower.includes('handuk')) {
      return 'Topi, Tas & Aksesoris';
    }
    return 'Lainnya / Custom';
  };

  // Category Aggregation
  const categoryConfig: { [key: string]: { icon: any; color: string; bg: string; border: string; bar: string } } = {
    'Kaos, Polo & Jersey': { icon: Shirt, color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30', bar: 'bg-blue-500' },
    'Jaket, Hoodie & Rompi': { icon: Box, color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30', bar: 'bg-amber-500' },
    'Kemeja, PDL/PDH & Wearpack': { icon: Layers, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', bar: 'bg-emerald-500' },
    'Celana & Pants': { icon: Tag, color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30', bar: 'bg-purple-500' },
    'Topi, Tas & Aksesoris': { icon: Package, color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30', bar: 'bg-cyan-500' },
    'Lainnya / Custom': { icon: PieChart, color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/30', bar: 'bg-slate-500' }
  };

  const categoriesMap: { [catName: string]: { activeQty: number; allQty: number; activeItems: number; allItems: number } } = {
    'Kaos, Polo & Jersey': { activeQty: 0, allQty: 0, activeItems: 0, allItems: 0 },
    'Jaket, Hoodie & Rompi': { activeQty: 0, allQty: 0, activeItems: 0, allItems: 0 },
    'Kemeja, PDL/PDH & Wearpack': { activeQty: 0, allQty: 0, activeItems: 0, allItems: 0 },
    'Celana & Pants': { activeQty: 0, allQty: 0, activeItems: 0, allItems: 0 },
    'Topi, Tas & Aksesoris': { activeQty: 0, allQty: 0, activeItems: 0, allItems: 0 },
    'Lainnya / Custom': { activeQty: 0, allQty: 0, activeItems: 0, allItems: 0 },
  };

  projects.forEach(p => {
    const isActive = p.status !== 'Closed' && p.status !== 'Cancelled';
    (p.items || []).forEach(item => {
      const cat = getProductCategory(item.productName);
      const qty = Number(item.qty) || 0;
      if (!categoriesMap[cat]) {
        categoriesMap[cat] = { activeQty: 0, allQty: 0, activeItems: 0, allItems: 0 };
      }
      categoriesMap[cat].allQty += qty;
      categoriesMap[cat].allItems += 1;
      if (isActive) {
        categoriesMap[cat].activeQty += qty;
        categoriesMap[cat].activeItems += 1;
      }
    });
  });

  // Chart Data
  const chartData = profitReports.map(r => ({
    name: r.projectName.length > 18 ? r.projectName.substring(0, 18) + '...' : r.projectName,
    Omzet: r.sellingPrice,
    HPP: r.totalActualHPP,
    Profit: r.actualProfit,
    status: r.status
  }));

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-6 rounded-2xl border border-slate-800 text-slate-100 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Briefcase className="w-48 h-48 text-amber-400" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{companyProfile?.companyName || 'savz.ofc'} - {companyProfile?.tagline || 'Your Solution For Every Custom Need'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Pusat Operasional & Analisa Profit Real-Time
          </h1>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            Pantau arus kas, status produksi vendor, penggunaan material BOM, dan analisa profitabilitas aktual dari seluruh project konveksi {companyProfile?.companyName?.toUpperCase() || 'SAVZ'} secara presisi.
          </p>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Omzet Card */}
        <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Omzet (Penjualan)</span>
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-white">{formatIDR(totalOmzet)}</div>
            <p className="text-xs text-slate-400 mt-1">{projects.length} Total Project Terdaftar</p>
          </div>
        </div>

        {/* Profit Card */}
        <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Profit Aktual</span>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-2xl font-black ${totalProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatIDR(totalProfit)}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Rata-rata Margin: {totalOmzet > 0 ? Math.round((totalProfit / totalOmzet) * 100) : 0}%
            </p>
          </div>
        </div>

        {/* Cash Flow Card */}
        <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Bersih Arus Kas (Cash Flow)</span>
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-2xl font-black ${netCashFlow >= 0 ? 'text-amber-400' : 'text-rose-400'}`}>
              {formatIDR(netCashFlow)}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
              <span className="text-emerald-400">Masuk: {formatIDR(totalIncome)}</span>
            </div>
          </div>
        </div>

        {/* Outstanding Invoice Card */}
        <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Piutang / Outstanding</span>
            <div className="p-2 bg-rose-500/10 text-rose-400 rounded-lg">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-rose-400">{formatIDR(outstandingInvoice)}</div>
            <p className="text-xs text-slate-400 mt-1">Belum dilunasi customer</p>
          </div>
        </div>

      </div>

      {/* Operational Status Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        <button 
          onClick={() => onNavigate('kanban')}
          className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 flex items-center justify-between hover:bg-slate-800 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">{runningProjectsCount} Project</div>
              <div className="text-xs text-slate-400">Sedang Berjalan di Produksi</div>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-500" />
        </button>

        <button 
          onClick={() => onNavigate('projects')}
          className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 flex items-center justify-between hover:bg-slate-800 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">{completedProjectsCount} Project</div>
              <div className="text-xs text-slate-400">Project Selesai & Lunas</div>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-500" />
        </button>

        <button 
          onClick={() => onNavigate('kanban')}
          className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 flex items-center justify-between hover:bg-slate-800 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-500/10 text-rose-400 rounded-lg">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-white">{delayedProjectsCount} Project</div>
              <div className="text-xs text-slate-400">Melewati Deadline</div>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-500" />
        </button>

      </div>

      {/* Active SO & Volume Quantity Breakdown (Pcs by Category) */}
      <div className="bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <span>Monitor Active Sales Orders (SO) & Volume Produksi (Pcs)</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Ringkasan kuantitas pesanan aktif dan rincian total pcs per kategori produk
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setVolumeFilter('active')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                volumeFilter === 'active'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Project Aktif ({activeSOProjects.length} SO)
            </button>
            <button
              onClick={() => setVolumeFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                volumeFilter === 'all'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Semua Project ({projects.length} Total)
            </button>
          </div>
        </div>

        {/* Volume Header Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            onClick={() => onNavigate('sales-orders')}
            className="p-4 bg-slate-950/80 hover:bg-slate-800/80 rounded-xl border border-slate-800/80 text-left transition-all group cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active SO (Sales Orders)</span>
              <div className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg group-hover:scale-110 transition-transform">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-white">{activeSOProjects.length}</span>
              <span className="text-xs font-semibold text-blue-400">Order Aktif</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Dari total {allSOProjects.length} SO terdaftar</p>
          </button>

          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Qty Produksi Aktif</span>
              <div className="p-1.5 bg-amber-500/10 text-amber-400 rounded-lg">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-amber-400">{activeTotalQtyPcs.toLocaleString('id-ID')}</span>
              <span className="text-xs font-bold text-amber-300">Pcs</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Sedang dikerjakan di vendor / workshop</p>
          </div>

          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Qty Selesai & Lunas</span>
              <div className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-emerald-400">{completedTotalQtyPcs.toLocaleString('id-ID')}</span>
              <span className="text-xs font-bold text-emerald-300">Pcs</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Project status Closed / Delivered</p>
          </div>

          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Volume All-Time</span>
              <div className="p-1.5 bg-purple-500/10 text-purple-400 rounded-lg">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-purple-300">{allTimeTotalQtyPcs.toLocaleString('id-ID')}</span>
              <span className="text-xs font-bold text-purple-200">Pcs</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Akumulasi seluruh produksi konveksi</p>
          </div>
        </div>

        {/* Category Breakdown Grid */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <span>Rincian Volume Pcs Per Kategori Produk</span>
              <span className="text-[10px] bg-slate-800 text-amber-400 px-2 py-0.5 rounded-full font-semibold border border-slate-700">
                {volumeFilter === 'active' ? 'Filter: Project Aktif' : 'Filter: All Time'}
              </span>
            </h3>
            <span className="text-xs text-slate-400">
              Total Target Display: <strong className="text-white">{(volumeFilter === 'active' ? activeTotalQtyPcs : allTimeTotalQtyPcs).toLocaleString('id-ID')} Pcs</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(categoriesMap).map(([catName, data]) => {
              const conf = categoryConfig[catName] || categoryConfig['Lainnya / Custom'];
              const IconComp = conf.icon;
              const currentQty = volumeFilter === 'active' ? data.activeQty : data.allQty;
              const currentItemsCount = volumeFilter === 'active' ? data.activeItems : data.allItems;
              const baseTotal = volumeFilter === 'active' ? activeTotalQtyPcs : allTimeTotalQtyPcs;
              const percent = baseTotal > 0 ? Math.round((currentQty / baseTotal) * 100) : 0;

              return (
                <div key={catName} className="p-4 bg-slate-950/90 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 ${conf.bg} ${conf.color} border ${conf.border} rounded-xl`}>
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-white text-xs sm:text-sm">{catName}</div>
                        <div className="text-[11px] text-slate-400">{currentItemsCount} Item Varian</div>
                      </div>
                    </div>
                    <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${conf.bg} ${conf.color} border ${conf.border}`}>
                      {percent}%
                    </span>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between mb-1.5">
                      <span className="text-slate-400 text-xs font-semibold">Total Jumlah Qty:</span>
                      <span className="text-lg font-black text-white">
                        {currentQty.toLocaleString('id-ID')} <span className="text-xs text-amber-400 font-bold">Pcs</span>
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${conf.bar} transition-all duration-500 rounded-full`}
                        style={{ width: `${Math.min(100, Math.max(percent > 0 ? percent : (currentQty > 0 ? 5 : 0)))}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Profit per Project Chart */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-white">Analisa Perbandingan Omzet vs HPP & Profit</h2>
            <p className="text-xs text-slate-400">Grafik visualisasi struktur biaya aktual dan keuntungan setiap project</p>
          </div>
          <button 
            onClick={() => onNavigate('hpp-profit')}
            className="text-xs text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1"
          >
            Lihat Laporan Lengkap <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="h-72 w-full mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `Rp${v / 1000000}M`} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#f8fafc' }}
                formatter={(val: any) => [formatIDR(Number(val)), '']}
              />
              <Bar dataKey="Omzet" fill="#3b82f6" name="Harga Jual (Omzet)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="HPP" fill="#f59e0b" name="HPP Aktual" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Profit" name="Profit" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.Profit >= 0 ? '#10b981' : '#f43f5e'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* PRD Section 19: Profit per Project Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Profit per Project (Analisa Detail)</h2>
            <p className="text-xs text-slate-400">Rincian biaya aktual Material (BBB), Vendor (BTKL), Operasional (BOP) vs Profit</p>
          </div>
          <button
            onClick={() => onNavigate('projects')}
            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700 transition-colors font-medium"
          >
            Kelola Project
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Nama Project</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Harga Jual</th>
                <th className="px-4 py-3 text-right">Material (BBB)</th>
                <th className="px-4 py-3 text-right">Vendor (BTKL)</th>
                <th className="px-4 py-3 text-right">Operasional (BOP)</th>
                <th className="px-4 py-3 text-right">Total HPP</th>
                <th className="px-4 py-3 text-right">Profit</th>
                <th className="px-4 py-3 text-center">Margin</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {profitReports.map((report) => (
                <tr key={report.projectId} className="hover:bg-slate-800/50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-white truncate max-w-[200px]">
                    {report.projectName}
                  </td>
                  <td className="px-4 py-3 text-slate-300 truncate max-w-[150px]">
                    {report.customerName}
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
                  <td className="px-4 py-3 text-right font-semibold text-amber-400">
                    {formatIDR(report.totalActualHPP)}
                  </td>
                  <td className={`px-4 py-3 text-right font-bold ${report.actualProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatIDR(report.actualProfit)}
                  </td>
                  <td className="px-4 py-3 text-center font-medium text-slate-200">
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Customers & Top Vendors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Top Customers */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-400" />
              <h3 className="font-bold text-white">Top Customer</h3>
            </div>
            <button onClick={() => onNavigate('crm')} className="text-xs text-amber-400 hover:underline">
              Kelola CRM
            </button>
          </div>
          <div className="space-y-3">
            {customers.slice(0, 4).map((c) => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
                <div>
                  <div className="font-semibold text-white text-sm">{c.company || c.name}</div>
                  <div className="text-xs text-slate-400">{c.phone} • Ref: {c.reference}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-amber-400">
                    {formatIDR(projects.filter(p => p.customerId === c.id).reduce((sum, p) => sum + p.totalSellingPrice, 0))}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {projects.filter(p => p.customerId === c.id).length} Orders
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Vendors */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Truck className="w-5 h-5 text-blue-400" />
              <h3 className="font-bold text-white">Mitra Vendor SAVZ</h3>
            </div>
            <button onClick={() => onNavigate('vendors')} className="text-xs text-blue-400 hover:underline">
              Kelola Vendor
            </button>
          </div>
          <div className="space-y-3">
            {vendors.slice(0, 4).map((v) => (
              <div key={v.id} className="flex items-center justify-between p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
                <div>
                  <div className="font-semibold text-white text-sm">{v.name}</div>
                  <div className="text-xs text-slate-400">{v.phone} • Kategori: {v.type}</div>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-800 text-slate-300 border border-slate-700">
                    {v.notes.substring(0, 30)}...
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
