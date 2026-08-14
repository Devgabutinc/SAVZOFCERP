import React, { useState, useMemo } from 'react';
import { useERP } from '../context/ERPContext';
import { InventoryItem, InventoryMovement } from '../types';
import { 
  Boxes, 
  Plus, 
  ArrowDownRight, 
  ArrowUpRight, 
  History, 
  Layers,
  X,
  Briefcase,
  AlertCircle,
  Edit3,
  Trash2,
  Save,
  ShoppingCart,
  PackagePlus,
  Building2,
  Wallet,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Info,
  DollarSign,
  ArrowRight,
  TrendingDown,
  Tag
} from 'lucide-react';

export const InventoryModule: React.FC = () => {
  const { 
    inventory, 
    projects, 
    bankAccounts,
    getAccountBalance,
    addInventoryMovement, 
    updateInventoryItem, 
    deleteInventoryItem 
  } = useERP();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');
  const [stockSort, setStockSort] = useState<'ALL' | 'LOW' | 'HIGH_VALUE'>('ALL');

  // Selected item for History modal
  const [selectedMaterial, setSelectedMaterial] = useState<string | null>(null);

  // Modal State for New Movement
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Edit Inventory State
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Kain');
  const [editUnit, setEditUnit] = useState('Meter');
  const [editStock, setEditStock] = useState<number>(0);
  const [editPrice, setEditPrice] = useState<number>(0);

  // Form State for Movement (IN / OUT)
  const [movementType, setMovementType] = useState<'IN' | 'OUT'>('IN');
  
  // For STOK MASUK (IN): Beli Baru (Kas) vs Sisa Stok/Opname (Non-Kas)
  const [inflowSource, setInflowSource] = useState<'PURCHASE' | 'OPNAME'>('PURCHASE');
  const [selectedPaymentAccount, setSelectedPaymentAccount] = useState<string>(
    bankAccounts[0]?.name || 'Bank BCA Utama'
  );
  const [supplierName, setSupplierName] = useState('');
  const [opnameReason, setOpnameReason] = useState<'SISA_PRODUKSI' | 'STOK_OPNAME' | 'STOK_AWAL'>('SISA_PRODUKSI');

  // Material Details
  const [materialName, setMaterialName] = useState('');
  const [category, setCategory] = useState('Kain');
  const [unit, setUnit] = useState('Meter');
  const [qty, setQty] = useState<number>(10);
  const [unitPrice, setUnitPrice] = useState<number>(35000);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [notes, setNotes] = useState('');

  const activeItem = selectedMaterial ? inventory.find(i => i.id === selectedMaterial) : null;

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  // Open Movement Modal with prefilled material
  const handleOpenMovementModal = (
    type: 'IN' | 'OUT' = 'IN', 
    prefill?: { name: string; cat: string; un: string; price: number }
  ) => {
    setMovementType(type);
    if (prefill) {
      setMaterialName(prefill.name);
      setCategory(prefill.cat);
      setUnit(prefill.un);
      setUnitPrice(prefill.price);
      setQty(type === 'IN' ? 10 : 1);
    } else {
      setMaterialName('');
      setCategory('Kain');
      setUnit('Meter');
      setQty(10);
      setUnitPrice(35000);
    }
    setInflowSource('PURCHASE');
    setSelectedPaymentAccount(bankAccounts[0]?.name || 'Bank BCA Utama');
    setSupplierName('');
    setOpnameReason('SISA_PRODUKSI');
    setSelectedProjectId('');
    setNotes('');
    setIsModalOpen(true);
  };

  const handleStartEdit = (inv: InventoryItem) => {
    setEditingItem(inv);
    setEditName(inv.materialName);
    setEditCategory(inv.category);
    setEditUnit(inv.unit);
    setEditStock(inv.currentStock);
    setEditPrice(inv.avgUnitPrice);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editName.trim()) return;

    await updateInventoryItem(editingItem.id, {
      materialName: editName.trim(),
      category: editCategory,
      unit: editUnit.trim(),
      currentStock: editStock,
      avgUnitPrice: editPrice,
    });

    setIsEditModalOpen(false);
    setEditingItem(null);
  };

  const handleDeleteInventory = async (inv: InventoryItem) => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus material "${inv.materialName}" dari inventory? Data stok & riwayat mutasi terkait akan dihapus.`)) {
      await deleteInventoryItem(inv.id);
    }
  };

  const handleSubmitMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!materialName.trim() || qty <= 0) return;

    const proj = projects.find(p => p.id === selectedProjectId);

    if (movementType === 'IN') {
      const isPurchase = inflowSource === 'PURCHASE';
      const sourceType = isPurchase 
        ? 'PEMBELIAN_KAS' 
        : opnameReason;

      let movementNotes = notes.trim();
      if (!movementNotes) {
        if (isPurchase) {
          movementNotes = `Pembelian Material (${supplierName ? 'Supplier: ' + supplierName : 'Kas/Bank ' + selectedPaymentAccount})`;
        } else if (opnameReason === 'SISA_PRODUKSI') {
          movementNotes = 'Sisa Kain / Material Produksi (Tanpa Kas)';
        } else if (opnameReason === 'STOK_OPNAME') {
          movementNotes = 'Penyesuaian Stock Opname Fisik Gudang';
        } else {
          movementNotes = 'Stok Awal / Modal Awal (Tanpa Kas)';
        }
      }

      addInventoryMovement(
        materialName.trim(),
        category,
        unit.trim(),
        'IN',
        qty,
        unitPrice,
        undefined,
        undefined,
        movementNotes,
        {
          isPurchase,
          paymentAccount: isPurchase ? selectedPaymentAccount : undefined,
          supplier: isPurchase ? supplierName : undefined,
          sourceType
        }
      );
    } else {
      // OUT movement
      let movementNotes = notes.trim();
      if (!movementNotes) {
        movementNotes = proj ? `Dipakai Produksi: ${proj.projectName}` : 'Pemakaian Workshop / Sample';
      }

      addInventoryMovement(
        materialName.trim(),
        category,
        unit.trim(),
        'OUT',
        qty,
        unitPrice,
        proj?.id,
        proj?.projectName,
        movementNotes,
        {
          isPurchase: false,
          sourceType: proj ? 'PENGGUNAAN_PROJECT' : 'PENYESUAIAN'
        }
      );
    }

    setIsModalOpen(false);
  };

  // Filtered & Sorted Inventory List
  const filteredInventory = useMemo(() => {
    return inventory.filter(item => {
      const matchQuery = 
        item.materialName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchCat = selectedCategoryFilter === 'ALL' || item.category === selectedCategoryFilter;

      if (!matchQuery || !matchCat) return false;

      if (stockSort === 'LOW') return item.currentStock <= 5;
      return true;
    }).sort((a, b) => {
      if (stockSort === 'HIGH_VALUE') return b.totalStockValue - a.totalStockValue;
      return a.materialName.localeCompare(b.materialName);
    });
  }, [inventory, searchQuery, selectedCategoryFilter, stockSort]);

  // Aggregate Metrics
  const totalAssetValue = inventory.reduce((sum, i) => sum + i.totalStockValue, 0);
  const totalLowStockItems = inventory.filter(i => i.currentStock <= 5).length;
  const categoriesList = Array.from(new Set(inventory.map(i => i.category)));

  // Total Calculation in Modal
  const totalMovementCost = Math.round(qty * unitPrice);

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-xl">
              <Boxes className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                Inventory & Stok Material Gudang
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Pencatatan persediaan kain, benang & aksesoris dengan opsi <strong>Beli Baru (Potong Kas)</strong> atau <strong>Sisa Stok / Opname (Non-Kas)</strong>.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => handleOpenMovementModal('IN')}
            className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition-colors text-xs shadow-md"
          >
            <PackagePlus className="w-4 h-4" />
            <span>+ Tambah Stok Masuk</span>
          </button>

          <button
            onClick={() => handleOpenMovementModal('OUT')}
            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 font-bold px-3.5 py-2.5 rounded-xl transition-colors text-xs shadow-sm"
          >
            <TrendingDown className="w-4 h-4 text-rose-400" />
            <span>- Catat Stok Keluar</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs text-slate-400 font-medium">Total Nilai Aset Sisa Stok</span>
            <div className="text-xl font-bold text-emerald-400 mt-0.5">{formatIDR(totalAssetValue)}</div>
            <span className="text-[11px] text-slate-500">Tercatat di Neraca Keuangan</span>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <Boxes className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs text-slate-400 font-medium">Total Jenis Material</span>
            <div className="text-xl font-bold text-white mt-0.5">{inventory.length} Item</div>
            <span className="text-[11px] text-slate-500">{categoriesList.length} Kategori Tersimpan</span>
          </div>
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs text-slate-400 font-medium">Material Stok Menipis (≤5)</span>
            <div className={`text-xl font-bold mt-0.5 ${totalLowStockItems > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
              {totalLowStockItems} Item
            </div>
            <span className="text-[11px] text-slate-500">Perlu re-order supplier</span>
          </div>
          <div className={`p-3 rounded-xl border ${totalLowStockItems > 0 ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Info Clarity Box */}
      <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-3 text-slate-300">
          <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-white block">Aturan Pengurangan Saldo Kas vs Stock Opname:</span>
            <p className="text-slate-400 mt-0.5">
              • <strong>Beli Baru:</strong> Mengurangi saldo Bank/Kas yang dipilih & masuk laporan Beban Pembelian Material.<br />
              • <strong>Sisa Stok / Opname:</strong> Menambah kuantitas & nilai aset tanpa mengurangi uang kas/bank perusahaan.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-[11px] font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Auto-Sinkron Akuntansi
          </span>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama material (contoh: Cotton Combed, Taslan, Benang)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={stockSort}
              onChange={(e) => setStockSort(e.target.value as any)}
              className="bg-slate-950 border border-slate-700 text-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
            >
              <option value="ALL">Urutkan: Nama (A-Z)</option>
              <option value="HIGH_VALUE">Nilai Aset Tertinggi</option>
              <option value="LOW">Stok Menipis (≤5)</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setSelectedCategoryFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition-colors ${
              selectedCategoryFilter === 'ALL' 
                ? 'bg-amber-500 text-slate-950 shadow-sm' 
                : 'bg-slate-950 hover:bg-slate-800 text-slate-400 border border-slate-800'
            }`}
          >
            Semua ({inventory.length})
          </button>

          {['Kain', 'Benang', 'Polybag', 'Label', 'Hangtag', 'Packaging', 'Aksesoris'].map((cat) => {
            const count = inventory.filter(i => i.category.toLowerCase() === cat.toLowerCase()).length;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition-colors ${
                  selectedCategoryFilter === cat 
                    ? 'bg-amber-500 text-slate-950 shadow-sm' 
                    : 'bg-slate-950 hover:bg-slate-800 text-slate-400 border border-slate-800'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Inventory Stock Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 text-sm font-bold text-white flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span>Daftar Persediaan Material</span>
            <span className="px-2 py-0.5 bg-slate-800 text-slate-300 text-xs rounded-full border border-slate-700">
              {filteredInventory.length} Material
            </span>
          </div>
          <span className="text-xs text-amber-400 font-semibold">
            Total Nilai Aset Terpilih: {formatIDR(filteredInventory.reduce((s, i) => s + i.totalStockValue, 0))}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3.5">Nama Material</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5 text-center">Masuk (IN)</th>
                <th className="px-4 py-3.5 text-center">Dipakai (OUT)</th>
                <th className="px-4 py-3.5 text-center">Stok Sisa</th>
                <th className="px-4 py-3.5 text-right">Harga Rata-Rata</th>
                <th className="px-4 py-3.5 text-right">Nilai Total Aset</th>
                <th className="px-4 py-3.5 text-center">Aksi Cepat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-500 text-xs">
                    <Boxes className="w-8 h-8 text-slate-600 mx-auto mb-2 opacity-50" />
                    Tidak ada material yang cocok dengan filter atau kata kunci pencarian.
                  </td>
                </tr>
              ) : (
                filteredInventory.map((inv) => {
                  const totalIn = (inv.history || []).filter(h => h.type === 'IN').reduce((sum, h) => sum + h.qty, 0);
                  const totalOut = (inv.history || []).filter(h => h.type === 'OUT').reduce((sum, h) => sum + h.qty, 0);
                  const isLow = inv.currentStock <= 5;

                  return (
                    <tr key={inv.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-white">{inv.materialName}</div>
                        {isLow && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 mt-1">
                            <AlertTriangle className="w-3 h-3" /> Stok Menipis
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-block px-2.5 py-0.5 text-[11px] font-semibold bg-slate-800 text-slate-300 rounded-lg border border-slate-700">
                          {inv.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs font-semibold text-emerald-400">
                        +{totalIn} {inv.unit}
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs font-semibold text-rose-400">
                        -{totalOut} {inv.unit}
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold text-base">
                        <span className={inv.currentStock <= 0 ? 'text-rose-400' : isLow ? 'text-amber-400' : 'text-emerald-400'}>
                          {inv.currentStock} {inv.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-300 text-xs">
                        {formatIDR(inv.avgUnitPrice)} / {inv.unit}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-emerald-400 text-xs">
                        {formatIDR(inv.totalStockValue)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          {/* Quick Add Stock Button */}
                          <button
                            onClick={() => handleOpenMovementModal('IN', {
                              name: inv.materialName,
                              cat: inv.category,
                              un: inv.unit,
                              price: inv.avgUnitPrice
                            })}
                            className="px-2.5 py-1 text-xs bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg inline-flex items-center gap-1 transition-colors font-medium"
                            title="Tambah Stok Material Ini"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah</span>
                          </button>

                          {/* Quick Deduct Stock Button */}
                          <button
                            onClick={() => handleOpenMovementModal('OUT', {
                              name: inv.materialName,
                              cat: inv.category,
                              un: inv.unit,
                              price: inv.avgUnitPrice
                            })}
                            className="px-2.5 py-1 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg inline-flex items-center gap-1 transition-colors font-medium"
                            title="Catat Stok Keluar"
                          >
                            <TrendingDown className="w-3.5 h-3.5" />
                            <span>Pakai</span>
                          </button>

                          {/* History Button */}
                          <button
                            onClick={() => setSelectedMaterial(inv.id)}
                            className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors font-medium"
                            title="Lihat Riwayat Mutasi"
                          >
                            <History className="w-3.5 h-3.5 text-amber-400" />
                            <span>Log ({inv.history?.length || 0})</span>
                          </button>

                          {/* Edit Button */}
                          <button
                            onClick={() => handleStartEdit(inv)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-blue-400 hover:text-blue-300 border border-slate-700 rounded-lg transition-colors"
                            title="Edit Material"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete Button */}
                          <button
                            onClick={() => handleDeleteInventory(inv)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-rose-400 hover:text-rose-300 border border-slate-700 rounded-lg transition-colors"
                            title="Hapus Material"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Movement History Modal */}
      {activeItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Riwayat Mutasi & Pembelian Material</h3>
                  <p className="text-xs text-amber-400 font-semibold mt-0.5">
                    {activeItem.materialName} • Sisa: {activeItem.currentStock} {activeItem.unit} ({formatIDR(activeItem.totalStockValue)})
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedMaterial(null)} 
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-2.5 flex-1 pr-1">
              {!activeItem.history || activeItem.history.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  Belum ada catatan mutasi stok untuk material ini.
                </div>
              ) : (
                activeItem.history.map((h) => {
                  const isPurchase = h.isPurchase || h.sourceType === 'PEMBELIAN_KAS';
                  const isOpname = h.sourceType === 'STOK_OPNAME' || h.sourceType === 'SISA_PRODUKSI' || h.sourceType === 'STOK_AWAL';

                  return (
                    <div key={h.id} className="p-3.5 bg-slate-950 rounded-xl border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                          h.type === 'IN' 
                            ? (isPurchase ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20')
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {h.type === 'IN' ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-white text-sm">
                              {h.type === 'IN' ? 'STOK MASUK' : 'STOK KELUAR'}: {h.qty} {activeItem.unit}
                            </span>
                            
                            {/* Source Clarity Badges */}
                            {h.type === 'IN' && (
                              isPurchase ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md font-semibold text-[10px]">
                                  <ShoppingCart className="w-3 h-3" /> Beli via {h.paymentAccount || 'Kas/Bank'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-md font-semibold text-[10px]">
                                  <PackagePlus className="w-3 h-3" /> Opname / Sisa Stok (Non-Kas)
                                </span>
                              )
                            )}

                            {h.type === 'OUT' && h.projectName && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-md font-semibold text-[10px]">
                                <Briefcase className="w-3 h-3" /> {h.projectName}
                              </span>
                            )}
                          </div>

                          <div className="text-slate-400 mt-1">{h.notes}</div>
                          {h.supplier && (
                            <div className="text-slate-400 text-[11px]">
                              Supplier: <strong className="text-slate-200">{h.supplier}</strong>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-left sm:text-right shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-800">
                        <div className="font-semibold text-slate-200">
                          {formatIDR(h.unitPrice)} / {activeItem.unit}
                        </div>
                        <div className="text-emerald-400 font-bold">
                          Total: {formatIDR(Math.round(h.qty * h.unitPrice))}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{h.date}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800 shrink-0">
              <button
                onClick={() => setSelectedMaterial(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Input Movement Modal with Purchase vs Opname Option */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl ${movementType === 'IN' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                  {movementType === 'IN' ? <PackagePlus className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    {movementType === 'IN' ? 'Input Stok Masuk Material' : 'Catat Pengeluaran Stok Material'}
                  </h3>
                  <p className="text-xs text-slate-400">Pilih sumber perolehan stok atau tujuan pemakaian</p>
                </div>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitMovement} className="space-y-4 overflow-y-auto pr-1 flex-1 text-xs">
              
              {/* Type Switcher: IN or OUT */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setMovementType('IN')}
                  className={`py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    movementType === 'IN'
                      ? 'bg-emerald-500 text-slate-950 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ArrowDownRight className="w-4 h-4" />
                  <span>STOK MASUK (IN)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMovementType('OUT')}
                  className={`py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    movementType === 'OUT'
                      ? 'bg-rose-500 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>STOK KELUAR (OUT)</span>
                </button>
              </div>

              {/* IF STOK MASUK (IN): CHOOSE BETWEEN PURCHASE (POTONG SALDO) VS OPNAME / SISA (TANPA POTONG SALDO) */}
              {movementType === 'IN' && (
                <div className="space-y-3 p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800">
                  <label className="block text-slate-300 font-bold text-xs">
                    Pilih Sumber Perolehan Stok Masuk:
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Option 1: Beli Baru (Potong Kas) */}
                    <div
                      onClick={() => setInflowSource('PURCHASE')}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        inflowSource === 'PURCHASE'
                          ? 'bg-emerald-500/10 border-emerald-500 text-white shadow-sm'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-xs text-emerald-400">
                        <ShoppingCart className="w-4 h-4" />
                        <span>🛍️ Beli Baru Supplier</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Memotong saldo Kas/Bank & tercatat di Pengeluaran Keuangan.
                      </p>
                    </div>

                    {/* Option 2: Sisa Stok / Opname (Non-Kas) */}
                    <div
                      onClick={() => setInflowSource('OPNAME')}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        inflowSource === 'OPNAME'
                          ? 'bg-blue-500/10 border-blue-500 text-white shadow-sm'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-xs text-blue-400">
                        <PackagePlus className="w-4 h-4" />
                        <span>📦 Sisa Stok / Opname</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Barang sudah ada di gudang. <strong>TIDAK memotong kas/bank.</strong>
                      </p>
                    </div>
                  </div>

                  {/* Subfields for PURCHASE */}
                  {inflowSource === 'PURCHASE' ? (
                    <div className="p-3 bg-emerald-950/20 border border-emerald-500/20 rounded-xl space-y-3 mt-2">
                      <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                        <Wallet className="w-4 h-4" />
                        <span>Pengaturan Pembayaran Kas / Rekening Bank</span>
                      </div>

                      <div>
                        <label className="block text-slate-400 mb-1 font-semibold">
                          Pilih Rekening / Kas Sumber Dana *
                        </label>
                        <select
                          value={selectedPaymentAccount}
                          onChange={(e) => setSelectedPaymentAccount(e.target.value)}
                          className="w-full bg-slate-900 border border-emerald-500/40 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-400 font-semibold"
                        >
                          {bankAccounts.map(b => (
                            <option key={b.id} value={b.name}>
                              {b.name} ({b.bankName}) - Saldo: {formatIDR(getAccountBalance(b.name))}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-400 mb-1 font-semibold">
                          Nama Toko / Supplier Bahan (Opsional)
                        </label>
                        <input
                          type="text"
                          placeholder="Contoh: Toko Kain Central, CV Dunia Tekstil..."
                          value={supplierName}
                          onChange={(e) => setSupplierName(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-emerald-400"
                        />
                      </div>
                    </div>
                  ) : (
                    /* Subfields for OPNAME / SISA STOK */
                    <div className="p-3 bg-blue-950/20 border border-blue-500/20 rounded-xl space-y-2 mt-2">
                      <label className="block text-blue-400 font-bold text-xs">
                        Penyebab Perolehan Tanpa Kas:
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setOpnameReason('SISA_PRODUKSI')}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-all ${
                            opnameReason === 'SISA_PRODUKSI'
                              ? 'bg-blue-500 text-white border-blue-400'
                              : 'bg-slate-900 text-slate-400 border-slate-800'
                          }`}
                        >
                          Sisa Produksi
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpnameReason('STOK_OPNAME')}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-all ${
                            opnameReason === 'STOK_OPNAME'
                              ? 'bg-blue-500 text-white border-blue-400'
                              : 'bg-slate-900 text-slate-400 border-slate-800'
                          }`}
                        >
                          Hasil Opname
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpnameReason('STOK_AWAL')}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-all ${
                            opnameReason === 'STOK_AWAL'
                              ? 'bg-blue-500 text-white border-blue-400'
                              : 'bg-slate-900 text-slate-400 border-slate-800'
                          }`}
                        >
                          Stok Awal
                        </button>
                      </div>
                      <p className="text-[11px] text-blue-300/80 pt-1">
                        💡 Transaksi ini murni menambah kuantitas persediaan & aset material. <strong>Saldo Kas/Bank SAVZ.OFC tidak akan berkurang.</strong>
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* IF STOK KELUAR (OUT): CHOOSE PROJECT OR GENERAL WORKSHOP */}
              {movementType === 'OUT' && (
                <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 space-y-3">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      Project Pengguna Material (Opsional)
                    </label>
                    <select
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
                    >
                      <option value="">-- Pemakaian Workshop / Sample / Tanpa Project --</option>
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.projectName} ({p.customerName})</option>
                      ))}
                    </select>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Jika dipilih project, mutasi ini akan tercatat dalam log pemakaian project bersangkutan.
                  </p>
                </div>
              )}

              {/* Material Information */}
              <div className="space-y-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Nama Material *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kain Cotton Combed 30s Hitam, Benang Jahit, Polybag..."
                    value={materialName}
                    onChange={(e) => setMaterialName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white font-bold rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
                  />
                  
                  {/* Quick Pick Existing Material */}
                  {inventory.length > 0 && !materialName && (
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] text-slate-500">Pilih cepat:</span>
                      {inventory.slice(0, 5).map(i => (
                        <button
                          key={i.id}
                          type="button"
                          onClick={() => {
                            setMaterialName(i.materialName);
                            setCategory(i.category);
                            setUnit(i.unit);
                            setUnitPrice(i.avgUnitPrice);
                          }}
                          className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px]"
                        >
                          {i.materialName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Kategori *</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
                    >
                      <option value="Kain">Kain</option>
                      <option value="Benang">Benang</option>
                      <option value="Polybag">Polybag</option>
                      <option value="Label">Label</option>
                      <option value="Hangtag">Hangtag</option>
                      <option value="Packaging">Packaging</option>
                      <option value="Aksesoris">Aksesoris</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">Satuan *</label>
                    <input
                      type="text"
                      required
                      placeholder="Meter / Roll / Pcs / Pack"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">
                      Jumlah Qty ({unit}) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={qty}
                      onChange={(e) => setQty(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
                    />
                    <span className="text-[10px] text-slate-500">Bisa pecahan desimal (e.g. 1.5)</span>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1 font-semibold">
                      {movementType === 'IN' && inflowSource === 'PURCHASE' ? 'Harga Beli / Satuan (Rp) *' : 'Estimasi Nilai Aset / Satuan (Rp) *'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 text-emerald-400 font-bold rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Catatan Mutasi</label>
                  <input
                    type="text"
                    placeholder="Contoh: Beli di pasar baru / Sisa potong kain project X"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Total Calculation Preview */}
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    {movementType === 'IN' && inflowSource === 'PURCHASE' ? 'Total Pengeluaran Kas/Bank:' : 'Total Nilai Aset Mutasi:'}
                  </span>
                  <span className={`font-bold text-sm ${
                    movementType === 'IN' && inflowSource === 'PURCHASE' ? 'text-amber-400' : 'text-emerald-400'
                  }`}>
                    {formatIDR(totalMovementCost)}
                  </span>
                </div>
                {movementType === 'IN' && inflowSource === 'PURCHASE' && (
                  <p className="text-[10px] text-amber-400/90 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    Akan dipotong langsung dari rekening: <strong>{selectedPaymentAccount}</strong>
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-700 text-slate-300 hover:bg-slate-800 rounded-xl font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2.5 font-bold rounded-xl shadow-md transition-colors text-slate-950 ${
                    movementType === 'IN' ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-rose-500 hover:bg-rose-400 text-white'
                  }`}
                >
                  {movementType === 'IN' 
                    ? (inflowSource === 'PURCHASE' ? 'Simpan & Potong Kas' : 'Simpan Stok Opname') 
                    : 'Simpan Mutasi Keluar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Inventory Item Modal */}
      {isEditModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-500/10 text-blue-400 border border-blue-500/30 rounded-xl">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Edit Material Inventory</h3>
                  <p className="text-xs text-slate-400">Ubah master data stok & harga rata-rata</p>
                </div>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)} 
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Nama Material *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Kategori *</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
                  >
                    <option value="Kain">Kain</option>
                    <option value="Benang">Benang</option>
                    <option value="Polybag">Polybag</option>
                    <option value="Label">Label</option>
                    <option value="Hangtag">Hangtag</option>
                    <option value="Packaging">Packaging</option>
                    <option value="Aksesoris">Aksesoris</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Satuan *</label>
                  <input
                    type="text"
                    required
                    value={editUnit}
                    onChange={(e) => setEditUnit(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Stok Sisa Saat Ini *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editStock}
                    onChange={(e) => setEditStock(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Harga Rata-Rata (Rp) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-emerald-400 font-bold rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-slate-300 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Nilai Aset Sisa Stok Terhitung:</span>
                  <span className="font-bold text-emerald-400">{formatIDR(Math.round(editStock * editPrice))}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 border border-slate-700 text-slate-300 hover:bg-slate-800 rounded-xl font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-md inline-flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
