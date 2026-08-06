import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { InventoryItem } from '../types';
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
  Save
} from 'lucide-react';

export const InventoryModule: React.FC = () => {
  const { inventory, projects, addInventoryMovement, updateInventoryItem, deleteInventoryItem } = useERP();

  const [selectedMaterial, setSelectedMaterial] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Edit Inventory State
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Kain');
  const [editUnit, setEditUnit] = useState('Meter');
  const [editStock, setEditStock] = useState<number>(0);
  const [editPrice, setEditPrice] = useState<number>(0);

  // Form State for New Movement
  const [materialName, setMaterialName] = useState('');
  const [category, setCategory] = useState('Kain');
  const [unit, setUnit] = useState('Meter');
  const [movementType, setMovementType] = useState<'IN' | 'OUT'>('IN');
  const [qty, setQty] = useState<number>(10);
  const [unitPrice, setUnitPrice] = useState<number>(35000);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [notes, setNotes] = useState('');

  const activeItem = selectedMaterial ? inventory.find(i => i.id === selectedMaterial) : null;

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
    if (!materialName.trim()) return;

    const proj = projects.find(p => p.id === selectedProjectId);

    addInventoryMovement(
      materialName,
      category,
      unit,
      movementType,
      qty,
      unitPrice,
      proj?.id,
      proj?.projectName,
      notes || (movementType === 'IN' ? 'Stok Masuk Manual' : `Stok Keluar (${proj?.projectName || 'Workshop'})`)
    );

    setIsModalOpen(false);
    setMaterialName('');
    setSelectedProjectId('');
    setNotes('');
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  const totalAssetValue = inventory.reduce((sum, i) => sum + i.totalStockValue, 0);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Boxes className="w-5 h-5 text-amber-400" />
            Inventory & Stok Berjalan Material
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Pencatatan persediaan kain, benang & aksesoris. Ketika material dipakai project, stok berkurang dan sisa kain tetap tercatat sebagai aset SAVZ.OFC.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm shadow-md shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Input Mutasi Stok</span>
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400">Total Nilai Aset Sisa Stok</span>
            <div className="text-xl font-bold text-emerald-400 mt-0.5">{formatIDR(totalAssetValue)}</div>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <Boxes className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400">Total Jenis Material</span>
            <div className="text-xl font-bold text-white mt-0.5">{inventory.length} Item</div>
          </div>
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400">Status Pencatatan</span>
            <div className="text-xs font-bold text-amber-300 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              Auto-Potong Saat Closing Project
            </div>
          </div>
        </div>
      </div>

      {/* Inventory Stock Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 text-sm font-bold text-white flex items-center justify-between">
          <span>Stok Persediaan Material ({inventory.length} Jenis)</span>
          <span className="text-xs text-amber-400 font-semibold">
            Total Nilai Aset Stok: {formatIDR(totalAssetValue)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Nama Material</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-center">Total Masuk (IN)</th>
                <th className="px-4 py-3 text-center">Total Dipakai (OUT)</th>
                <th className="px-4 py-3 text-center">Stok Sisa Saat Ini</th>
                <th className="px-4 py-3 text-right">Harga Rata-Rata</th>
                <th className="px-4 py-3 text-right">Nilai Total Sisa Aset</th>
                <th className="px-4 py-3 text-center">Aksi / Riwayat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {inventory.map((inv) => {
                const totalIn = (inv.history || []).filter(h => h.type === 'IN').reduce((sum, h) => sum + h.qty, 0);
                const totalOut = (inv.history || []).filter(h => h.type === 'OUT').reduce((sum, h) => sum + h.qty, 0);

                return (
                  <tr key={inv.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 font-bold text-white">
                      {inv.materialName}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block px-2 py-0.5 text-[10px] font-semibold bg-slate-800 text-slate-300 rounded border border-slate-700">
                        {inv.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-xs font-semibold text-emerald-400">
                      +{totalIn} {inv.unit}
                    </td>
                    <td className="px-4 py-3 text-center text-xs font-semibold text-rose-400">
                      -{totalOut} {inv.unit}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-amber-400 text-base">
                      {inv.currentStock} {inv.unit}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-300">
                      {formatIDR(inv.avgUnitPrice)} / {inv.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-400">
                      {formatIDR(inv.totalStockValue)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setSelectedMaterial(inv.id)}
                          className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors"
                          title="Lihat Riwayat Mutasi"
                        >
                          <History className="w-3.5 h-3.5 text-amber-400" />
                          <span>Riwayat ({inv.history?.length || 0})</span>
                        </button>
                        <button
                          onClick={() => handleStartEdit(inv)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-blue-400 hover:text-blue-300 border border-slate-700 rounded-lg transition-colors"
                          title="Edit Material"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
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
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Movement History Side Modal */}
      {activeItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base">Riwayat Mutasi Stok Material</h3>
                <p className="text-xs text-amber-400 font-semibold">{activeItem.materialName} • Stok Sisa: {activeItem.currentStock} {activeItem.unit}</p>
              </div>
              <button onClick={() => setSelectedMaterial(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto space-y-2">
              {activeItem.history.map((h) => (
                <div key={h.id} className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${h.type === 'IN' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                      {h.type === 'IN' ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="font-bold text-white">
                        {h.type === 'IN' ? 'MASUK' : 'KELUAR'}: {h.qty} {activeItem.unit}
                      </div>
                      <div className="text-slate-400">{h.notes}</div>
                      {h.projectName && <div className="text-amber-400 font-semibold">{h.projectName}</div>}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-semibold text-slate-200">{formatIDR(h.unitPrice)} / {activeItem.unit}</div>
                    <div className="text-[11px] text-slate-500">{h.date}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedMaterial(null)}
                className="px-4 py-2 bg-slate-800 text-slate-200 rounded-xl text-xs font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Input Movement Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">Input Mutasi Stok Material</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitMovement} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nama Material</label>
                <input
                  type="text"
                  required
                  placeholder="Kain Cotton Combed 30s / Benang"
                  value={materialName}
                  onChange={(e) => setMaterialName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Jenis Mutasi</label>
                  <select
                    value={movementType}
                    onChange={(e) => setMovementType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none font-semibold"
                  >
                    <option value="IN" className="text-emerald-400">STOK MASUK (Beli/Sisa)</option>
                    <option value="OUT" className="text-rose-400">STOK KELUAR (Dipakai Project)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="Kain">Kain</option>
                    <option value="Benang">Benang</option>
                    <option value="Polybag">Polybag</option>
                    <option value="Label">Label</option>
                    <option value="Hangtag">Hangtag</option>
                    <option value="Aksesoris">Aksesoris</option>
                  </select>
                </div>
              </div>

              {movementType === 'OUT' && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Project Yang Menggunakan Material</label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="">-- Tanpa Project / Penggunaan Umum --</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.projectName}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Qty</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0.01}
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold rounded-lg px-3 py-2 text-sm focus:outline-none"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Bisa desimal (contoh: 1.5 / 1.8 Meter).
                  </p>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Satuan</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Harga/Satuan</label>
                  <input
                    type="number"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Catatan</label>
                <input
                  type="text"
                  placeholder="Alasan mutasi / Penggunaan workshop"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md"
                >
                  Simpan Mutasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Inventory Item Modal */}
      {isEditModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-500/10 text-blue-400 border border-blue-500/30 rounded-xl">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Edit Material Inventory</h3>
                  <p className="text-xs text-slate-400">Ubah informasi stok atau harga rata-rata</p>
                </div>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-white">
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
                    <option value="Aksesoris">Aksesoris</option>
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
